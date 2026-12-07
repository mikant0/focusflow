import {
  type DateKey,
  DEFAULT_WEEKLY_TARGET,
  type Habit,
  type HabitAccent,
  HABIT_NOTE_MAX,
  normalizeWeeklyTarget,
} from '../habits/habitLogic';
import { normalizeTask, type Task } from '../tasks/taskModel';
import type { FocusSession } from '../timer/sessions';
import { applyPendingWrites, type SyncOperation, type SyncTargetCollection } from './syncLogic';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Görev nesnesini Firestore güvenlik kurallarına (title: 1–100) uygun payload'a çevirir. */
export function toFirestoreTaskPayload(task: Task): Record<string, unknown> {
  return {
    id: task.id,
    title: task.title,
    done: task.done,
    status: task.status,
    priority: task.priority,
    category: task.category,
    dueDate: task.dueDate,
  };
}

/** Alışkanlığı Firestore güvenlik kurallarına (title: 1–100) uygun payload'a çevirir. */
export function toFirestoreHabitPayload(habit: Habit): Record<string, unknown> {
  return {
    id: habit.id,
    title: habit.name,
    name: habit.name,
    completions: [...habit.completions],
    // Varsayılanlar da yazılır; böylece silinen not/renk diğer cihazda eski değerde kalmaz.
    note: habit.note ?? '',
    weeklyTarget: habit.weeklyTarget ?? DEFAULT_WEEKLY_TARGET,
    accent: habit.accent ?? 'teal',
  };
}

/** Odak oturumunu Firestore güvenlik kurallarına (taskId: string >= 1) uygun payload'a çevirir. */
export function toFirestoreSessionPayload(session: FocusSession): Record<string, unknown> {
  return {
    id: session.id,
    taskId: session.taskId,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    durationMs: session.durationMs,
  };
}

/** Firestore görev belgesini uygulama görev modeline çevirir. */
export function fromFirestoreTask(id: string, data: Record<string, unknown>): Task | null {
  if (!id.trim()) {
    return null;
  }
  return normalizeTask({ ...data, id });
}

function readHabitName(data: Record<string, unknown>): string {
  const raw =
    typeof data.name === 'string'
      ? data.name
      : typeof data.title === 'string'
        ? data.title
        : '';
  return raw.trim();
}

function normalizeCompletions(raw: unknown): DateKey[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const unique = new Set<DateKey>();
  for (const entry of raw) {
    if (typeof entry === 'string' && DATE_KEY_PATTERN.test(entry)) {
      unique.add(entry);
    }
  }
  return [...unique].sort((a, b) => a.localeCompare(b));
}

const HABIT_ACCENTS: readonly HabitAccent[] = ['sky', 'emerald', 'amber', 'violet'];

/** İsteğe bağlı alanları okur; boş ya da varsayılan değerler modele eklenmez. */
function readHabitExtras(data: Record<string, unknown>): Partial<Habit> {
  const note = typeof data.note === 'string' ? data.note.trim().slice(0, HABIT_NOTE_MAX) : '';
  const weeklyTarget = normalizeWeeklyTarget(data.weeklyTarget as number | undefined);
  const accent = HABIT_ACCENTS.find((value) => value === data.accent);
  return {
    ...(note ? { note } : {}),
    ...(weeklyTarget !== DEFAULT_WEEKLY_TARGET ? { weeklyTarget } : {}),
    ...(accent ? { accent } : {}),
  };
}

/** Firestore alışkanlık belgesini uygulama alışkanlık modeline çevirir. */
export function fromFirestoreHabit(id: string, data: Record<string, unknown>): Habit | null {
  const cleanId = id.trim();
  const name = readHabitName(data);
  if (!cleanId || !name) {
    return null;
  }
  return {
    id: cleanId,
    name,
    completions: normalizeCompletions(data.completions),
    ...readHabitExtras(data),
  };
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** Firestore oturum belgesini uygulama odak oturumu modeline çevirir. */
export function fromFirestoreSession(
  id: string,
  data: Record<string, unknown>
): FocusSession | null {
  const cleanId = id.trim();
  const taskId = typeof data.taskId === 'string' ? data.taskId.trim() : '';
  if (!cleanId || !taskId) {
    return null;
  }
  const { startedAt, endedAt, durationMs } = data;
  if (
    !isFiniteNonNegative(startedAt) ||
    !isFiniteNonNegative(endedAt) ||
    !isFiniteNonNegative(durationMs)
  ) {
    return null;
  }
  return { id: cleanId, taskId, startedAt, endedAt, durationMs };
}

/** Uzak kayıtları bekleyen çevrimdışı kuyruk işlemleriyle birleştirip geçerli modele dönüştürür. */
export function mergeSyncedCollection<T extends { id: string }>(
  remote: readonly T[],
  queue: readonly SyncOperation[],
  collectionName: SyncTargetCollection,
  uid: string,
  parseRecord: (id: string, data: Record<string, unknown>) => T | null
): T[] {
  const mergedRaw = applyPendingWrites(
    remote as (T & Record<string, unknown>)[],
    queue,
    collectionName,
    uid
  );
  const parsed: T[] = [];
  for (const item of mergedRaw) {
    const normalized = parseRecord(item.id, item as Record<string, unknown>);
    if (normalized) {
      parsed.push(normalized);
    }
  }
  return parsed;
}

export type CollectionDiff<T extends { id: string }> = {
  upserts: T[];
  deletedIds: string[];
};

/** İki immutable liste arasındaki eklenen/güncellenen ve silinen kayıtları hesaplar. */
export function diffById<T extends { id: string }>(
  previous: readonly T[],
  next: readonly T[]
): CollectionDiff<T> {
  const prevById = new Map<string, T>();
  for (const item of previous) {
    prevById.set(item.id, item);
  }

  const nextIds = new Set<string>();
  const upserts: T[] = [];
  for (const item of next) {
    nextIds.add(item.id);
    if (prevById.get(item.id) !== item) {
      upserts.push(item);
    }
  }

  const deletedIds = previous.filter((item) => !nextIds.has(item.id)).map((item) => item.id);
  return { upserts, deletedIds };
}
