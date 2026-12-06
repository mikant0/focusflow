import AsyncStorage from '@react-native-async-storage/async-storage';
import { type FirebaseApp, getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

export type ReactNativeAuthModule = Pick<typeof firebaseAuth, 'getAuth' | 'initializeAuth'> & {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
};

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'demo-focusflow-api-key',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'focusflow-7fe5f.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'focusflow-7fe5f',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

const isNewApp = getApps().length === 0;
export const app = isNewApp ? initializeApp(firebaseConfig) : getApp();

/** Çalışma ortamının React Native olup olmadığını belirler. */
export function isReactNativeRuntime(): boolean {
  return typeof navigator !== 'undefined' && navigator.product === 'ReactNative';
}

/** React Native ortamında AsyncStorage kalıcılığıyla Auth başlatır, diğer ortamlarda getAuth döner. */
export function initFirebaseAuth(
  targetApp: FirebaseApp = app,
  newApp: boolean = isNewApp,
  authModule: ReactNativeAuthModule = firebaseAuth as ReactNativeAuthModule,
  reactNativeRuntime: boolean = isReactNativeRuntime()
): firebaseAuth.Auth {
  if (
    newApp &&
    reactNativeRuntime &&
    typeof authModule.getReactNativePersistence === 'function'
  ) {
    try {
      return authModule.initializeAuth(targetApp, {
        persistence: authModule.getReactNativePersistence(AsyncStorage),
      });
    } catch {
      return authModule.getAuth(targetApp);
    }
  }
  return authModule.getAuth(targetApp);
}

export const auth = initFirebaseAuth();
export const db = getFirestore(app);

const useEmulator = process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === 'true';

if (isNewApp && useEmulator) {
  firebaseAuth.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
