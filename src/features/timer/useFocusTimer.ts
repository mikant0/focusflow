/**
 * Zamanlayıcı mantığını ekrana bağlayan hook. Hesaplamalar timerLogic.ts ve sessions.ts'te;
 * burada yalnızca durum, saat güncellemesi, arka plandan dönüş ve bildirim yan etkileri var.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useOptionalSync } from '../auth/SyncProvider';
import { cancelTimerEnd, scheduleTimerEnd } from './notifications';
import { loadSessions, mergeSessions, saveSessions } from './sessionStorage';
import { addSession, createSessionId, toCompletedSession, type FocusSession } from './sessions';
import {
  IDLE,
  cancelTimer,
  getRemainingMs,
  pauseTimer,
  resumeTimer,
  startTimer,
  tickTimer,
  validateDurationMinutes,
  type TimerMode,
  type TimerState,
} from './timerLogic';

const TICK_MS = 100;

export type StartResult = { ok: true } | { ok: false; error: string };

type Model = { timer: TimerState; sessions: FocusSession[] };

const INITIAL_MODEL: Model = { timer: IDLE, sessions: [] };

/**
 * Zamanlayıcı durumunu günceller; oturum bittiyse onu aynı anda göreve bağlı olarak kaydeder.
 * addSession aynı ID'yi ikinci kez eklemediği için tekrar çağrılması güvenlidir (FR-04).
 */
function applyTimer(model: Model, timer: TimerState): Model {
  if (timer === model.timer) {
    return model;
  }
  const session = toCompletedSession(timer);
  return { timer, sessions: session ? addSession(model.sessions, session) : model.sessions };
}

export type FocusTimer = ReturnType<typeof useFocusTimer>;

export function useFocusTimer() {
  const sync = useOptionalSync();
  const isSynced = Boolean(sync?.uid);

  const [model, setModel] = useState<Model>(INITIAL_MODEL);
  const [now, setNow] = useState(() => Date.now());
  const { timer: state, sessions: localSessions } = model;
  const lastPushedSessionId = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(null);

  const setState = useCallback((next: TimerState | ((previous: TimerState) => TimerState)) => {
    setModel((previous) => applyTimer(previous, typeof next === 'function' ? next(previous.timer) : next));
  }, []);
  const pendingNotification = useRef<Promise<string | null> | null>(null);

  // Tamamlanan odak oturumunu oturum açıksa Firestore'a gönder.
  useEffect(() => {
    const completed = toCompletedSession(state);
    if (completed && sync?.uid && lastPushedSessionId.current !== completed.id) {
      lastPushedSessionId.current = completed.id;
      sync.pushSession(completed);
    }
  }, [state, sync]);

  // Oturum açılışında bekleyen yerel oturumları aktar; çıkışta özel oturumları temizle.
  useEffect(() => {
    const currentUid = sync?.uid ?? null;
    const prevUid = prevUidRef.current;
    prevUidRef.current = currentUid;

    if (!prevUid && currentUid && sync) {
      setModel((prev) => {
        if (prev.sessions.length > 0) {
          for (const session of prev.sessions) {
            lastPushedSessionId.current = session.id;
            sync.pushSession(session);
          }
        }
        return { ...prev, sessions: [] };
      });
    } else if (prevUid && !currentUid) {
      lastPushedSessionId.current = null;
      setModel((prev) => ({ ...prev, sessions: [] }));
    }
  }, [sync?.uid, sync]);

  // Giriş yokken: cihazdaki oturumları yükle, yükleme bitmeden tamamlananları da koru (FR-04).
  const [storageLoaded, setStorageLoaded] = useState(false);
  useEffect(() => {
    if (isSynced) {
      return undefined;
    }
    let active = true;
    void loadSessions()
      .catch(() => [])
      .then((stored) => {
        if (active) {
          setModel((prev) => ({ ...prev, sessions: mergeSessions(stored, prev.sessions) }));
          setStorageLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [isSynced]);

  // Giriş yokken oturum listesi her değiştiğinde cihaza yaz; uygulama kapanınca kaybolmasın.
  useEffect(() => {
    if (!isSynced && storageLoaded) {
      saveSessions(localSessions).catch(() => undefined);
    }
  }, [isSynced, storageLoaded, localSessions]);

  // Giriş yapılınca cihazda kalmış oturumları hesaba aktar ve cihazdan sil.
  const syncUid = sync?.uid ?? null;
  const pushSession = sync?.pushSession;
  useEffect(() => {
    if (!syncUid || !pushSession) {
      return undefined;
    }
    let active = true;
    void loadSessions()
      .catch(() => [])
      .then((stored) => {
        if (!active || stored.length === 0) {
          return undefined;
        }
        stored.forEach((session) => pushSession(session));
        return saveSessions([]);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [syncUid, pushSession]);

  const sessions = isSynced ? (sync?.sessions ?? []) : localSessions;

  const refresh = useCallback(() => {
    const current = Date.now();
    setNow(current);
    setState((previous) => tickTimer(previous, current));
  }, [setState]);

  const clearNotification = useCallback(() => {
    const pending = pendingNotification.current;
    pendingNotification.current = null;
    void pending?.then(cancelTimerEnd);
  }, []);

  const planNotification = useCallback(
    (next: TimerState) => {
      clearNotification();
      if (next.status === 'running') {
        pendingNotification.current = scheduleTimerEnd(next.endsAt, next.mode);
      }
    },
    [clearNotification],
  );

  // Çalışırken ekranı düzenli güncelle.
  useEffect(() => {
    if (state.status !== 'running') {
      return undefined;
    }
    const handle = setInterval(refresh, TICK_MS);
    return () => clearInterval(handle);
  }, [state.status, refresh]);

  // Arka plandan dönünce süreyi hemen bitiş zamanına göre yeniden hesapla.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        refresh();
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  const start = useCallback(
    (mode: TimerMode, taskId: string | null, minutesInput: string | number): StartResult => {
      const duration = validateDurationMinutes(minutesInput);
      if (!duration.ok) {
        return duration;
      }
      if (mode === 'focus' && !taskId) {
        return { ok: false, error: 'Önce bir görev seç.' };
      }
      const current = Date.now();
      const next = startTimer({
        sessionId: createSessionId(current),
        taskId,
        mode,
        minutes: duration.minutes,
        now: current,
      });
      setNow(current);
      setState(next);
      planNotification(next);
      return { ok: true };
    },
    [planNotification, setState],
  );

  const prepareBreak = useCallback(
    (minutesInput: string | number): StartResult => {
      const duration = validateDurationMinutes(minutesInput);
      if (!duration.ok) {
        return duration;
      }
      const current = Date.now();
      const runningBreak = startTimer({
        sessionId: createSessionId(current),
        taskId: null,
        mode: 'break',
        minutes: duration.minutes,
        now: current,
      });
      setNow(current);
      setState(pauseTimer(runningBreak, current));
      clearNotification();
      return { ok: true };
    },
    [clearNotification, setState],
  );

  const pause = useCallback(() => {
    const current = Date.now();
    setNow(current);
    setState(pauseTimer(state, current));
    clearNotification();
  }, [state, setState, clearNotification]);

  const resume = useCallback(() => {
    const current = Date.now();
    const next = resumeTimer(state, current);
    setNow(current);
    setState(next);
    planNotification(next);
  }, [state, setState, planNotification]);

  const cancel = useCallback(() => {
    setState(cancelTimer());
    clearNotification();
  }, [setState, clearNotification]);

  const reset = useCallback(() => setState(IDLE), [setState]);

  return {
    state,
    remainingMs: getRemainingMs(state, now),
    sessions,
    start,
    prepareBreak,
    pause,
    resume,
    cancel,
    reset,
  };
}
