import {
  type Auth,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { type Firestore } from 'firebase/firestore';

import { auth, db } from '../../shared/firebase';
import { deleteUserFirestoreData } from './accountDeletion';
import { type AuthUser, toAuthUser } from './authLogic';

export type AuthGateway = {
  subscribe: (onChange: (user: AuthUser | null) => void) => () => void;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<boolean>;
  deleteAccount: (password?: string) => Promise<void>;
};

/** Firebase Auth üzerinde FR-01 ve FR-08 işlemlerini yürüten ağ geçidini oluşturur. */
export function createFirebaseAuthGateway(
  authInstance: Auth = auth,
  dbInstance: Firestore = db,
  onAccountDeleted?: (uid: string) => Promise<void>
): AuthGateway {
  return {
    subscribe: (onChange) =>
      onAuthStateChanged(authInstance, (firebaseUser) => {
        onChange(toAuthUser(firebaseUser));
      }),

    signIn: async (email, password) => {
      const credential = await signInWithEmailAndPassword(authInstance, email, password);
      return toAuthUser(credential.user) as AuthUser;
    },

    register: async (email, password) => {
      const credential = await createUserWithEmailAndPassword(authInstance, email, password);
      await sendEmailVerification(credential.user);
      return toAuthUser(credential.user) as AuthUser;
    },

    signOut: async () => {
      await signOut(authInstance);
    },

    sendPasswordReset: async (email) => {
      await sendPasswordResetEmail(authInstance, email);
    },

    resendVerification: async () => {
      const currentUser = authInstance.currentUser;
      if (!currentUser) {
        return false;
      }
      await sendEmailVerification(currentUser);
      return true;
    },

    deleteAccount: async (password) => {
      const currentUser = authInstance.currentUser;
      if (!currentUser) {
        throw { code: 'auth/user-not-found' };
      }
      const trimmedPassword = password?.trim();
      if (trimmedPassword && currentUser.email) {
        const credential = EmailAuthProvider.credential(currentUser.email, trimmedPassword);
        await reauthenticateWithCredential(currentUser, credential);
      }
      const deletedUid = currentUser.uid;
      await deleteUserFirestoreData(dbInstance, deletedUid);
      await deleteUser(currentUser);
      if (onAccountDeleted) {
        await onAccountDeleted(deletedUid);
      }
    },
  };
}

let cachedGateway: AuthGateway | null = null;

/** Varsayılan Firebase Auth ağ geçidini tembel (lazy) olarak döner. */
export function getFirebaseAuthGateway(): AuthGateway {
  if (!cachedGateway) {
    cachedGateway = createFirebaseAuthGateway();
  }
  return cachedGateway;
}
