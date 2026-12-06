import {
  applyPendingWrites,
  buildUserDocPath,
  createOperationId,
  createSyncOperation,
  deriveSyncSnapshot,
  enqueueOperation,
  formatSyncStatusLabel,
  mapSyncError,
  markOperationFailed,
  markOperationSuccess,
  parseSyncQueue,
  type SyncOperation,
} from './syncLogic';

describe('syncLogic (FR-06)', () => {
  it('geçerli kullanıcı belge yolu üretir ve boş değerleri reddeder', () => {
    expect(buildUserDocPath('u1', 'tasks', 't1')).toBe('users/u1/tasks/t1');
    expect(() => buildUserDocPath('', 'tasks', 't1')).toThrow('boş olamaz');
    expect(() => buildUserDocPath('u1', 'sessions', '   ')).toThrow('boş olamaz');
  });

  it('benzersiz işlem kimliği üretir ve aynı opId kuyruğa ikinci kez eklenmez', () => {
    const id1 = createOperationId(1000, () => 0.123456);
    const id2 = createOperationId(1001, () => 0.654321);
    expect(id1).not.toBe(id2);

    const op = createSyncOperation({
      uid: 'u1',
      collection: 'tasks',
      docId: 't1',
      type: 'upsert',
      payload: { title: 'Test' },
      opId: id1,
      createdAt: 1000,
    });

    const once = enqueueOperation([], op);
    const twice = enqueueOperation(once, op);
    expect(once).toHaveLength(1);
    expect(twice).toHaveLength(1);
  });

  it('başarılı işlemi kuyruktan çıkarır ve hatalı işlemin deneme sayısını artırır', () => {
    const op = createSyncOperation({
      uid: 'u1',
      collection: 'tasks',
      docId: 't1',
      type: 'upsert',
      opId: 'op-1',
      createdAt: 1000,
    });
    const failed = markOperationFailed([op], 'op-1');
    expect(failed[0].attempts).toBe(1);

    const cleared = markOperationSuccess(failed, 'op-1');
    expect(cleared).toHaveLength(0);
  });

  it('kayıtlı kuyruğu ayrıştırır, bozuk kayıtları eler ve opId tekilleştirir', () => {
    const op = createSyncOperation({
      uid: 'u1',
      collection: 'sessions',
      docId: 's1',
      type: 'upsert',
      opId: 'op-dup',
      createdAt: 500,
    });
    const raw = JSON.stringify([op, op, { invalid: true }, null]);
    const parsed = parseSyncQueue(raw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].opId).toBe('op-dup');

    expect(parseSyncQueue(null)).toEqual([]);
    expect(parseSyncQueue('not-json')).toEqual([]);
    expect(parseSyncQueue('{"not":"array"}')).toEqual([]);
  });

  it('çevrimdışı yazmaları ve silmeleri uzak liste üzerine anında uygular', () => {
    type Item = { id: string; title: string };
    const remote: Item[] = [
      { id: 't1', title: 'Mevcut' },
      { id: 't2', title: 'Silinecek' },
    ];
    const queue: SyncOperation[] = [
      createSyncOperation({
        uid: 'u1',
        collection: 'tasks',
        docId: 't3',
        type: 'upsert',
        payload: { title: 'Çevrimdışı Yeni' },
        opId: 'op-a',
      }),
      createSyncOperation({
        uid: 'u1',
        collection: 'tasks',
        docId: 't2',
        type: 'delete',
        opId: 'op-b',
      }),
      createSyncOperation({
        uid: 'u2',
        collection: 'tasks',
        docId: 't4',
        type: 'upsert',
        payload: { title: 'Başka Kullanıcı' },
        opId: 'op-c',
      }),
    ];

    const projected = applyPendingWrites(remote, queue, 'tasks', 'u1');
    expect(projected).toEqual([
      { id: 't1', title: 'Mevcut' },
      { id: 't3', title: 'Çevrimdışı Yeni' },
    ]);
  });

  it('tüm eşitleme durumları için doğru özet ve Türkçe etiket üretir', () => {
    const syncing = deriveSyncSnapshot({
      pendingCount: 2,
      isOnline: true,
      isSyncing: true,
      lastSyncedAt: null,
      lastError: null,
    });
    expect(syncing.state).toBe('syncing');
    expect(formatSyncStatusLabel(syncing)).toBe('Eşitleniyor...');

    const offlinePending = deriveSyncSnapshot({
      pendingCount: 3,
      isOnline: false,
      isSyncing: false,
      lastSyncedAt: null,
      lastError: null,
    });
    expect(formatSyncStatusLabel(offlinePending)).toBe('Çevrimdışı · 3 değişiklik bekliyor');

    const offlineClean = deriveSyncSnapshot({
      pendingCount: 0,
      isOnline: false,
      isSyncing: false,
      lastSyncedAt: null,
      lastError: null,
    });
    expect(formatSyncStatusLabel(offlineClean)).toBe('Çevrimdışı');

    const errorState = deriveSyncSnapshot({
      pendingCount: 1,
      isOnline: true,
      isSyncing: false,
      lastSyncedAt: null,
      lastError: 'Ağ hatası',
    });
    expect(formatSyncStatusLabel(errorState)).toBe('Eşitleme hatası · 1 bekliyor');

    const pendingState = deriveSyncSnapshot({
      pendingCount: 2,
      isOnline: true,
      isSyncing: false,
      lastSyncedAt: null,
      lastError: null,
    });
    expect(formatSyncStatusLabel(pendingState)).toBe('2 değişiklik eşitlenmeyi bekliyor');

    const synced = deriveSyncSnapshot({
      pendingCount: 0,
      isOnline: true,
      isSyncing: false,
      lastSyncedAt: 100,
      lastError: null,
    });
    expect(formatSyncStatusLabel(synced)).toBe('Eşitlendi');
  });

  it('hata kodlarını kişisel veri sızdırmadan eşler', () => {
    expect(mapSyncError({ code: 'permission-denied' })).toContain('yetkisi');
    expect(mapSyncError({ code: 'unavailable' })).toContain('Bağlantı kesildi');
    expect(mapSyncError(new Error('raw token leak'))).toBe(
      'Eşitleme tamamlanamadı. Yeniden denenecek.'
    );
  });
});
