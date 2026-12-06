import { deleteDoc, doc, type Firestore, setDoc } from 'firebase/firestore';

import { db } from '../../shared/firebase';
import {
  createSyncOperation,
  deriveSyncSnapshot,
  enqueueOperation,
  mapSyncError,
  markOperationFailed,
  markOperationSuccess,
  type NewSyncOperationInput,
  parseSyncQueue,
  type SyncOperation,
  type SyncSnapshot,
} from './syncLogic';

export type SyncStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

export type SyncTransport = {
  applyOperation: (operation: SyncOperation) => Promise<void>;
};

export type SyncListener = (snapshot: SyncSnapshot, queue: readonly SyncOperation[]) => void;

export type SyncEngine = {
  enqueueAndSync: (
    input: Omit<NewSyncOperationInput, 'uid'>
  ) => Promise<{ operation: SyncOperation; snapshot: SyncSnapshot }>;
  flush: () => Promise<SyncSnapshot>;
  setOnline: (online: boolean) => Promise<SyncSnapshot>;
  getSnapshot: () => SyncSnapshot;
  getQueue: () => readonly SyncOperation[];
  clear: () => Promise<void>;
  subscribe: (listener: SyncListener) => () => void;
};

/** Test ve bellek içi kullanım için SyncStorage oluşturur. */
export function createMemorySyncStorage(): SyncStorage {
  const store = new Map<string, string>();
  return {
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
  };
}

/** Kullanıcıya özel yerel outbox anahtarı üretir. */
export function getSyncStorageKey(uid: string): string {
  return `focusflow/sync-queue/v1/${uid.trim()}`;
}

/** Firestore üzerinde idempotent yazma ve silme yapan taşıma katmanını oluşturur. */
export function createFirestoreSyncTransport(dbInstance: Firestore = db): SyncTransport {
  return {
    applyOperation: async (operation) => {
      const ref = doc(dbInstance, operation.path);
      if (operation.type === 'delete') {
        await deleteDoc(ref);
        return;
      }
      await setDoc(ref, { ...operation.payload, lastOpId: operation.opId }, { merge: true });
    },
  };
}

export type CreateSyncEngineOptions = {
  uid: string;
  storage?: SyncStorage;
  transport?: SyncTransport;
  initialOnline?: boolean;
  now?: () => number;
};

/**
 * Çevrimdışı kayıt ve benzersiz işlem kimliği ile tekilleştirilmiş eşitleme motoru (FR-06).
 */
export function createSyncEngine(options: CreateSyncEngineOptions): SyncEngine {
  const uid = options.uid.trim();
  const storageKey = getSyncStorageKey(uid);
  const storage = options.storage ?? createMemorySyncStorage();
  const transport = options.transport ?? createFirestoreSyncTransport();
  const now = options.now ?? (() => Date.now());

  let queue: SyncOperation[] = [];
  let loaded = false;
  let isOnline = options.initialOnline ?? true;
  let isSyncing = false;
  let lastSyncedAt: number | null = null;
  let lastError: string | null = null;
  let activeFlush: Promise<SyncSnapshot> | null = null;
  const listeners = new Set<SyncListener>();

  const getSnapshot = (): SyncSnapshot =>
    deriveSyncSnapshot({
      pendingCount: queue.length,
      isOnline,
      isSyncing,
      lastSyncedAt,
      lastError,
    });

  const notify = (): void => {
    const snapshot = getSnapshot();
    const copy = [...queue];
    for (const listener of listeners) {
      listener(snapshot, copy);
    }
  };

  const persistQueue = async (): Promise<void> => {
    await storage.setItem(storageKey, JSON.stringify(queue));
  };

  const ensureLoaded = async (): Promise<void> => {
    if (loaded) {
      return;
    }
    const stored = parseSyncQueue(await storage.getItem(storageKey));
    const merged = new Map<string, SyncOperation>();
    for (const item of [...stored, ...queue]) {
      merged.set(item.opId, item);
    }
    queue = Array.from(merged.values());
    loaded = true;
  };

  const runFlush = async (): Promise<SyncSnapshot> => {
    await ensureLoaded();
    if (!isOnline || queue.length === 0) {
      notify();
      return getSnapshot();
    }
    isSyncing = true;
    lastError = null;
    notify();

    try {
      while (isOnline && queue.length > 0) {
        const nextOp = queue[0];
        try {
          await transport.applyOperation(nextOp);
          queue = markOperationSuccess(queue, nextOp.opId);
          lastSyncedAt = now();
          lastError = null;
          await persistQueue();
          notify();
        } catch (error) {
          queue = markOperationFailed(queue, nextOp.opId);
          lastError = mapSyncError(error);
          await persistQueue();
          break;
        }
      }
    } finally {
      isSyncing = false;
      notify();
    }
    return getSnapshot();
  };

  const flush = (): Promise<SyncSnapshot> => {
    if (!activeFlush) {
      activeFlush = runFlush().finally(() => {
        activeFlush = null;
      });
    }
    return activeFlush;
  };

  const enqueueAndSync = async (
    input: Omit<NewSyncOperationInput, 'uid'>
  ): Promise<{ operation: SyncOperation; snapshot: SyncSnapshot }> => {
    await ensureLoaded();
    const operation = createSyncOperation({
      ...input,
      uid,
      createdAt: input.createdAt ?? now(),
    });
    queue = enqueueOperation(queue, operation);
    await persistQueue();
    notify();

    const snapshot = isOnline ? await flush() : getSnapshot();
    return { operation, snapshot };
  };

  const setOnline = async (online: boolean): Promise<SyncSnapshot> => {
    isOnline = online;
    notify();
    if (online) {
      return flush();
    }
    return getSnapshot();
  };

  const clear = async (): Promise<void> => {
    queue = [];
    loaded = true;
    lastError = null;
    await persistQueue();
    notify();
  };

  const subscribe = (listener: SyncListener): (() => void) => {
    listeners.add(listener);
    listener(getSnapshot(), [...queue]);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    enqueueAndSync,
    flush,
    setOnline,
    getSnapshot,
    getQueue: () => [...queue],
    clear,
    subscribe,
  };
}
