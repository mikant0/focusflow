/**
 * Görev başına toplam odak süresi (FR-02 + FR-04).
 *
 * Oturum kayıtları İlker'in zamanlayıcısından gelir (timer/sessions.ts → FocusSession).
 * Burada yalnızca ihtiyaç duyulan iki alan kullanılır, böylece görevler modülü
 * zamanlayıcının iç yapısına bağlanmaz.
 */
export type SessionLike = {
  taskId: string;
  durationMs: number;
};

/** Oturumları görev kimliğine göre toplar: taskId → toplam süre (ms). */
export function focusTotalsByTask(sessions: readonly SessionLike[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const session of sessions) {
    if (session.durationMs > 0) {
      totals.set(session.taskId, (totals.get(session.taskId) ?? 0) + session.durationMs);
    }
  }
  return totals;
}

/**
 * Toplam süreyi kısa metne çevirir: 0 → "", 20 sn → "1 dk'dan az", 25 dk → "25 dk",
 * 90 dk → "1 sa 30 dk", 120 dk → "2 sa". Dakikalar en yakın tam sayıya yuvarlanır.
 */
export function formatFocusTotal(totalMs: number): string {
  if (!Number.isFinite(totalMs) || totalMs <= 0) {
    return '';
  }
  const minutes = Math.round(totalMs / 60_000);
  if (minutes < 1) {
    return "1 dk'dan az";
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${minutes} dk`;
  }
  return rest === 0 ? `${hours} sa` : `${hours} sa ${rest} dk`;
}
