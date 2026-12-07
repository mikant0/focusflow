import { focusTotalsByTask, formatFocusTotal } from './focusTotals';

const MIN = 60_000;

describe('focusTotalsByTask', () => {
  it('aynı göreve ait oturumları toplar, görevleri ayrı tutar', () => {
    const totals = focusTotalsByTask([
      { taskId: 'a', durationMs: 25 * MIN },
      { taskId: 'b', durationMs: 10 * MIN },
      { taskId: 'a', durationMs: 5 * MIN },
    ]);
    expect(totals.get('a')).toBe(30 * MIN);
    expect(totals.get('b')).toBe(10 * MIN);
    expect(totals.get('c')).toBeUndefined();
  });

  it('oturum yoksa boş döner, sıfır ve negatif süreleri yok sayar', () => {
    expect(focusTotalsByTask([]).size).toBe(0);
    const totals = focusTotalsByTask([
      { taskId: 'a', durationMs: 0 },
      { taskId: 'a', durationMs: -5 },
    ]);
    expect(totals.has('a')).toBe(false);
  });
});

describe('formatFocusTotal', () => {
  it('süre yoksa boş metin döner', () => {
    expect(formatFocusTotal(0)).toBe('');
    expect(formatFocusTotal(-1)).toBe('');
    expect(formatFocusTotal(Number.NaN)).toBe('');
  });

  it("30 saniyeden kısa süreyi \"1 dk'dan az\" yazar", () => {
    expect(formatFocusTotal(20_000)).toBe("1 dk'dan az");
  });

  it('dakikayı en yakın tam sayıya yuvarlar', () => {
    expect(formatFocusTotal(30_000)).toBe('1 dk');
    expect(formatFocusTotal(25 * MIN)).toBe('25 dk');
    expect(formatFocusTotal(25 * MIN + 29_000)).toBe('25 dk');
    expect(formatFocusTotal(59 * MIN)).toBe('59 dk');
  });

  it('60 dakika ve üstünü saat ve dakika olarak yazar', () => {
    expect(formatFocusTotal(60 * MIN)).toBe('1 sa');
    expect(formatFocusTotal(90 * MIN)).toBe('1 sa 30 dk');
    expect(formatFocusTotal(120 * MIN)).toBe('2 sa');
  });
});
