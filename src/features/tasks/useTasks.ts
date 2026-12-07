import { useEffect, useState } from 'react';

import { useOptionalSync } from '../auth/SyncProvider';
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

type UndoState = { message: string; previous: Task[]; forSynced: boolean };

function resolveTaskState(
  sync: ReturnType<typeof useOptionalSync>,
  localTasks: Task[],
  localLoaded: boolean,
  undo: UndoState | null
) {
  const isSynced = Boolean(sync?.uid);
  return {
    isSynced,
    tasks: isSynced ? (sync?.tasks ?? []) : localTasks,
    loaded: isSynced ? Boolean(sync?.tasksLoaded) : localLoaded,
    activeUndo: undo && undo.forSynced === isSynced ? undo : null,
  };
}

/**
 * Görev listesini oturum yokken cihazdan yükler ve kaydeder,
 * oturum açıkken users/{uid}/tasks ile eşitler (FR-02, FR-06).
 * add/update: hata varsa mesajı, başarılıysa null döner.
 */
export function useTasks() {
  const sync = useOptionalSync();
  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  const [localLoaded, setLocalLoaded] = useState(false);
  const [undo, setUndo] = useState<UndoState | null>(null);
  const { isSynced, tasks, loaded, activeUndo } = resolveTaskState(sync, localTasks, localLoaded, undo);

  useEffect(() => {
    if (isSynced) {
      return undefined;
    }
    let active = true;
    void loadTasks()
      .catch(() => [])
      .then((stored) => {
        if (active) {
          setLocalTasks(stored);
          setLocalLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [isSynced]);

  useEffect(() => {
    if (!isSynced && localLoaded) {
      saveTasks(localTasks).catch(() => undefined);
    }
  }, [isSynced, localTasks, localLoaded]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  /** Yeni listeyi uygular; mesaj verilirse önceki listeyi geri almak için saklar. */
  const commit = (next: Task[], undoMessage?: string) => {
    setUndo(undoMessage ? { message: undoMessage, previous: tasks, forSynced: isSynced } : null);
    if (sync?.uid) {
      sync.commitTasks(tasks, next);
      return;
    }
    setLocalTasks(next);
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
    if (!activeUndo) return;
    if (isSynced && sync) {
      sync.commitTasks(tasks, activeUndo.previous);
    } else {
      setLocalTasks(activeUndo.previous);
    }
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
    undoMessage: activeUndo?.message ?? null,
    undoLast,
  };
}
