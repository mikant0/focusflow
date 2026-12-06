import { applyPendingWrites, type SyncOperation } from './syncLogic';
import {
  createMemorySyncStorage,
  createSyncEngine,
  type SyncTransport,
} from './syncService';

describe('T09 · FR-06 / NFR-03 çevrimdışı eşitleme ve 20 kesinti senaryosu', () => {
  it('çevrimdışı kayıt hemen görünür ve bağlantı gelince eşitlenir', async () => {
    const storage = createMemorySyncStorage();
    const remoteStore = new Map<string, Record<string, unknown>>();
    const transport: SyncTransport = {
      applyOperation: async (op: SyncOperation) => {
        if (op.type === 'delete') {
          remoteStore.delete(op.path);
        } else {
          remoteStore.set(op.path, { ...op.payload, lastOpId: op.opId });
        }
      },
    };

    const engine = createSyncEngine({
      uid: 'user-1',
      storage,
      transport,
      initialOnline: false,
    });

    const { snapshot: offlineSnap } = await engine.enqueueAndSync({
      collection: 'tasks',
      docId: 'task-offline-1',
      type: 'upsert',
      payload: { title: 'Çevrimdışı görev', done: false },
    });

    expect(offlineSnap.state).toBe('offline');
    expect(offlineSnap.pendingCount).toBe(1);
    expect(remoteStore.size).toBe(0);

    // Çevrimdışı yapılan kayıt yerel görünümde hemen görünür
    const localItems = applyPendingWrites<{ id: string; title: string }>(
      [],
      engine.getQueue(),
      'tasks',
      'user-1'
    );
    expect(localItems).toEqual([{ id: 'task-offline-1', title: 'Çevrimdışı görev', done: false }]);

    // Bağlantı gelince otomatik eşitlenir
    const onlineSnap = await engine.setOnline(true);
    expect(onlineSnap.state).toBe('synced');
    expect(onlineSnap.pendingCount).toBe(0);
    expect(remoteStore.get('users/user-1/tasks/task-offline-1')).toMatchObject({
      title: 'Çevrimdışı görev',
      done: false,
    });
  });

  it('T09: 20 kesinti ve yeniden deneme senaryosunda kayıp ve çift kayıt = 0', async () => {
    const storage = createMemorySyncStorage();
    const remoteStore = new Map<string, Record<string, unknown>>();
    const appliedOpIds: string[] = [];
    let remainingFailures = 20;

    const flakyTransport: SyncTransport = {
      applyOperation: async (op: SyncOperation) => {
        if (remainingFailures > 0) {
          remainingFailures -= 1;
          throw { code: 'unavailable' };
        }
        appliedOpIds.push(op.opId);
        if (op.type === 'delete') {
          remoteStore.delete(op.path);
          return;
        }
        // Belirleyici yol + merge ile idempotent yazma (çift kayıt oluşmaz)
        remoteStore.set(op.path, { ...op.payload, lastOpId: op.opId });
      },
    };

    const engine = createSyncEngine({
      uid: 'user-t09',
      storage,
      transport: flakyTransport,
      initialOnline: false,
    });

    // 10 benzersiz görev kaydı çevrimdışı eklenir
    const totalRecords = 10;
    for (let i = 1; i <= totalRecords; i += 1) {
      await engine.enqueueAndSync({
        collection: 'tasks',
        docId: `task-${i}`,
        type: 'upsert',
        payload: { title: `Görev ${i}`, done: false },
      });
    }

    // 1. kesinti: bağlantı gelince otomatik deneme başarısız olur
    const firstTry = await engine.setOnline(true);
    expect(firstTry.state).toBe('error');
    expect(firstTry.pendingCount).toBe(totalRecords);

    // 2..20. ardışık ağ kesintisi / yeniden deneme simülasyonu (toplam 20 kesinti)
    for (let retry = 2; retry <= 20; retry += 1) {
      const snap = await engine.flush();
      expect(snap.state).toBe('error');
      expect(snap.pendingCount).toBe(totalRecords);
    }

    // 21. denemede ağ kararlı hale gelir ve tüm bekleyenler tek seferde eşitlenir
    const finalSnap = await engine.flush();
    expect(finalSnap.state).toBe('synced');
    expect(finalSnap.pendingCount).toBe(0);

    // Kayıp = 0 ve çift kayıt = 0 doğrulaması
    expect(remoteStore.size).toBe(totalRecords);
    expect(new Set(appliedOpIds).size).toBe(totalRecords);
    for (let i = 1; i <= totalRecords; i += 1) {
      expect(remoteStore.get(`users/user-t09/tasks/task-${i}`)).toMatchObject({
        title: `Görev ${i}`,
      });
    }
  });

  it('uygulama yeniden başlatıldığında yerel depodaki kuyruğu yükleyip eşitler', async () => {
    const sharedStorage = createMemorySyncStorage();
    const remoteStore = new Map<string, Record<string, unknown>>();
    const transport: SyncTransport = {
      applyOperation: async (op) => {
        remoteStore.set(op.path, { ...op.payload, lastOpId: op.opId });
      },
    };

    // İlk oturum: çevrimdışıyken kayıt eklenir
    const firstSession = createSyncEngine({
      uid: 'user-restart',
      storage: sharedStorage,
      transport,
      initialOnline: false,
    });
    await firstSession.enqueueAndSync({
      collection: 'sessions',
      docId: 'session-1',
      type: 'upsert',
      payload: { taskId: 'task-1', durationMs: 1500000 },
    });

    // Yeni oturum: aynı depolamadan kuyruk geri yüklenir ve eşitlenir
    const secondSession = createSyncEngine({
      uid: 'user-restart',
      storage: sharedStorage,
      transport,
      initialOnline: true,
    });
    const snap = await secondSession.flush();
    expect(snap.state).toBe('synced');
    expect(remoteStore.size).toBe(1);
    expect(remoteStore.get('users/user-restart/sessions/session-1')).toMatchObject({
      taskId: 'task-1',
      durationMs: 1500000,
    });
  });

  it('clear çağrısı yerel kuyruğu temizler', async () => {
    const storage = createMemorySyncStorage();
    const engine = createSyncEngine({
      uid: 'user-clear',
      storage,
      transport: { applyOperation: async () => undefined },
      initialOnline: false,
    });
    await engine.enqueueAndSync({
      collection: 'tasks',
      docId: 't1',
      type: 'upsert',
      payload: { title: 'Temizlenecek' },
    });
    expect(engine.getQueue()).toHaveLength(1);

    await engine.clear();
    expect(engine.getQueue()).toHaveLength(0);
    expect(engine.getSnapshot().pendingCount).toBe(0);
    expect(engine.getSnapshot().state).toBe('offline');
  });
});
