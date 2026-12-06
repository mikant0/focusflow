import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseStoredTasks, type Task } from './taskModel';

// Veri şimdilik yalnızca cihazda tutulur; Firebase (Firestore) bağlanınca bu dosya değişecek.
export const TASKS_STORAGE_KEY = 'focusflow/tasks/v1';

export async function loadTasks(): Promise<Task[]> {
  return parseStoredTasks(await AsyncStorage.getItem(TASKS_STORAGE_KEY));
}

export async function saveTasks(tasks: readonly Task[]): Promise<void> {
  await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
}
