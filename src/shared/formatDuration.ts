/**
 * Saniyeyi "DD:SS" biçiminde yazar (ör. 1500 -> "25:00").
 * Negatif ya da sonlu olmayan değerler 0 kabul edilir.
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
