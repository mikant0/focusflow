/// <reference types="node" />
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
  setDoc,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore';

import { mapAuthError } from './authLogic';
import { createFirebaseAuthGateway, type AuthGateway } from './authService';

const PROJECT_ID = 'focusflow-7fe5f';
const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
const FIRESTORE_HOST = '127.0.0.1';
const FIRESTORE_PORT = 8080;

describe('T05 - Giriş / çıkış ve çıkış sonrası özel veriye erişim (Firebase Emulator)', () => {
  let testApp: FirebaseApp;
  let testAuth: Auth;
  let testDb: Firestore;
  let gateway: AuthGateway;

  beforeAll(() => {
    setLogLevel('error');
    testApp = initializeApp(
      {
        apiKey: 'demo-focusflow-api-key',
        authDomain: `${PROJECT_ID}.firebaseapp.com`,
        projectId: PROJECT_ID,
      },
      't05-auth-emulator-test'
    );
    testAuth = getAuth(testApp);
    testDb = getFirestore(testApp);
    connectAuthEmulator(testAuth, AUTH_EMULATOR_URL, { disableWarnings: true });
    connectFirestoreEmulator(testDb, FIRESTORE_HOST, FIRESTORE_PORT);
    gateway = createFirebaseAuthGateway(testAuth);
  });

  afterAll(async () => {
    if (testAuth.currentUser) {
      await gateway.signOut();
    }
    await deleteApp(testApp);
  });

  it('kayıt, giriş, şifre sıfırlama çalışır ve çıkıştan sonra özel veriye erişilemez', async () => {
    const email = `t05-${Date.now()}@focusflow.app`;
    const password = 'GucluPassword123';

    const registered = await gateway.register(email, password);
    expect(registered.uid).toBeTruthy();
    expect(registered.email).toBe(email);

    const privateTaskRef = doc(testDb, 'users', registered.uid, 'tasks', 't05-task');
    await setDoc(privateTaskRef, { title: 'Kullanıcıya özel görev', done: false });
    const ownSnapshot = await getDoc(privateTaskRef);
    expect(ownSnapshot.exists()).toBe(true);

    // Çıkış yapıldığında oturum kapanmalı ve özel veriye erişim reddedilmelidir (T05)
    await gateway.signOut();
    expect(testAuth.currentUser).toBeNull();

    await expect(getDoc(privateTaskRef)).rejects.toMatchObject({
      code: 'permission-denied',
    });
    await expect(
      setDoc(privateTaskRef, { title: 'Yetkisiz güncelleme', done: true })
    ).rejects.toMatchObject({
      code: 'permission-denied',
    });

    // Hatalı parola ile giriş reddedilir ve anlaşılır uyarıya çevrilir
    await expect(gateway.signIn(email, 'YanlisParola1')).rejects.toMatchObject({
      code: expect.stringMatching(/^auth\//),
    });

    try {
      await gateway.signIn(email, 'YanlisParola1');
    } catch (err) {
      expect(mapAuthError(err)).toBe('E-posta veya parola hatalı.');
    }

    // Doğru parola ile tekrar giriş yapılınca özel veriye yeniden erişilir
    const signedIn = await gateway.signIn(email, password);
    expect(signedIn.uid).toBe(registered.uid);
    const afterSignInSnapshot = await getDoc(privateTaskRef);
    expect(afterSignInSnapshot.exists()).toBe(true);

    // Şifre sıfırlama e-postası Auth Emulator üzerinden hatasız tetiklenir
    await expect(gateway.sendPasswordReset(email)).resolves.toBeUndefined();
  });
});
