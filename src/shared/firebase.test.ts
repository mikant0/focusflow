import type { FirebaseApp } from 'firebase/app';
import type { Auth, Persistence } from 'firebase/auth';

import { initFirebaseAuth, type ReactNativeAuthModule } from './firebase';

describe('firebase başlatma', () => {
  const fakeApp = { name: '[DEFAULT]' } as FirebaseApp;

  it('React Native ortamında AsyncStorage kalıcılığı ile initializeAuth kullanır', () => {
    const fakeAuth = { name: 'auth-rn' } as unknown as Auth;
    const fakeDefaultAuth = { name: 'auth-default' } as unknown as Auth;
    const fakePersistence = { type: 'LOCAL' } as unknown as Persistence;
    const authModule: ReactNativeAuthModule = {
      initializeAuth: jest.fn(() => fakeAuth),
      getAuth: jest.fn(() => fakeDefaultAuth),
      getReactNativePersistence: jest.fn(() => fakePersistence),
    };

    const result = initFirebaseAuth(fakeApp, true, authModule, true);

    expect(authModule.getReactNativePersistence).toHaveBeenCalledTimes(1);
    expect(authModule.initializeAuth).toHaveBeenCalledWith(fakeApp, {
      persistence: fakePersistence,
    });
    expect(result).toBe(fakeAuth);
  });

  it('initializeAuth hata verirse getAuth ile devam eder', () => {
    const fakeDefaultAuth = { name: 'auth-default' } as unknown as Auth;
    const authModule: ReactNativeAuthModule = {
      initializeAuth: jest.fn(() => {
        throw new Error('already initialized');
      }),
      getAuth: jest.fn(() => fakeDefaultAuth),
      getReactNativePersistence: jest.fn(() => ({}) as Persistence),
    };

    const result = initFirebaseAuth(fakeApp, true, authModule, true);

    expect(authModule.getAuth).toHaveBeenCalledWith(fakeApp);
    expect(result).toBe(fakeDefaultAuth);
  });

  it('React Native dışı ortamlarda veya yeni olmayan uygulamada getAuth kullanır', () => {
    const fakeDefaultAuth = { name: 'auth-default' } as unknown as Auth;
    const authModule: ReactNativeAuthModule = {
      initializeAuth: jest.fn(),
      getAuth: jest.fn(() => fakeDefaultAuth),
      getReactNativePersistence: jest.fn(),
    };

    expect(initFirebaseAuth(fakeApp, true, authModule, false)).toBe(fakeDefaultAuth);
    expect(initFirebaseAuth(fakeApp, false, authModule, true)).toBe(fakeDefaultAuth);
    expect(authModule.initializeAuth).not.toHaveBeenCalled();
  });
});
