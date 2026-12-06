import { addSession, createSessionId, toCompletedSession, totalFocusMs, type FocusSession } from './sessions';
import { IDLE, pauseTimer, startTimer, tickTimer } from './timerLogic';

const MIN = 60_000;
const T0 = 1_700_000_000_000;

function finishedFocus(sessionId = 's-1', taskId = 'task-1') {
  const running = startTimer({ sessionId, taskId, mode: 'focus', minutes: 25, now: T0 });
  return tickTimer(running, T0 + 25 * MIN);
}

describe('createSessionId', () => {
  it('her oturuma ayrı bir kimlik verir', () => {
    const ids = new Set(Array.from({ length: 100 }, () => createSessionId(T0)));
    expect(ids.size).toBe(100);
  });

  it('aynı girdiyle aynı kimliği üretir (deterministik test için)', () => {
    expect(createSessionId(T0, () => 0)).toBe(createSessionId(T0, () => 0));
    expect(createSessionId(T0, () => 0)).toMatch(/^s-[0-9a-z]+-0{8}$/);
  });
});

describe('FR-04 · göreve bağlı oturum', () => {
  it('biten odak oturumu seçilen göreve bağlanır', () => {
    expect(toCompletedSession(finishedFocus())).toEqual({
      id: 's-1',
      taskId: 'task-1',
      startedAt: T0,
      endedAt: T0 + 25 * MIN,
      durationMs: 25 * MIN,
    });
  });

  it('iptal edilen, süren, duraklatılan oturum ve mola kaydedilmez', () => {
    const running = startTimer({ sessionId: 's', taskId: 'task-1', mode: 'focus', minutes: 25, now: T0 });
    const breakDone = tickTimer(
      startTimer({ sessionId: 'b', taskId: null, mode: 'break', minutes: 5, now: T0 }),
      T0 + 5 * MIN,
    );
    expect(toCompletedSession(IDLE)).toBeNull();
    expect(toCompletedSession(running)).toBeNull();
    expect(toCompletedSession(pauseTimer(running, T0 + MIN))).toBeNull();
    expect(toCompletedSession(breakDone)).toBeNull();
  });

  it('T07 · aynı oturum iki kez kaydedilmez', () => {
    const session = toCompletedSession(finishedFocus()) as FocusSession;
    const once = addSession([], session);
    const twice = addSession(once, session);
    expect(twice).toBe(once);
    expect(twice).toHaveLength(1);
    expect(totalFocusMs(twice, 'task-1')).toBe(25 * MIN);
  });

  it('görev başına toplam süre yalnızca o görevin oturumlarını sayar', () => {
    let sessions: FocusSession[] = [];
    sessions = addSession(sessions, toCompletedSession(finishedFocus('a', 'task-1')) as FocusSession);
    sessions = addSession(sessions, toCompletedSession(finishedFocus('b', 'task-1')) as FocusSession);
    sessions = addSession(sessions, toCompletedSession(finishedFocus('c', 'task-2')) as FocusSession);
    expect(totalFocusMs(sessions, 'task-1')).toBe(50 * MIN);
    expect(totalFocusMs(sessions, 'task-2')).toBe(25 * MIN);
    expect(totalFocusMs(sessions, 'yok')).toBe(0);
  });
});
