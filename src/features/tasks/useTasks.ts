import { useEffect, useState } from 'react';

import {
  addTask,
  nextStatus,
  removeTask,
  setTaskStatus,
  type Task,
  type TaskInput,
  toggleTask,
  updateTask,
} from './taskModel';
import { loadTasks, saveTasks } from './taskStorage';

/** "Geri al" çubuğunun ekranda kalma süresi. */
export const UNDO_TIMEOUT_MS = 5000;

type UndoState = { message: string; previous: Task[] };

/**
 * Görev listesini cihazdan yükler, her değişiklikte kaydeder ve
 * ekleme/düzenleme/silme işlemlerini geri almayı sağlar.
 * add/update: hata varsa mesajı, başarılıysa null döner.
 */
export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [undo, setUndo] = useState<UndoState | null>(null);

  useEffect(() => {
    let active = true;
    void loadTasks()
      .catch(() => [])
      .then((stored) => {
        if (active) {
          setTasks(stored);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      saveTasks(tasks).catch(() => undefined);
    }
  }, [tasks, loaded]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  /** Yeni listeyi uygular; mesaj verilirse önceki listeyi geri almak için saklar. */
  const commit = (next: Task[], undoMessage?: string) => {
    setUndo(undoMessage ? { message: undoMessage, previous: tasks } : null);
    setTasks(next);
  };

  const add = (input: TaskInput): string | null => {
    const result = addTask(tasks, input);
    if (!result.ok) return result.error;
    commit(result.tasks, 'Görev eklendi.');
    return null;
  };

  const update = (id: string, input: TaskInput): string | null => {
    const result = updateTask(tasks, id, input);
    if (!result.ok) return result.error;
    commit(result.tasks, 'Görev güncellendi.');
    return null;
  };

  const remove = (id: string) => commit(removeTask(tasks, id), 'Görev silindi.');
  const toggle = (id: string) => commit(toggleTask(tasks, id));
  const cycleStatus = (task: Task) => commit(setTaskStatus(tasks, task.id, nextStatus(task.status)));

  const undoLast = () => {
    if (!undo) return;
    setTasks(undo.previous);
    setUndo(null);
  };

  return {
    tasks,
    loaded,
    add,
    update,
    remove,
    toggle,
    cycleStatus,
    undoMessage: undo?.message ?? null,
    undoLast,
  };
}
