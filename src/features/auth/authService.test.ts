import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

import { createFirebaseAuthGateway, getFirebaseAuthGateway } from './authService';

const mockOnAuthStateChanged = jest.fn();
const mockSignInWithEmailAndPassword = jest.fn();
const mockCreateUserWithEmailAndPassword = jest.fn();
const mockSendEmailVerification = jest.fn();
const mockSignOut = jest.fn();
const mockSendPasswordResetEmail = jest.fn();
const mockDeleteUser = jest.fn();
const mockReauthenticateWithCredential = jest.fn();
const mockEmailAuthCredential = jest.fn();
const mockDeleteUserFirestoreData = jest.fn();

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  signInWithEmailAndPassword: (...args: unknown[]) => mockSignInWithEmailAndPassword(...args),
  createUserWithEmailAndPassword: (...args: unknown[]) =>
    mockCreateUserWithEmailAndPassword(...args),
  sendEmailVerification: (...args: unknown[]) => mockSendEmailVerification(...args),
  signOut: (...args: unknown[]) => mockSignOut(...args),
  sendPasswordResetEmail: (...args: unknown[]) => mockSendPasswordResetEmail(...args),
  deleteUser: (...args: unknown[]) => mockDeleteUser(...args),
  reauthenticateWithCredential: (...args: unknown[]) => mockReauthenticateWithCredential(...args),
  EmailAuthProvider: {
    credential: (...args: unknown[]) => mockEmailAuthCredential(...args),
  },
}));

jest.mock('./accountDeletion', () => ({
  deleteUserFirestoreData: (...args: unknown[]) => mockDeleteUserFirestoreData(...args),
}));

jest.mock('../../shared/firebase', () => ({
  auth: { currentUser: null },
  db: {},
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
    await expect(gateway.deleteAccount()).rejects.toMatchObject({ code: 'auth/user-not-found' });

    const g1 = getFirebaseAuthGateway();
    const g2 = getFirebaseAuthGateway();
    expect(g1).toBe(g2);
  });

  it('deleteAccount yeniden doğrulama yapıp önce Firestore verilerini sonra Auth hesabını siler', async () => {
    const fakeUser = { uid: 'u-del', email: 'del@example.com', emailVerified: true };
    const fakeAuth = { currentUser: fakeUser } as unknown as Auth;
    const fakeDb = {} as Firestore;
    const onAccountDeleted = jest.fn(async () => undefined);

    mockEmailAuthCredential.mockReturnValueOnce('cred-token');
    mockReauthenticateWithCredential.mockResolvedValueOnce(undefined);
    mockDeleteUserFirestoreData.mockResolvedValueOnce(4);
    mockDeleteUser.mockResolvedValueOnce(undefined);

    const gateway = createFirebaseAuthGateway(fakeAuth, fakeDb, onAccountDeleted);
    await gateway.deleteAccount('Parola123');

    expect(mockEmailAuthCredential).toHaveBeenCalledWith('del@example.com', 'Parola123');
    expect(mockReauthenticateWithCredential).toHaveBeenCalledWith(fakeUser, 'cred-token');
    expect(mockDeleteUserFirestoreData).toHaveBeenCalledWith(fakeDb, 'u-del');
    expect(mockDeleteUser).toHaveBeenCalledWith(fakeUser);
    expect(onAccountDeleted).toHaveBeenCalledWith('u-del');
  });

  it('yeniden doğrulama başarısız olursa Firestore verileri silinmez', async () => {
    const fakeUser = { uid: 'u-fail', email: 'fail@example.com', emailVerified: true };
    const fakeAuth = { currentUser: fakeUser } as unknown as Auth;
    const fakeDb = {} as Firestore;

    mockEmailAuthCredential.mockReturnValueOnce('bad-cred');
    mockReauthenticateWithCredential.mockRejectedValueOnce({ code: 'auth/wrong-password' });

    const gateway = createFirebaseAuthGateway(fakeAuth, fakeDb);
    await expect(gateway.deleteAccount('YanlisParola')).rejects.toMatchObject({
      code: 'auth/wrong-password',
    });

    expect(mockDeleteUserFirestoreData).not.toHaveBeenCalled();
    expect(mockDeleteUser).not.toHaveBeenCalled();
  });
});
