/// <reference types="node" />
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  getDocs,
  getFirestore,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore';

import { createFirebaseAuthGateway } from './authService';
import {
  createFirestoreSyncTransport,
  createMemorySyncStorage,
  createSyncEngine,
  type SyncTransport,
} from './syncService';

const PROJECT_ID = 'focusflow-7fe5f';
const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
const FIRESTORE_HOST = '127.0.0.1';
const FIRESTORE_PORT = 8080;

describe('T09 - Çevrimdışı eşitleme: 20 kesinti senaryosu (Firebase Emulator)', () => {
  let testApp: FirebaseApp;
  let testAuth: Auth;
  let testDb: Firestore;

  beforeAll(() => {
    setLogLevel('error');
    testApp = initializeApp(
      {
        apiKey: 'demo-focusflow-api-key',
        authDomain: `${PROJECT_ID}.firebaseapp.com`,
        projectId: PROJECT_ID,
      },
      't09-sync-emulator-test'
    );
    testAuth = getAuth(testApp);
    testDb = getFirestore(testApp);
    connectAuthEmulator(testAuth, AUTH_EMULATOR_URL, { disableWarnings: true });
    connectFirestoreEmulator(testDb, FIRESTORE_HOST, FIRESTORE_PORT);
  });

  afterAll(async () => {
    if (testAuth.currentUser) {
      await testAuth.signOut();
    }
    await deleteApp(testApp);
  });

  it('20 kesinti sonrası Firestore üzerinde kayıp ve çift kayıt olmadan eşitlenir', async () => {
    const authGateway = createFirebaseAuthGateway(testAuth);
    const user = await authGateway.register(`t09-${Date.now()}@focusflow.app`, 'GucluPassword123');

    const realTransport = createFirestoreSyncTransport(testDb);
    let injectedFailures = 20;
    const faultInjectedTransport: SyncTransport = {
      applyOperation: async (op) => {
        if (injectedFailures > 0) {
          injectedFailures -= 1;
          throw { code: 'unavailable' };
        }
        await realTransport.applyOperation(op);
      },
    };

    const engine = createSyncEngine({
      uid: user.uid,
      storage: createMemorySyncStorage(),
      transport: faultInjectedTransport,
      initialOnline: false,
    });

    const recordCount = 5;
    for (let i = 1; i <= recordCount; i += 1) {
      await engine.enqueueAndSync({
        collection: 'tasks',
        docId: `t09-task-${i}`,
        type: 'upsert',
        payload: { title: `T09 Görev ${i}`, done: false },
      });
    }

    const firstTry = await engine.setOnline(true);
    expect(firstTry.state).toBe('error');
    expect(firstTry.pendingCount).toBe(recordCount);

    for (let attempt = 2; attempt <= 20; attempt += 1) {
      const snap = await engine.flush();
      expect(snap.state).toBe('error');
      expect(snap.pendingCount).toBe(recordCount);
    }

    const syncedSnap = await engine.flush();
    expect(syncedSnap.state).toBe('synced');
    expect(syncedSnap.pendingCount).toBe(0);

    const tasksSnap = await getDocs(collection(testDb, 'users', user.uid, 'tasks'));
    expect(tasksSnap.size).toBe(recordCount);
    const titles = tasksSnap.docs.map((d) => d.data().title).sort();
    expect(titles).toEqual([
      'T09 Görev 1',
      'T09 Görev 2',
      'T09 Görev 3',
      'T09 Görev 4',
      'T09 Görev 5',
    ]);
  });
});
