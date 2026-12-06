import {
  buildWeeklySummary,
  completedTaskCount,
  dailyTotals,
  formatDuration,
  sessionsInWeek,
  sumDurationMs,
  weekRange,
  type SessionRecord,
} from './statsLogic';

const MIN = 60_000;
// 2026-12-09 Çarşamba 12:00 (yerel); hafta 2026-12-07 Pzt 00:00 → 2026-12-14 Pzt 00:00
const NOW = new Date(2026, 11, 9, 12, 0);
const MONDAY = new Date(2026, 11, 7).getTime();
const NEXT_MONDAY = new Date(2026, 11, 14).getTime();

function session(id: string, endedAt: number, minutes: number): SessionRecord {
  return { id, endedAt, durationMs: minutes * MIN };
}

describe('weekRange', () => {
  it('haftayı Pazartesi 00:00 ile başlatır', () => {
    expect(weekRange(NOW)).toEqual({ start: MONDAY, end: NEXT_MONDAY });
  });

  it('Pazar günü hâlâ aynı haftadadır (Pazartesi başlangıç)', () => {
    expect(weekRange(new Date(2026, 11, 13, 23, 59)).start).toBe(MONDAY);
  });

  it('Pazartesi 00:00 yeni haftanın ilk anıdır', () => {
    expect(weekRange(new Date(2026, 11, 14, 0, 0)).start).toBe(NEXT_MONDAY);
  });
});

describe('T04 · haftalık toplam = oturum kayıtlarının toplamı', () => {
  const range = weekRange(NOW);

  it('gösterilen toplam, bu haftaki oturum sürelerinin toplamına birebir eşittir', () => {
    const sessions = [
      session('a', MONDAY + 1000, 25),
      session('b', MONDAY + 2 * 24 * 60 * MIN, 50),
      session('c', NEXT_MONDAY - 1, 5),
    ];
    const summary = buildWeeklySummary(sessions, [], NOW);
    expect(summary.totalMs).toBe(sumDurationMs(sessions));
    expect(summary.totalMs).toBe(80 * MIN);
    expect(summary.sessionCount).toBe(3);
  });

  it('günlük toplamların toplamı haftalık toplama eşittir', () => {
    const sessions = [session('a', MONDAY + 5 * MIN, 25), session('b', MONDAY + 3 * 24 * 60 * MIN, 40)];
    const summary = buildWeeklySummary(sessions, [], NOW);
    const dayTotal = summary.perDay.reduce((sum, day) => sum + day.totalMs, 0);
    expect(dayTotal).toBe(summary.totalMs);
  });

  it('hafta sınırı: Pazartesi 00:00 dahil, sonraki Pazartesi 00:00 hariç', () => {
    const inside = session('in', MONDAY, 10);
    const lastMsOfPrevWeek = session('prev', MONDAY - 1, 10);
    const nextWeek = session('next', NEXT_MONDAY, 10);
    expect(sessionsInWeek([lastMsOfPrevWeek, inside, nextWeek], range)).toEqual([inside]);
  });

  it('aynı kimlikli oturum iki kez sayılmaz', () => {
    const dup = session('x', MONDAY + 10, 25);
    expect(buildWeeklySummary([dup, { ...dup }], [], NOW).totalMs).toBe(25 * MIN);
  });
});

describe('tamamlanan görev ve boş durum', () => {
  it('yalnızca done görevleri sayar', () => {
    expect(completedTaskCount([{ done: true }, { done: false }, { done: true }])).toBe(2);
  });

  it('hiç veri yokken isEmpty true ve toplamlar sıfırdır', () => {
    const summary = buildWeeklySummary([], [], NOW);
    expect(summary.isEmpty).toBe(true);
    expect(summary.totalMs).toBe(0);
    expect(summary.perDay).toHaveLength(7);
  });

  it('yalnızca eski haftanın oturumu varsa bu hafta boştur', () => {
    const summary = buildWeeklySummary([session('old', MONDAY - 5 * MIN, 25)], [], NOW);
    expect(summary.isEmpty).toBe(true);
  });

  it('yalnızca tamamlanmış görev varsa boş durum değildir', () => {
    expect(buildWeeklySummary([], [{ done: true }], NOW).isEmpty).toBe(false);
  });
});

describe('dailyTotals', () => {
  it('oturumu bitiş günüyle eşleştirir', () => {
    const range = weekRange(NOW);
    const days = dailyTotals([session('w', new Date(2026, 11, 9, 10).getTime(), 30)], range);
    expect(days[2].totalMs).toBe(30 * MIN);
    expect(days.filter((d) => d.totalMs > 0)).toHaveLength(1);
  });
});

describe('formatDuration', () => {
  it.each([
    [0, '0 dk'],
    [45 * MIN, '45 dk'],
    [60 * MIN, '1 sa'],
    [65 * MIN, '1 sa 5 dk'],
    [29_000, '0 dk'],
    [30_000, '1 dk'],
  ])('%i ms → %s', (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected);
  });
});
