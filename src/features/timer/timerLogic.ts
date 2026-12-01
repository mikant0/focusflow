/**
 * Odak zamanlayıcısının saf mantığı (FR-03).
 *
 * Kalan süre değil, bitiş zamanı (endsAt) saklanır. Kalan süre her seferinde
 * `endsAt - şimdi` olarak hesaplanır; böylece uygulama arka plandayken sayaç
 * durdurulsa bile ön plana dönünce süre kaymaz (bkz. ADR-0004).
 */

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 120;
export const DEFAULT_FOCUS_MINUTES = 25;
export const DEFAULT_BREAK_MINUTES = 5;

const MS_PER_MINUTE = 60_000;

export type TimerMode = 'focus' | 'break';

export type DurationResult = { ok: true; minutes: number } | { ok: false; error: string };

type ActiveBase = {
  sessionId: string;
  /** Odak oturumunda bağlı görev; molada null. */
  taskId: string | null;
  mode: TimerMode;
  durationMs: number;
  startedAt: number;
};

export type TimerState =
  | { status: 'idle' }
  | (ActiveBase & { status: 'running'; endsAt: number })
  | (ActiveBase & { status: 'paused'; remainingMs: number })
  | (ActiveBase & { status: 'finished'; endedAt: number });

export const IDLE: TimerState = { status: 'idle' };

/** Kullanıcının girdiği süreyi doğrular: 1–120 arası tam dakika (0 ve 121 reddedilir). */
export function validateDurationMinutes(input: number | string): DurationResult {
  const value = typeof input === 'string' ? Number(input.trim()) : input;
  if (!Number.isInteger(value)) {
    return { ok: false, error: 'Süre tam sayı (dakika) olmalı.' };
  }
  if (value < MIN_MINUTES || value > MAX_MINUTES) {
    return { ok: false, error: `Süre ${MIN_MINUTES}–${MAX_MINUTES} dakika arasında olmalı.` };
  }
  return { ok: true, minutes: value };
}

export type StartParams = {
  sessionId: string;
  taskId: string | null;
  mode: TimerMode;
  minutes: number;
  now: number;
};

/** Yeni bir oturum başlatır. Geçersiz süre ya da görevsiz odak oturumu hata fırlatır. */
export function startTimer({ sessionId, taskId, mode, minutes, now }: StartParams): TimerState {
  const check = validateDurationMinutes(minutes);
  if (!check.ok) {
    throw new RangeError(check.error);
  }
  if (mode === 'focus' && !taskId) {
    throw new Error('Odak oturumu bir göreve bağlı olmalı.');
  }
  const durationMs = check.minutes * MS_PER_MINUTE;
  return {
    status: 'running',
    sessionId,
    taskId: mode === 'focus' ? taskId : null,
    mode,
    durationMs,
    startedAt: now,
    endsAt: now + durationMs,
  };
}

/** Süre dolduysa oturumu bitmiş duruma geçirir; bitiş anı olarak endsAt kullanılır. */
export function tickTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'running' || now < state.endsAt) {
    return state;
  }
  const { endsAt, ...rest } = state;
  return { ...rest, status: 'finished', endedAt: endsAt };
}

/** Çalışan oturumu duraklatır ve o anki kalan süreyi saklar. */
export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'running') {
    return state;
  }
  const ticked = tickTimer(state, now);
  if (ticked.status === 'finished') {
    return ticked;
  }
  const { endsAt, ...rest } = state;
  return { ...rest, status: 'paused', remainingMs: endsAt - now };
}

/** Duraklatılmış oturumu kalan süreyle yeniden başlatır: yeni bitiş zamanı = şimdi + kalan. */
export function resumeTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'paused') {
    return state;
  }
  const { remainingMs, ...rest } = state;
  return { ...rest, status: 'running', endsAt: now + remainingMs };
}

/** Oturumu iptal eder. İptal edilen oturum kaydedilmez (FR-04). */
export function cancelTimer(): TimerState {
  return IDLE;
}

/** Ekranda gösterilecek kalan süre (ms). */
export function getRemainingMs(state: TimerState, now: number): number {
  switch (state.status) {
    case 'running':
      return Math.max(0, state.endsAt - now);
    case 'paused':
      return state.remainingMs;
    default:
      return 0;
  }
}
