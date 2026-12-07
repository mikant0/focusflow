import { useCallback, useState } from 'react';

import { useOptionalSync } from '../auth/SyncProvider';
import {
  createHabit,
  type DateKey,
  type Habit,
  type HabitUpdateInput,
  markDone,
  toDateKey,
  toggleCompletionOn,
  unmarkToday,
  updateHabitDetails,
  validateHabitName,
} from './habitLogic';

let nextId = 0;
function generateId(): string {
  nextId += 1;
  return `habit-${Date.now()}-${nextId}`;
}

export type AddResult = { ok: true } | { ok: false; error: string };

function resolveDisplayedHabits(
  sync: ReturnType<typeof useOptionalSync>,
  initial: Habit[] | undefined,
  localHabits: Habit[]
): Habit[] {
  if (sync?.uid) {
    return sync.habits ?? [];
  }
  if (sync && initial === undefined) {
    return sync.localHabits;
  }
  return localHabits;
}

/**
 * Alışkanlık listesinin durumu. Saat dışarıdan verilebilir (testler için).
 * Oturum açıkken users/{uid}/habits ile eşitlenir; oturum yokken cihazda yerel kalır.
 */
export function useHabits(now: () => Date = () => new Date(), initial?: Habit[]) {
  const sync = useOptionalSync();
  const isSynced = Boolean(sync?.uid);
  const useProviderLocal = Boolean(sync && !isSynced && initial === undefined);

  const [localHabits, setLocalHabits] = useState<Habit[]>(initial ?? []);
  const habits = resolveDisplayedHabits(sync, initial, localHabits);

  const applyChange = useCallback(
    (transform: (list: Habit[]) => Habit[]) => {
      if (isSynced && sync) {
        const next = transform(habits);
        if (next !== habits) {
          sync.commitHabits(habits, next);
        }
        return;
      }
      if (useProviderLocal && sync) {
        sync.setLocalHabits(transform);
        return;
      }
      setLocalHabits(transform);
    },
    [isSynced, useProviderLocal, sync, habits]
  );

  const addHabit = useCallback(
    (rawName: string): AddResult => {
      const result = validateHabitName(rawName);
      if (!result.ok) {
        return result;
      }
      applyChange((list) => [...list, createHabit(generateId(), result.value)]);
      return { ok: true };
    },
    [applyChange]
  );

  const update = useCallback(
    (id: string, change: (habit: Habit) => { habit: Habit; changed: boolean }) => {
      applyChange((list) => {
        let dirty = false;
        const next = list.map((habit) => {
          if (habit.id !== id) return habit;
          const result = change(habit);
          if (result.changed) dirty = true;
          return result.habit;
        });
        return dirty ? next : list;
      });
    },
    [applyChange]
  );

  const markToday = useCallback(
    (id: string) => update(id, (habit) => markDone(habit, now())),
    [now, update]
  );

  const undoToday = useCallback(
    (id: string) => update(id, (habit) => unmarkToday(habit, now())),
    [now, update]
  );

  const toggleDay = useCallback(
    (id: string, day: DateKey) =>
      update(id, (habit) => toggleCompletionOn(habit, day, toDateKey(now()))),
    [now, update],
  );

  const editHabit = useCallback(
    (id: string, input: HabitUpdateInput): AddResult => {
      const target = habits.find((habit) => habit.id === id);
      if (!target) {
        return { ok: false, error: 'Alışkanlık bulunamadı.' };
      }
      const checked = updateHabitDetails(target, input);
      if (!checked.ok) {
        return checked;
      }
      applyChange((list) => list.map((habit) => (habit.id === id ? checked.habit : habit)));
      return { ok: true };
    },
    [habits, applyChange],
  );

  const removeHabit = useCallback(
    (id: string) => {
      applyChange((list) => list.filter((habit) => habit.id !== id));
    },
    [applyChange]
  );

  return { habits, addHabit, markToday, undoToday, toggleDay, editHabit, removeHabit };
}
