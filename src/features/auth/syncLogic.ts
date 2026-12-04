export type SyncTargetCollection = 'tasks' | 'sessions' | 'habits';

export type SyncOperationType = 'upsert' | 'delete';

export type SyncOperation = {
  opId: string;
  uid: string;
  collection: SyncTargetCollection;
  docId: string;
  path: string;
  type: SyncOperationType;
  payload?: Record<string, unknown>;
  createdAt: number;
  attempts: number;
};

export type NewSyncOperationInput = {
  uid: string;
  collection: SyncTargetCollection;
  docId: string;
  type: SyncOperationType;
  payload?: Record<string, unknown>;
  opId?: string;
  createdAt?: number;
};

export type SyncState = 'synced' | 'pending' | 'syncing' | 'offline' | 'error';

export type SyncSnapshot = {
  state: SyncState;
  pendingCount: number;
  lastSyncedAt: number | null;
  lastError: string | null;
};

const VALID_COLLECTIONS: readonly SyncTargetCollection[] = ['tasks', 'sessions', 'habits'];

/** Kullanıcıya ait Firestore belge yolunu oluşturur ve boş segmentleri reddeder. */
export function buildUserDocPath(
  uid: string,
  collection: SyncTargetCollection,
  docId: string
): string {
  const cleanUid = uid.trim();
  const cleanDocId = docId.trim();
  if (!cleanUid || !cleanDocId) {
    throw new Error('Kullanıcı ve belge kimliği boş olamaz.');
  }
  return `users/${cleanUid}/${collection}/${cleanDocId}`;
}

/** Tekilleştirme için benzersiz işlem kimliği üretir (P2 riski). */
export function createOperationId(now: number = Date.now(), random: () => number = Math.random): string {
  const randomPart = Math.floor(random() * 36 ** 8)
    .toString(36)
    .padStart(8, '0');
  return `op-${now.toString(36)}-${randomPart}`;
}

/** Yeni bir eşitleme kuyruğu işlemi nesnesi oluşturur. */
export function createSyncOperation(input: NewSyncOperationInput): SyncOperation {
  const createdAt = input.createdAt ?? Date.now();
  return {
    opId: input.opId ?? createOperationId(createdAt),
    uid: input.uid.trim(),
    collection: input.collection,
    docId: input.docId.trim(),
    path: buildUserDocPath(input.uid, input.collection, input.docId),
    type: input.type,
    payload: input.payload,
    createdAt,
    attempts: 0,
  };
}

/** Aynı opId varsa kuyruğu değiştirmeden döner (çift kayıt önleme). */
export function enqueueOperation(
  queue: readonly SyncOperation[],
  operation: SyncOperation
): SyncOperation[] {
  if (queue.some((item) => item.opId === operation.opId)) {
    return [...queue];
  }
  return [...queue, operation];
}

/** Başarıyla eşitlenen işlemi kuyruktan çıkarır. */
export function markOperationSuccess(
  queue: readonly SyncOperation[],
  opId: string
): SyncOperation[] {
  return queue.filter((item) => item.opId !== opId);
}

/** Başarısız olan işlemin deneme sayısını artırır ve kuyrukta korur. */
export function markOperationFailed(
  queue: readonly SyncOperation[],
  opId: string
): SyncOperation[] {
  return queue.map((item) =>
    item.opId === opId ? { ...item, attempts: item.attempts + 1 } : item
  );
}

function hasStringFields(record: Record<string, unknown>, keys: readonly string[]): boolean {
  return keys.every((key) => typeof record[key] === 'string');
}

function isValidOperation(value: unknown): value is SyncOperation {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (!hasStringFields(record, ['opId', 'uid', 'docId', 'path'])) {
    return false;
  }
  if (!VALID_COLLECTIONS.includes(record.collection as SyncTargetCollection)) {
    return false;
  }
  const validType = record.type === 'upsert' || record.type === 'delete';
  return validType && typeof record.createdAt === 'number' && typeof record.attempts === 'number';
}

/** Yerel depodan okunan eşitleme kuyruğunu güvenli biçimde ayrıştırır ve opId'ye göre tekilleştirir. */
export function parseSyncQueue(raw: string | null): SyncOperation[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const result: SyncOperation[] = [];
    for (const item of parsed) {
      if (isValidOperation(item) && !seen.has(item.opId)) {
        seen.add(item.opId);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

/** Kuyruk ve ağ durumuna göre kullanıcıya gösterilecek eşitleme özetini hesaplar. */
export function deriveSyncSnapshot(params: {
  pendingCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: number | null;
  lastError: string | null;
}): SyncSnapshot {
  let state: SyncState = 'synced';
  if (params.isSyncing) {
    state = 'syncing';
  } else if (!params.isOnline) {
    state = 'offline';
  } else if (params.lastError && params.pendingCount > 0) {
    state = 'error';
  } else if (params.pendingCount > 0) {
    state = 'pending';
  }
  return {
    state,
    pendingCount: params.pendingCount,
    lastSyncedAt: params.lastSyncedAt,
    lastError: params.lastError,
  };
}

/** Eşitleme özetini kullanıcı dostu Türkçe durum metnine çevirir. */
export function formatSyncStatusLabel(snapshot: SyncSnapshot): string {
  switch (snapshot.state) {
    case 'syncing':
      return 'Eşitleniyor...';
    case 'offline':
      return snapshot.pendingCount > 0
        ? `Çevrimdışı · ${snapshot.pendingCount} değişiklik bekliyor`
        : 'Çevrimdışı';
    case 'error':
      return `Eşitleme hatası · ${snapshot.pendingCount} bekliyor`;
    case 'pending':
      return `${snapshot.pendingCount} değişiklik eşitlenmeyi bekliyor`;
    case 'synced':
      return 'Eşitlendi';
  }
}

/**
 * Çevrimdışı yapılan kayıtların arayüzde hemen görünmesi için uzak liste üzerine
 * bekleyen yerel işlemleri uygular (iyimser projeksiyon).
 */
export function applyPendingWrites<T extends { id: string }>(
  remoteItems: readonly T[],
  queue: readonly SyncOperation[],
  collection: SyncTargetCollection,
  uid: string
): T[] {
  const byId = new Map<string, T>();
  for (const item of remoteItems) {
    byId.set(item.id, item);
  }
  for (const op of queue) {
    if (op.uid !== uid || op.collection !== collection) {
      continue;
    }
    if (op.type === 'delete') {
      byId.delete(op.docId);
    } else if (op.payload) {
      const existing = byId.get(op.docId);
      byId.set(op.docId, { ...existing, ...op.payload, id: op.docId } as T);
    }
  }
  return Array.from(byId.values());
}

/** Eşitleme hatasını kişisel veri veya token sızdırmadan kısa mesaja çevirir (NFR-07). */
export function mapSyncError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (code === 'permission-denied' || code === 'unauthenticated') {
      return 'Eşitleme yetkisi doğrulanamadı. Lütfen tekrar giriş yapın.';
    }
    if (code === 'unavailable' || code === 'deadline-exceeded') {
      return 'Bağlantı kesildi. Değişiklikler bağlantı gelince eşitlenecek.';
    }
  }
  return 'Eşitleme tamamlanamadı. Yeniden denenecek.';
}
