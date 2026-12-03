import type { Auth } from 'firebase/auth';

import { createFirebaseAuthGateway, getFirebaseAuthGateway } from './authService';

const mockOnAuthStateChanged = jest.fn();
const mockSignInWithEmailAndPassword = jest.fn();
const mockCreateUserWithEmailAndPassword = jest.fn();
const mockSendEmailVerification = jest.fn();
const mockSignOut = jest.fn();
const mockSendPasswordResetEmail = jest.fn();

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  signInWithEmailAndPassword: (...args: unknown[]) => mockSignInWithEmailAndPassword(...args),
  createUserWithEmailAndPassword: (...args: unknown[]) =>
    mockCreateUserWithEmailAndPassword(...args),
  sendEmailVerification: (...args: unknown[]) => mockSendEmailVerification(...args),
  signOut: (...args: unknown[]) => mockSignOut(...args),
  sendPasswordResetEmail: (...args: unknown[]) => mockSendPasswordResetEmail(...args),
}));

jest.mock('../../shared/firebase', () => ({
  auth: { currentUser: null },
}));

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('kayıt sırasında doğrulama e-postası gönderir ve güvenli kullanıcı döner', async () => {
    const fakeUser = {
      uid: 'u1',
      email: 'enes@example.com',
      emailVerified: false,
      accessToken: 'secret',
    };
    mockCreateUserWithEmailAndPassword.mockResolvedValueOnce({ user: fakeUser });
    mockSendEmailVerification.mockResolvedValueOnce(undefined);

    const fakeAuth = { currentUser: null } as unknown as Auth;
    const gateway = createFirebaseAuthGateway(fakeAuth);
    const result = await gateway.register('enes@example.com', 'guclu123');

    expect(mockCreateUserWithEmailAndPassword).toHaveBeenCalledWith(
      fakeAuth,
      'enes@example.com',
      'guclu123'
    );
    expect(mockSendEmailVerification).toHaveBeenCalledWith(fakeUser);
    expect(result).toEqual({
      uid: 'u1',
      email: 'enes@example.com',
      emailVerified: false,
    });
  });

  it('giriş, çıkış, şifre sıfırlama, doğrulama tekrarı ve abonelik akışlarını çağırır', async () => {
    const fakeUser = { uid: 'u2', email: 'enes@example.com', emailVerified: true };
    const fakeAuth = { currentUser: fakeUser } as unknown as Auth;
    mockSignInWithEmailAndPassword.mockResolvedValueOnce({ user: fakeUser });
    mockSignOut.mockResolvedValueOnce(undefined);
    mockSendPasswordResetEmail.mockResolvedValueOnce(undefined);
    mockSendEmailVerification.mockResolvedValueOnce(undefined);
    mockOnAuthStateChanged.mockImplementationOnce((_a, cb: (u: unknown) => void) => {
      cb(fakeUser);
      return jest.fn();
    });

    const gateway = createFirebaseAuthGateway(fakeAuth);
    const onChange = jest.fn();
    gateway.subscribe(onChange);
    expect(onChange).toHaveBeenCalledWith(fakeUser);

    await expect(gateway.signIn('enes@example.com', 'guclu123')).resolves.toEqual(fakeUser);
    await expect(gateway.resendVerification()).resolves.toBe(true);
    await gateway.sendPasswordReset('enes@example.com');
    await gateway.signOut();

    expect(mockSendPasswordResetEmail).toHaveBeenCalledWith(fakeAuth, 'enes@example.com');
    expect(mockSignOut).toHaveBeenCalledWith(fakeAuth);
  });

  it('oturum yokken resendVerification false döner ve varsayılan gateway önbelleklenir', async () => {
    const fakeAuth = { currentUser: null } as unknown as Auth;
    const gateway = createFirebaseAuthGateway(fakeAuth);
    await expect(gateway.resendVerification()).resolves.toBe(false);

    const g1 = getFirebaseAuthGateway();
    const g2 = getFirebaseAuthGateway();
    expect(g1).toBe(g2);
  });
});
