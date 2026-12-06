/// <reference types="node" />
import * as fs from 'node:fs';
import * as path from 'node:path';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore';

import { createFirebaseAuthGateway } from './authService';

const PROJECT_ID = 'focusflow-7fe5f';
const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
const FIRESTORE_HOST = '127.0.0.1';
const FIRESTORE_PORT = 8080;

describe('T12 - Hesap ve veri silme sonrası kayıt kalmaması (Firebase Emulator, NFR-07)', () => {
  let testEnv: RulesTestEnvironment;
  let testApp: FirebaseApp;
  let testAuth: Auth;
  let testDb: Firestore;

  beforeAll(async () => {
    setLogLevel('error');
    const rules = fs.readFileSync(path.resolve(__dirname, '../../../firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        host: FIRESTORE_HOST,
        port: FIRESTORE_PORT,
        rules,
      },
    });

    testApp = initializeApp(
      {
        apiKey: 'demo-focusflow-api-key',
        authDomain: `${PROJECT_ID}.firebaseapp.com`,
        projectId: PROJECT_ID,
      },
      't12-account-deletion-test'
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
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  it('hesap silinince Auth kaydı ve tüm Firestore alt koleksiyonları sıfırlanır, log sızıntısı olmaz', async () => {
    const email = `t12-${Date.now()}@focusflow.app`;
    const password = 'GizliParola123!';
    const gateway = createFirebaseAuthGateway(testAuth, testDb);

    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    try {
      const user = await gateway.register(email, password);
      const uid = user.uid;

      // Kullanıcının kök profili ve tüm alt koleksiyonları oluşturulur
      await setDoc(doc(testDb, 'users', uid), { createdAt: 1 });
      await setDoc(doc(testDb, 'users', uid, 'tasks', 'task-1'), {
        title: 'Özel görev',
        done: false,
      });
      await setDoc(doc(testDb, 'users', uid, 'sessions', 'session-1'), {
        taskId: 'task-1',
        durationMs: 1500000,
      });
      await setDoc(doc(testDb, 'users', uid, 'habits', 'habit-1'), {
        title: 'Su iç',
      });
      await setDoc(doc(testDb, 'users', uid, 'habits', 'habit-1', 'checks', '2026-12-04'), {
        done: true,
      });

      // Başka bir kullanıcının verisi etkilenmemelidir
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await setDoc(doc(ctx.firestore(), 'users/other-user/tasks/keep-1'), {
          title: 'Korunan görev',
          done: false,
        });
      });

      // FR-08: Hesap ve tüm veriler silinir
      await gateway.deleteAccount(password);
      expect(testAuth.currentUser).toBeNull();

      // Silinen hesapla tekrar giriş yapılamaz
      await expect(gateway.signIn(email, password)).rejects.toMatchObject({
        code: expect.stringMatching(/^auth\//),
      });

      // Yönetici görünümünde dahi kullanıcıya ait hiçbir belge kalmamalıdır (T12)
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const adminDb = ctx.firestore();
        expect((await getDoc(doc(adminDb, 'users', uid))).exists()).toBe(false);
        expect((await getDocs(collection(adminDb, 'users', uid, 'tasks'))).size).toBe(0);
        expect((await getDocs(collection(adminDb, 'users', uid, 'sessions'))).size).toBe(0);
        expect((await getDocs(collection(adminDb, 'users', uid, 'habits'))).size).toBe(0);
        expect(
          (await getDocs(collection(adminDb, 'users', uid, 'habits', 'habit-1', 'checks'))).size
        ).toBe(0);

        // Diğer kullanıcının verisi korunur
        expect((await getDoc(doc(adminDb, 'users/other-user/tasks/keep-1'))).exists()).toBe(true);
      });

      // NFR-07: Loglarda parola, e-posta veya kişisel içerik bulunmaz
      const allLogs = [...logSpy.mock.calls, ...warnSpy.mock.calls, ...errorSpy.mock.calls]
        .flat()
        .map(String)
        .join('\n');
      expect(allLogs).not.toContain(password);
      expect(allLogs).not.toContain(email);
      expect(allLogs).not.toContain('Özel görev');
    } finally {
      logSpy.mockRestore();
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });
});
