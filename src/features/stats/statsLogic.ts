/**
 * FR-07 · Haftalık özet (UC-05)
 *
 * Kabul kriterleri:
 * - Haftalık toplam odak süresi ve tamamlanan görev sayısı gösterilir.
 * - Gösterilen toplam, oturum kayıtlarının toplamıyla birebir aynıdır.
 * - Hiç veri yokken boş durum gösterilir.
 *
 * Fonksiyonlar saftır: saat dışarıdan verilir (T04 testi saati sabitler).
 * Hafta, cihazın yerel saatine göre Pazartesi 00:00'da başlar.
 */

/** Özetin ihtiyaç duyduğu alanlar; timer modülündeki FocusSession bununla uyumludur. */
export type SessionRecord = { id: string; endedAt: number; durationMs: number };
export type TaskRecord = { done: boolean };

export type WeekRange = { start: number; end: number };

export type DayTotal = { dayStart: number; totalMs: number };

export type WeeklySummary = {
  range: WeekRange;
  totalMs: number;
  sessionCount: number;
  completedTasks: number;
  perDay: DayTotal[];
  isEmpty: boolean;
};

/** İçinde bulunulan haftanın [Pazartesi 00:00, sonraki Pazartesi 00:00) aralığı. */
export function weekRange(now: Date): WeekRange {
  const daysSinceMonday = (now.getDay() + 6) % 7;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
  return { start: start.getTime(), end: end.getTime() };
}

/** Bu haftaya ait oturumlar; bitiş anı aralığa göre belirlenir, aynı kimlik bir kez sayılır. */
export function sessionsInWeek<T extends SessionRecord>(sessions: readonly T[], range: WeekRange): T[] {
  const seen = new Set<string>();
  return sessions.filter((session) => {
    if (session.endedAt < range.start || session.endedAt >= range.end || seen.has(session.id)) {
      return false;
    }
    seen.add(session.id);
    return true;
  });
}

/** Oturum sürelerinin toplamı (ms). */
export function sumDurationMs(sessions: readonly SessionRecord[]): number {
  return sessions.reduce((sum, session) => sum + session.durationMs, 0);
}

/** Yapıldı durumundaki görev sayısı. */
export function completedTaskCount(tasks: readonly TaskRecord[]): number {
  return tasks.filter((task) => task.done).length;
}

/** Haftanın 7 günü için (Pazartesi → Pazar) günlük odak toplamları. */
export function dailyTotals(sessions: readonly SessionRecord[], range: WeekRange): DayTotal[] {
  const start = new Date(range.start);
  return Array.from({ length: 7 }, (_, index) => {
    const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index).getTime();
    const dayEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index + 1).getTime();
    const totalMs = sumDurationMs(sessions.filter((s) => s.endedAt >= dayStart && s.endedAt < dayEnd));
    return { dayStart, totalMs };
  });
}

/** Ekranın göstereceği tüm değerleri tek yerde hesaplar. */
export function buildWeeklySummary(
  sessions: readonly SessionRecord[],
  tasks: readonly TaskRecord[],
  now: Date,
): WeeklySummary {
  const range = weekRange(now);
  const weekSessions = sessionsInWeek(sessions, range);
  const completedTasks = completedTaskCount(tasks);
  return {
    range,
    totalMs: sumDurationMs(weekSessions),
    sessionCount: weekSessions.length,
    completedTasks,
    perDay: dailyTotals(weekSessions, range),
    isEmpty: weekSessions.length === 0 && completedTasks === 0,
  };
}

/** Süreyi okunur metne çevirir: "0 dk", "45 dk", "1 sa 5 dk". Saniyeler yuvarlanır. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.round(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes} dk`;
  }
  return minutes === 0 ? `${hours} sa` : `${hours} sa ${minutes} dk`;
}
