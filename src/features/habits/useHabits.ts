import { useCallback, useState } from 'react';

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

/**
 * Alışkanlık listesinin durumu. Saat dışarıdan verilebilir (testler için).
 *
 * Not: Kalıcılık (Firestore / cihaz depolaması) Enes'in veri modeli ve
 * ADR-0005 kararı netleşince bu hook'a bağlanacak; şu an veriler bellekte tutulur.
 */
export function useHabits(now: () => Date = () => new Date(), initial: Habit[] = []) {
  const [habits, setHabits] = useState<Habit[]>(initial);

  const addHabit = useCallback((rawName: string): AddResult => {
    const result = validateHabitName(rawName);
    if (!result.ok) {
      return result;
    }
    setHabits((list) => [...list, createHabit(generateId(), result.value)]);
    return { ok: true };
  }, []);

  const update = useCallback((id: string, change: (habit: Habit) => Habit) => {
    setHabits((list) => list.map((habit) => (habit.id === id ? change(habit) : habit)));
  }, []);

  const markToday = useCallback(
    (id: string) => update(id, (habit) => markDone(habit, now()).habit),
    [now, update],
  );

  const undoToday = useCallback(
    (id: string) => update(id, (habit) => unmarkToday(habit, now()).habit),
    [now, update],
  );

  const toggleDay = useCallback(
    (id: string, day: DateKey) =>
      update(id, (habit) => toggleCompletionOn(habit, day, toDateKey(now())).habit),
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
      setHabits((list) => list.map((habit) => (habit.id === id ? checked.habit : habit)));
      return { ok: true };
    },
    [habits],
  );

  const removeHabit = useCallback((id: string) => {
    setHabits((list) => list.filter((habit) => habit.id !== id));
  }, []);

  return { habits, addHabit, markToday, undoToday, toggleDay, editHabit, removeHabit };
}
