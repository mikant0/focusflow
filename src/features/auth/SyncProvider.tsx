import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { db } from '../../shared/firebase';
import type { Habit } from '../habits/habitLogic';
import type { Task } from '../tasks/taskModel';
import { loadTasks, saveTasks } from '../tasks/taskStorage';
import { addSession, type FocusSession } from '../timer/sessions';
import { type AuthGateway, getFirebaseAuthGateway } from './authService';
import {
  diffById,
  fromFirestoreHabit,
  fromFirestoreSession,
  fromFirestoreTask,
  mergeSyncedCollection,
  toFirestoreHabitPayload,
  toFirestoreSessionPayload,
  toFirestoreTaskPayload,
} from './syncDataLogic';
import { loadHabits, mergeHabits, saveHabits, useStoredHabits } from './localHabitStorage';
import { createSyncOperation, type SyncOperation, type SyncSnapshot } from './syncLogic';
import {
  createFirestoreCollectionSubscriber,
  type SyncCollectionSubscriber,
} from './syncRealtime';
import {
  createFirestoreSyncTransport,
  createSyncEngine,
  type SyncEngine,
  type SyncStorage,
  type SyncTransport,
} from './syncService';

type SyncEnqueueInput = Parameters<SyncEngine['enqueueAndSync']>[0];

export type SyncContextValue = {
  uid: string | null;
  snapshot: SyncSnapshot | null;
  tasks: Task[] | null;
  tasksLoaded: boolean;
  habits: Habit[] | null;
  sessions: FocusSession[] | null;
  localHabits: Habit[];
  setLocalHabits: (updater: Habit[] | ((prev: Habit[]) => Habit[])) => void;
  commitTasks: (previous: readonly Task[], next: readonly Task[]) => void;
  commitHabits: (previous: readonly Habit[], next: readonly Habit[]) => void;
  pushSession: (session: FocusSession) => void;
  retrySync: () => Promise<void>;
  clearLocalSync: () => Promise<void>;
};

const SyncContext = createContext<SyncContextValue | null>(null);

export type SyncProviderProps = {
  children: ReactNode;
  authGateway?: AuthGateway;
  storage?: SyncStorage;
  transport?: SyncTransport;
  subscribeCollections?: SyncCollectionSubscriber;
};

type ScopedSyncState = {
  uid: string;
  snapshot: SyncSnapshot;
  queue: readonly SyncOperation[];
  inFlight: SyncOperation[];
  remoteTasks: Task[] | null;
  remoteHabits: Habit[] | null;
  remoteSessions: FocusSession[] | null;
  loaded: boolean;
};

function createInitialScopedState(uid: string, engine: SyncEngine): ScopedSyncState {
  return {
    uid,
    snapshot: engine.getSnapshot(),
    queue: engine.getQueue(),
    inFlight: [],
    remoteTasks: null,
    remoteHabits: null,
    remoteSessions: null,
    loaded: false,
  };
}

function buildCollectionInputs<T extends { id: string }>(
  collection: 'tasks' | 'habits',
  previous: readonly T[],
  next: readonly T[],
  toPayload: (item: T) => Record<string, unknown>
): SyncEnqueueInput[] {
  const { upserts, deletedIds } = diffById(previous, next);
  return [
    ...upserts.map<SyncEnqueueInput>((item) => ({
      collection,
      docId: item.id,
      type: 'upsert',
      payload: toPayload(item),
    })),
    ...deletedIds.map<SyncEnqueueInput>((docId) => ({
      collection,
      docId,
      type: 'delete',
    })),
  ];
}

function toInFlightOp(uid: string, input: SyncEnqueueInput, index: number): SyncOperation {
  return createSyncOperation({
    uid,
    collection: input.collection,
    docId: input.docId,
    type: input.type,
    payload: input.payload,
    opId: `inflight-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
  });
}

async function migrateAnonymousRecords(
  engine: SyncEngine,
  localHabitsSnapshot: Habit[],
  clearAnonymousHabits: () => void,
  enqueueInputs: (inputs: SyncEnqueueInput[]) => void
): Promise<void> {
  const anonTasks = await loadTasks();
  // Açılışta oturum geri yüklenirse bellek henüz boş olabilir; cihazdaki kayıt da okunur.
  const anonHabits = mergeHabits(await loadHabits(), localHabitsSnapshot);
  const taskInputs = anonTasks.map<SyncEnqueueInput>((task) => ({
    collection: 'tasks',
    docId: task.id,
    type: 'upsert',
    payload: toFirestoreTaskPayload(task),
  }));
  const habitInputs = anonHabits.map<SyncEnqueueInput>((habit) => ({
    collection: 'habits',
    docId: habit.id,
    type: 'upsert',
    payload: toFirestoreHabitPayload(habit),
  }));

  const allInputs = [...taskInputs, ...habitInputs];
  if (allInputs.length > 0) {
    enqueueInputs(allInputs);
    if (taskInputs.length > 0) {
      await saveTasks([]);
    }
    if (habitInputs.length > 0) {
      await saveHabits([]);
      clearAnonymousHabits();
    }
  }
  await engine.flush();
}

/**
 * Oturumu açık kullanıcılar için görev, alışkanlık ve oturumları users/{uid}/...
 * altına gerçek zamanlı ve çevrimdışı kuyrukla eşitler (FR-06).
 */
export function SyncProvider({
  children,
  authGateway,
  storage = AsyncStorage,
  transport,
  subscribeCollections,
}: SyncProviderProps) {
  const activeGateway = useMemo(() => authGateway ?? getFirebaseAuthGateway(), [authGateway]);
  const activeTransport = useMemo(
    () => transport ?? createFirestoreSyncTransport(db),
    [transport]
  );
  const activeSubscriber = useMemo(
    () => subscribeCollections ?? createFirestoreCollectionSubscriber(db),
    [subscribeCollections]
  );

  const [uid, setUid] = useState<string | null>(null);
  const [localHabits, setLocalHabits] = useStoredHabits();
  const localHabitsRef = useRef<Habit[]>([]);
  useEffect(() => {
    localHabitsRef.current = localHabits;
  }, [localHabits]);

  const engine = useMemo(
    () =>
      uid
        ? createSyncEngine({
            uid,
            storage,
            transport: activeTransport,
            initialOnline: true,
          })
        : null,
    [uid, storage, activeTransport]
  );

  const [scopedState, setScopedState] = useState<ScopedSyncState | null>(null);
  const activeState = useMemo(() => {
    if (!uid || !engine) {
      return null;
    }
    if (scopedState && scopedState.uid === uid) {
      return scopedState;
    }
    return createInitialScopedState(uid, engine);
  }, [uid, engine, scopedState]);

  const updateUidState = useCallback(
    (targetUid: string, targetEngine: SyncEngine, updater: (prev: ScopedSyncState) => ScopedSyncState) => {
      setScopedState((prev) => {
        const base = prev && prev.uid === targetUid ? prev : createInitialScopedState(targetUid, targetEngine);
        return updater(base);
      });
    },
    []
  );

  useEffect(() => {
    return activeGateway.subscribe((user) => {
      setUid(user?.uid ?? null);
    });
  }, [activeGateway]);

  const enqueueInputs = useCallback(
    (targetEngine: SyncEngine, targetUid: string, inputs: SyncEnqueueInput[]) => {
      if (inputs.length === 0) {
        return;
      }
      const tagged = inputs.map((input, index) => toInFlightOp(targetUid, input, index));
      updateUidState(targetUid, targetEngine, (prev) => ({
        ...prev,
        inFlight: [...prev.inFlight, ...tagged],
      }));

      void (async () => {
        for (const input of inputs) {
          await targetEngine.enqueueAndSync(input);
        }
        const taggedIds = new Set(tagged.map((op) => op.opId));
        updateUidState(targetUid, targetEngine, (prev) => ({
          ...prev,
          inFlight: prev.inFlight.filter((op) => !taggedIds.has(op.opId)),
          queue: targetEngine.getQueue(),
        }));
      })();
    },
    [updateUidState]
  );

  useEffect(() => {
    if (!uid || !engine) {
      return undefined;
    }
    let cancelled = false;

    const unsubEngine = engine.subscribe((nextSnap) => {
      if (!cancelled) {
        updateUidState(uid, engine, (prev) => ({
          ...prev,
          snapshot: nextSnap,
          queue: engine.getQueue(),
        }));
      }
    });

    const markLoadedIfPending = () => {
      if (!cancelled) {
        updateUidState(uid, engine, (prev) => (prev.loaded ? prev : { ...prev, loaded: true }));
      }
    };

    const retryIfOnline = () => {
      const current = engine.getSnapshot();
      if (current.pendingCount > 0 && current.state !== 'syncing') {
        void engine.setOnline(true);
      }
    };

    const unsubCollections = activeSubscriber(uid, {
      onTasks: (nextTasks) => {
        if (!cancelled) {
          updateUidState(uid, engine, (prev) => ({ ...prev, remoteTasks: nextTasks, loaded: true }));
          retryIfOnline();
        }
      },
      onHabits: (nextHabits) => {
        if (!cancelled) {
          updateUidState(uid, engine, (prev) => ({ ...prev, remoteHabits: nextHabits, loaded: true }));
        }
      },
      onSessions: (nextSessions) => {
        if (!cancelled) {
          updateUidState(uid, engine, (prev) => ({
            ...prev,
            remoteSessions: nextSessions,
            loaded: true,
          }));
        }
      },
      onError: markLoadedIfPending,
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        retryIfOnline();
      }
    });

    void migrateAnonymousRecords(
      engine,
      localHabitsRef.current,
      () => setLocalHabits([]),
      (inputs) => enqueueInputs(engine, uid, inputs)
    ).finally(markLoadedIfPending);

    return () => {
      cancelled = true;
      unsubEngine();
      unsubCollections();
      appStateSub.remove();
    };
  }, [uid, engine, activeSubscriber, enqueueInputs, updateUidState, setLocalHabits]);

  const combinedQueue = useMemo(
    () => (activeState ? [...activeState.queue, ...activeState.inFlight] : []),
    [activeState]
  );

  const tasks = useMemo(() => {
    if (!uid || !activeState?.loaded) {
      return null;
    }
    return mergeSyncedCollection(
      activeState.remoteTasks ?? [],
      combinedQueue,
      'tasks',
      uid,
      fromFirestoreTask
    );
  }, [uid, activeState, combinedQueue]);

  const habits = useMemo(() => {
    if (!uid || !activeState?.loaded) {
      return null;
    }
    return mergeSyncedCollection(
      activeState.remoteHabits ?? [],
      combinedQueue,
      'habits',
      uid,
      fromFirestoreHabit
    );
  }, [uid, activeState, combinedQueue]);

  const sessions = useMemo(() => {
    if (!uid || !activeState?.loaded) {
      return null;
    }
    return mergeSyncedCollection(
      activeState.remoteSessions ?? [],
      combinedQueue,
      'sessions',
      uid,
      fromFirestoreSession
    );
  }, [uid, activeState, combinedQueue]);

  const commitTasks = useCallback(
    (previous: readonly Task[], next: readonly Task[]) => {
      if (!uid || !engine) {
        return;
      }
      updateUidState(uid, engine, (prev) => ({ ...prev, remoteTasks: [...next], loaded: true }));
      enqueueInputs(engine, uid, buildCollectionInputs('tasks', previous, next, toFirestoreTaskPayload));
    },
    [uid, engine, enqueueInputs, updateUidState]
  );

  const commitHabits = useCallback(
    (previous: readonly Habit[], next: readonly Habit[]) => {
      if (!uid || !engine) {
        return;
      }
      updateUidState(uid, engine, (prev) => ({ ...prev, remoteHabits: [...next], loaded: true }));
      enqueueInputs(engine, uid, buildCollectionInputs('habits', previous, next, toFirestoreHabitPayload));
    },
    [uid, engine, enqueueInputs, updateUidState]
  );

  const pushSession = useCallback(
    (session: FocusSession) => {
      if (!uid || !engine) {
        return;
      }
      updateUidState(uid, engine, (prev) => ({
        ...prev,
        remoteSessions: addSession(prev.remoteSessions ?? [], session),
        loaded: true,
      }));
      enqueueInputs(engine, uid, [
        {
          collection: 'sessions',
          docId: session.id,
          type: 'upsert',
          payload: toFirestoreSessionPayload(session),
        },
      ]);
    },
    [uid, engine, enqueueInputs, updateUidState]
  );

  const retrySync = useCallback(async () => {
    if (!engine || !uid) {
      return;
    }
    await engine.setOnline(true);
    updateUidState(uid, engine, (prev) => ({ ...prev, queue: engine.getQueue() }));
  }, [engine, uid, updateUidState]);

  const clearLocalSync = useCallback(async () => {
    setScopedState(null);
    if (engine) {
      await engine.clear();
    }
  }, [engine]);

  const value = useMemo<SyncContextValue>(
    () => ({
      uid,
      snapshot: activeState?.snapshot ?? null,
      tasks,
      tasksLoaded: Boolean(uid && activeState?.loaded),
      habits,
      sessions,
      localHabits,
      setLocalHabits,
      commitTasks,
      commitHabits,
      pushSession,
      retrySync,
      clearLocalSync,
    }),
    [
      uid,
      activeState,
      tasks,
      habits,
      sessions,
      localHabits,
      setLocalHabits,
      commitTasks,
      commitHabits,
      pushSession,
      retrySync,
      clearLocalSync,
    ]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

/** SyncProvider varsa eşitleme bağlamını, testlerde veya bağımsız ekranda null döner. */
export function useOptionalSync(): SyncContextValue | null {
  return useContext(SyncContext);
}
