/**
 * Giriş yapılmamışken eklenen alışkanlıkları cihazda saklar (FR-05).
 * Giriş yapılınca bu kayıtlar hesaba aktarılır ve cihazdan silinir (FR-06).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import type { Habit } from '../habits/habitLogic';
import { fromFirestoreHabit } from './syncDataLogic';

export const HABITS_STORAGE_KEY = 'focusflow/habits/v1';

/** Kayıtlı metni alışkanlık listesine çevirir; bozuk JSON ya da hatalı kayıtlar atlanır. */
export function parseStoredHabits(raw: string | null): Habit[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.flatMap((item: unknown) => {
    const record = (item ?? {}) as Record<string, unknown>;
    const habit = typeof record.id === 'string' ? fromFirestoreHabit(record.id, record) : null;
    return habit ? [habit] : [];
  });
}

/** Cihazdaki ve bellekteki listeyi birleştirir; aynı kimlikte bellekteki güncel olandır. */
export function mergeHabits(stored: readonly Habit[], current: readonly Habit[]): Habit[] {
  const byId = new Map([...stored, ...current].map((habit) => [habit.id, habit]));
  return [...byId.values()];
}

export async function loadHabits(): Promise<Habit[]> {
  return parseStoredHabits(await AsyncStorage.getItem(HABITS_STORAGE_KEY));
}

export async function saveHabits(habits: readonly Habit[]): Promise<void> {
  await AsyncStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
}

/** Yerel alışkanlık listesi: açılışta cihazdan yüklenir, her değişiklikte kaydedilir. */
export function useStoredHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void loadHabits()
      .catch(() => [])
      .then((stored) => {
        if (active) {
          // Yükleme bitmeden eklenen alışkanlık kaybolmasın.
          setHabits((current) => mergeHabits(stored, current));
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      saveHabits(habits).catch(() => undefined);
    }
  }, [habits, loaded]);

  return [habits, setHabits] as const;
}
