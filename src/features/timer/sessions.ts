/**
 * Göreve bağlı odak oturumları (FR-04).
 *
 * Giriş yokken oturumlar cihazda (AsyncStorage, sessionStorage.ts) saklanır; giriş yapılınca
 * users/{uid}/sessions/{sessionId} altında eşitlenir. taskId alanı göreve bağlantıyı tutar.
 */
import type { TimerState } from './timerLogic';

export type FocusSession = {
  id: string;
  taskId: string;
  startedAt: number;
  endedAt: number;
  durationMs: number;
};

/** Her oturum için benzersiz kimlik üretir (zaman + rastgele parça). */
export function createSessionId(now: number, random: () => number = Math.random): string {
  const randomPart = Math.floor(random() * 36 ** 8)
    .toString(36)
    .padStart(8, '0');
  return `s-${now.toString(36)}-${randomPart}`;
}

/**
 * Bitmiş bir odak oturumunu kayda çevirir.
 * Mola, iptal edilmiş, süren ya da görevsiz oturumlar için null döner.
 */
export function toCompletedSession(state: TimerState): FocusSession | null {
  if (state.status !== 'finished' || state.mode !== 'focus' || !state.taskId) {
    return null;
  }
  return {
    id: state.sessionId,
    taskId: state.taskId,
    startedAt: state.startedAt,
    endedAt: state.endedAt,
    durationMs: state.durationMs,
  };
}

/** Oturumu listeye ekler; aynı ID zaten varsa listeyi değiştirmez (yalnızca bir kez eklenir). */
export function addSession(sessions: readonly FocusSession[], session: FocusSession): FocusSession[] {
  if (sessions.some((existing) => existing.id === session.id)) {
    return sessions as FocusSession[];
  }
  return [...sessions, session];
}

/** Bir göreve kaydedilmiş toplam odak süresi (ms). */
export function totalFocusMs(sessions: readonly FocusSession[], taskId: string): number {
  return sessions
    .filter((session) => session.taskId === taskId)
    .reduce((sum, session) => sum + session.durationMs, 0);
}
