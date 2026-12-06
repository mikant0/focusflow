/**
 * FR-05 · Alışkanlık ve seri (UC-04)
 *
 * Kabul kriterleri:
 * - Aynı gün ikinci işaret seriyi artırmaz.
 * - Atlanan günde seri sıfırlanır.
 * - Gün sınırı cihazın yerel saatine göre belirlenir.
 *
 * Bu dosyadaki fonksiyonlar saftır: tarih dışarıdan verilir, durum değiştirilmez.
 * Böylece T03 testleri saati sabitleyerek sınır değerleri deneyebilir.
 */

/** Yerel takvim günü, `YYYY-MM-DD` biçiminde (örn. `2026-12-03`). */
export type DateKey = string;

export type HabitAccent = 'teal' | 'sky' | 'emerald' | 'amber' | 'violet';

export type Habit = {
  id: string;
  name: string;
  /** İşaretlenen günler; tekrarsız ve artan sırada tutulur. */
  completions: DateKey[];
  /** İsteğe bağlı kısa açıklama veya hatırlatma notu. */
  note?: string;
  /** Haftalık hedef gün sayısı (1–7, varsayılan 7). */
  weeklyTarget?: number;
  /** Tamamlandığında kart vurgusunda kullanılacak renk teması. */
  accent?: HabitAccent;
};

export const HABIT_NAME_MIN = 1;
export const HABIT_NAME_MAX = 50;
export const HABIT_NOTE_MAX = 120;
export const MIN_WEEKLY_TARGET = 1;
export const MAX_WEEKLY_TARGET = 7;
export const DEFAULT_WEEKLY_TARGET = 7;

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Bir anı, cihazın yerel saat dilimindeki takvim gününe çevirir (UTC değil). */
export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD` anahtarını gün sayısına çevirir; yaz saati geçişlerinden etkilenmez. */
function toDayNumber(key: DateKey): number {
  const match = DATE_KEY_PATTERN.exec(key);
  if (!match) {
    throw new Error(`Geçersiz tarih anahtarı: ${key}`);
  }
  const [, year, month, day] = match;
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / DAY_MS;
}

/** İki gün arasındaki tam gün farkı (`to - from`). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return toDayNumber(to) - toDayNumber(from);
}

export type NameValidation = { ok: true; value: string } | { ok: false; error: string };

/** Alışkanlık adı: baştaki/sondaki boşluklar atılır, 1–50 karakter olmalı. */
export function validateHabitName(raw: string): NameValidation {
  const value = raw.trim();
  if (value.length < HABIT_NAME_MIN) {
    return { ok: false, error: 'Alışkanlık adı boş olamaz.' };
  }
  if (value.length > HABIT_NAME_MAX) {
    return { ok: false, error: `Alışkanlık adı en fazla ${HABIT_NAME_MAX} karakter olabilir.` };
  }
  return { ok: true, value };
}

export function createHabit(id: string, name: string): Habit {
  return { id, name, completions: [] };
}

export function isDoneOn(habit: Habit, day: DateKey): boolean {
  return habit.completions.includes(day);
}

export type MarkResult = { habit: Habit; changed: boolean };

/**
 * Alışkanlığı verilen anın yerel gününde işaretler.
 * O gün zaten işaretliyse alışkanlık olduğu gibi döner (`changed: false`), seri artmaz.
 */
export function markDone(habit: Habit, now: Date): MarkResult {
  const today = toDateKey(now);
  if (isDoneOn(habit, today)) {
    return { habit, changed: false };
  }
  const completions = [...habit.completions, today].sort((a, b) => a.localeCompare(b));
  return { habit: { ...habit, completions }, changed: true };
}

/** Bugünkü işareti geri alır (yanlışlıkla basıldıysa). Bugün işaretli değilse değişiklik yapmaz. */
export function unmarkToday(habit: Habit, now: Date): MarkResult {
  const today = toDateKey(now);
  if (!isDoneOn(habit, today)) {
    return { habit, changed: false };
  }
  const completions = habit.completions.filter((day) => day !== today);
  return { habit: { ...habit, completions }, changed: true };
}

/** Belirli bir takvim gününde (bugün veya öncesi) işareti açıp kapatır; gelecek tarihleri yoksayar. */
export function toggleCompletionOn(habit: Habit, day: DateKey, today: DateKey): MarkResult {
  if (daysBetween(today, day) > 0) {
    return { habit, changed: false };
  }
  const completions = isDoneOn(habit, day)
    ? habit.completions.filter((item) => item !== day)
    : [...habit.completions, day].sort((a, b) => a.localeCompare(b));
  return { habit: { ...habit, completions }, changed: true };
}

/**
 * Güncel seri: bugünden (ya da bugün henüz işaretlenmediyse dünden) geriye doğru
 * kesintisiz işaretlenmiş gün sayısı.
 *
 * - Bugün işaretli değil ama dün işaretliyse seri sürüyor sayılır (gün henüz bitmedi).
 * - En son işaret dünden daha eskiyse en az bir gün atlanmıştır: seri 0.
 * - Gelecek tarihli işaretler (saat geri alınmışsa) sayılmaz.
 */
export function currentStreak(habit: Habit, now: Date): number {
  const today = toDateKey(now);
  const days = new Set(habit.completions);
  let cursor = toDayNumber(today);
  if (!days.has(today)) {
    cursor -= 1;
  }
  let streak = 0;
  while (days.has(fromDayNumber(cursor))) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

/** Şimdiye kadarki en uzun seri (bilgi amaçlı). */
export function longestStreak(habit: Habit): number {
  let best = 0;
  let run = 0;
  let previous: DateKey | null = null;
  for (const day of habit.completions) {
    run = previous !== null && daysBetween(previous, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export type HabitUpdateInput = {
  name: string;
  note?: string;
  weeklyTarget?: number;
  accent?: HabitAccent;
};

export type HabitUpdateResult = { ok: true; habit: Habit } | { ok: false; error: string };

/** Haftalık hedef gün sayısını 1–7 aralığına normalize eder. */
export function normalizeWeeklyTarget(target?: number): number {
  if (typeof target !== 'number' || !Number.isFinite(target)) {
    return DEFAULT_WEEKLY_TARGET;
  }
  const rounded = Math.round(target);
  return Math.min(MAX_WEEKLY_TARGET, Math.max(MIN_WEEKLY_TARGET, rounded));
}

/** Alışkanlık adını, notunu, haftalık hedefini ve vurgu rengini doğrulayarak günceller. */
export function updateHabitDetails(habit: Habit, input: HabitUpdateInput): HabitUpdateResult {
  const nameCheck = validateHabitName(input.name);
  if (!nameCheck.ok) {
    return nameCheck;
  }
  const trimmedNote = input.note?.trim().slice(0, HABIT_NOTE_MAX);
  const weeklyTarget = normalizeWeeklyTarget(input.weeklyTarget);
  const nextHabit: Habit = {
    id: habit.id,
    name: nameCheck.value,
    completions: habit.completions,
    ...(trimmedNote ? { note: trimmedNote } : {}),
    ...(weeklyTarget !== DEFAULT_WEEKLY_TARGET ? { weeklyTarget } : {}),
    ...(input.accent && input.accent !== 'teal' ? { accent: input.accent } : {}),
  };
  return { ok: true, habit: nextHabit };
}

export type DaySlot = {
  key: DateKey;
  weekday: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
};

export type WeekPage = {
  id: DateKey;
  label: string;
  isCurrentWeek: boolean;
  days: DaySlot[];
};

const WEEKDAY_MONDAY_FIRST = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;
const MONTH_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'] as const;

function formatWeekRangeLabel(start: Date, end: Date): string {
  const startMonth = MONTH_SHORT[start.getMonth()];
  const endMonth = MONTH_SHORT[end.getMonth()];
  if (startMonth === endMonth) {
    return `${start.getDate()} – ${end.getDate()} ${endMonth}`;
  }
  return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth}`;
}

/**
 * Pazartesi başlangıçlı takvim haftaları üretir (en eski -> bu hafta sırasıyla).
 * Bugünden sonraki günler `isFuture: true` olarak işaretlenir.
 */
export function buildCalendarWeeks(anchor: Date, weekCount = 6): WeekPage[] {
  const todayKey = toDateKey(anchor);
  const dayOfWeek = anchor.getDay();
  const offsetFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const currentMonday = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - offsetFromMonday,
  );

  const pages: WeekPage[] = [];
  for (let w = weekCount - 1; w >= 0; w -= 1) {
    const monday = new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() - w * 7,
    );
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    const days: DaySlot[] = [];
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + d);
      const key = toDateKey(date);
      days.push({
        key,
        weekday: WEEKDAY_MONDAY_FIRST[d],
        dayNumber: date.getDate(),
        isToday: key === todayKey,
        isFuture: daysBetween(todayKey, key) > 0,
      });
    }
    pages.push({
      id: toDateKey(monday),
      label: formatWeekRangeLabel(monday, sunday),
      isCurrentWeek: w === 0,
      days,
    });
  }
  return pages;
}

function fromDayNumber(dayNumber: number): DateKey {
  const date = new Date(dayNumber * DAY_MS);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}
