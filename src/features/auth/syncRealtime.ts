import { collection, onSnapshot, type Firestore, type QuerySnapshot } from 'firebase/firestore';

import { db } from '../../shared/firebase';
import type { Habit } from '../habits/habitLogic';
import type { Task } from '../tasks/taskModel';
import type { FocusSession } from '../timer/sessions';
import { fromFirestoreHabit, fromFirestoreSession, fromFirestoreTask } from './syncDataLogic';

export type UserCollectionsHandlers = {
  onTasks: (tasks: Task[]) => void;
  onHabits: (habits: Habit[]) => void;
  onSessions: (sessions: FocusSession[]) => void;
  onError?: (error: unknown) => void;
};

export type SyncCollectionSubscriber = (
  uid: string,
  handlers: UserCollectionsHandlers
) => () => void;

function mapSnapshotDocs<T>(
  snapshot: QuerySnapshot,
  parser: (id: string, data: Record<string, unknown>) => T | null
): T[] {
  const items: T[] = [];
  for (const snapDoc of snapshot.docs) {
    const parsed = parser(snapDoc.id, snapDoc.data() as Record<string, unknown>);
    if (parsed) {
      items.push(parsed);
    }
  }
  return items;
}

function subscribeSingleCollection<T>(
  dbInstance: Firestore,
  uid: string,
  collectionName: 'tasks' | 'habits' | 'sessions',
  parser: (id: string, data: Record<string, unknown>) => T | null,
  onData: (items: T[]) => void,
  onError?: (error: unknown) => void
): () => void {
  const ref = collection(dbInstance, 'users', uid, collectionName);
  return onSnapshot(
    ref,
    (snapshot) => {
      onData(mapSnapshotDocs(snapshot, parser));
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Oturumu açık kullanıcının Firestore alt koleksiyonlarını (tasks, habits, sessions)
 * gerçek zamanlı olarak dinler (FR-06).
 */
export function createFirestoreCollectionSubscriber(
  dbInstance: Firestore = db
): SyncCollectionSubscriber {
  return (uid, handlers) => {
    const cleanUid = uid.trim();
    if (!cleanUid) {
      return () => undefined;
    }

    const unsubTasks = subscribeSingleCollection(
      dbInstance,
      cleanUid,
      'tasks',
      fromFirestoreTask,
      handlers.onTasks,
      handlers.onError
    );
    const unsubHabits = subscribeSingleCollection(
      dbInstance,
      cleanUid,
      'habits',
      fromFirestoreHabit,
      handlers.onHabits,
      handlers.onError
    );
    const unsubSessions = subscribeSingleCollection(
      dbInstance,
      cleanUid,
      'sessions',
      fromFirestoreSession,
      handlers.onSessions,
      handlers.onError
    );

    return () => {
      unsubTasks();
      unsubHabits();
      unsubSessions();
    };
  };
}
