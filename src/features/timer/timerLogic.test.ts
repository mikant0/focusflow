import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_FOCUS_MINUTES,
  IDLE,
  cancelTimer,
  getRemainingMs,
  pauseTimer,
  resumeTimer,
  startTimer,
  tickTimer,
  validateDurationMinutes,
  type TimerState,
} from './timerLogic';

const MIN = 60_000;
const T0 = 1_700_000_000_000;

function startFocus(minutes = 25, now = T0): TimerState {
  return startTimer({ sessionId: 's-1', taskId: 'task-1', mode: 'focus', minutes, now });
}

describe('T01 · süre sınır değerleri (FR-03)', () => {
  it.each([
    [0, false],
    [1, true],
    [120, true],
    [121, false],
  ])('%i dakika → geçerli: %s', (minutes, expected) => {
    expect(validateDurationMinutes(minutes).ok).toBe(expected);
  });

  it('metin girdisini de doğrular', () => {
    expect(validateDurationMinutes(' 45 ')).toEqual({ ok: true, minutes: 45 });
    expect(validateDurationMinutes('')).toEqual({ ok: false, error: 'Süre 1–120 dakika arasında olmalı.' });
  });

  it('küsuratlı ve sayı olmayan değerleri reddeder', () => {
    expect(validateDurationMinutes(2.5)).toEqual({ ok: false, error: 'Süre tam sayı (dakika) olmalı.' });
    expect(validateDurationMinutes('abc').ok).toBe(false);
    expect(validateDurationMinutes(-5).ok).toBe(false);
  });

  it('varsayılanlar 25 dk odak / 5 dk mola', () => {
    expect(DEFAULT_FOCUS_MINUTES).toBe(25);
    expect(DEFAULT_BREAK_MINUTES).toBe(5);
  });

  it('geçersiz süreyle başlatmaya izin vermez', () => {
    expect(() => startFocus(0)).toThrow(RangeError);
    expect(() => startFocus(121)).toThrow(RangeError);
    expect(() => startFocus(1)).not.toThrow();
    expect(() => startFocus(120)).not.toThrow();
  });
});

describe('T02 · zamanlayıcı durum geçişleri (FR-03)', () => {
  it('başlatınca kalan süre değil bitiş zamanı saklanır', () => {
    const state = startFocus(25);
    expect(state).toMatchObject({ status: 'running', endsAt: T0 + 25 * MIN, durationMs: 25 * MIN });
    expect(getRemainingMs(state, T0 + 10 * MIN)).toBe(15 * MIN);
  });

  it('başlat → duraklat → devam → bitir', () => {
    let state = startFocus(25);
    state = pauseTimer(state, T0 + 10 * MIN);
    expect(state).toMatchObject({ status: 'paused', remainingMs: 15 * MIN });

    // Duraklatılmışken geçen süre sayılmaz.
    expect(getRemainingMs(state, T0 + 60 * MIN)).toBe(15 * MIN);

    state = resumeTimer(state, T0 + 60 * MIN);
    expect(state).toMatchObject({ status: 'running', endsAt: T0 + 75 * MIN });

    state = tickTimer(state, T0 + 75 * MIN);
    expect(state).toMatchObject({ status: 'finished', endedAt: T0 + 75 * MIN });
    expect(getRemainingMs(state, T0 + 80 * MIN)).toBe(0);
  });

  it('iptal her durumdan boşa döner', () => {
    expect(cancelTimer()).toEqual(IDLE);
    expect(getRemainingMs(IDLE, T0)).toBe(0);
  });

  it('arka plandan dönünce kalan süre bitiş zamanına göre doğru hesaplanır', () => {
    const state = startFocus(25);
    // Uygulama 7 dk 30 sn arka planda kaldı; arada hiç tick gelmedi.
    const back = T0 + 7.5 * MIN;
    expect(tickTimer(state, back)).toBe(state);
    expect(getRemainingMs(state, back)).toBe(17.5 * MIN);
  });

  it('arka plandayken süre dolduysa dönüşte oturum bitmiş olur, bitiş anı endsAt olur', () => {
    const state = startFocus(25);
    const finished = tickTimer(state, T0 + 40 * MIN);
    expect(finished).toMatchObject({ status: 'finished', endedAt: T0 + 25 * MIN });
  });

  it('süre dolduktan sonra duraklatılırsa oturum biter', () => {
    const state = pauseTimer(startFocus(1), T0 + 2 * MIN);
    expect(state.status).toBe('finished');
  });

  it('geçersiz geçişler durumu değiştirmez', () => {
    const running = startFocus();
    expect(resumeTimer(running, T0)).toBe(running);
    expect(pauseTimer(IDLE, T0)).toBe(IDLE);
    expect(tickTimer(IDLE, T0)).toBe(IDLE);
    const paused = pauseTimer(running, T0 + MIN);
    expect(pauseTimer(paused, T0 + 2 * MIN)).toBe(paused);
  });

  it('odak oturumu görev olmadan başlatılamaz, mola görevsiz başlar', () => {
    expect(() => startTimer({ sessionId: 's', taskId: null, mode: 'focus', minutes: 25, now: T0 })).toThrow();
    const breakState = startTimer({ sessionId: 's', taskId: 'task-1', mode: 'break', minutes: 5, now: T0 });
    expect(breakState).toMatchObject({ mode: 'break', taskId: null, endsAt: T0 + 5 * MIN });
  });
});
