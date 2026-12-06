import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  type AuthActionResult,
  type AuthUser,
  mapAuthError,
  validateCredentials,
  validateEmail,
} from './authLogic';
import { type AuthGateway, getFirebaseAuthGateway } from './authService';

export type UseAuthState = {
  user: AuthUser | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  notice: string | null;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  register: (email: string, password: string) => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
  resendVerification: () => Promise<AuthActionResult>;
  deleteAccount: (password?: string) => Promise<AuthActionResult>;
  clearFeedback: () => void;
};

/** Hesap oturum durumunu ve FR-01 işlemlerini yöneten React kancası. */
export function useAuth(gateway?: AuthGateway): UseAuthState {
  const activeGateway = useMemo(() => gateway ?? getFirebaseAuthGateway(), [gateway]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = activeGateway.subscribe((nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsubscribe;
  }, [activeGateway]);

  const clearFeedback = useCallback(() => {
    setError(null);
    setNotice(null);
  }, []);

  const runAction = useCallback(
    async (task: () => Promise<string | undefined>): Promise<AuthActionResult> => {
      setSubmitting(true);
      setError(null);
      setNotice(null);
      try {
        const message = await task();
        if (message) {
          setNotice(message);
        }
        return { ok: true, message };
      } catch (err) {
        const mapped = mapAuthError(err);
        setError(mapped);
        return { ok: false, error: mapped };
      } finally {
        setSubmitting(false);
      }
    },
    []
  );

  const runWithCredentials = useCallback(
    async (
      email: string,
      password: string,
      task: (normalizedEmail: string) => Promise<string>
    ): Promise<AuthActionResult> => {
      const validation = validateCredentials(email, password);
      if (!validation.ok) {
        setError(validation.error);
        setNotice(null);
        return validation;
      }
      return runAction(() => task(validation.email));
    },
    [runAction]
  );

  const signIn = useCallback(
    (email: string, password: string): Promise<AuthActionResult> =>
      runWithCredentials(email, password, async (normalizedEmail) => {
        const signedInUser = await activeGateway.signIn(normalizedEmail, password);
        setUser(signedInUser);
        return 'Giriş başarılı.';
      }),
    [activeGateway, runWithCredentials]
  );

  const register = useCallback(
    (email: string, password: string): Promise<AuthActionResult> =>
      runWithCredentials(email, password, async (normalizedEmail) => {
        const createdUser = await activeGateway.register(normalizedEmail, password);
        setUser(createdUser);
        return 'Kayıt tamamlandı. Doğrulama e-postası gönderildi.';
      }),
    [activeGateway, runWithCredentials]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const validation = validateEmail(email);
      if (!validation.ok) {
        setError(validation.error);
        setNotice(null);
        return validation;
      }
      return runAction(async () => {
        await activeGateway.sendPasswordReset(validation.email);
        return 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.';
      });
    },
    [activeGateway, runAction]
  );

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    return runAction(async () => {
      await activeGateway.signOut();
      setUser(null);
      return 'Oturum kapatıldı.';
    });
  }, [activeGateway, runAction]);

  const resendVerification = useCallback(async (): Promise<AuthActionResult> => {
    return runAction(async () => {
      const sent = await activeGateway.resendVerification();
      if (!sent) {
        throw { code: 'auth/user-not-found' };
      }
      return 'Doğrulama e-postası tekrar gönderildi.';
    });
  }, [activeGateway, runAction]);

  const deleteAccount = useCallback(
    async (password?: string): Promise<AuthActionResult> => {
      return runAction(async () => {
        await activeGateway.deleteAccount(password);
        setUser(null);
        return 'Hesabınız ve tüm verileriniz kalıcı olarak silindi.';
      });
    },
    [activeGateway, runAction]
  );

  return {
    user,
    loading,
    submitting,
    error,
    notice,
    signIn,
    register,
    requestPasswordReset,
    signOut,
    resendVerification,
    deleteAccount,
    clearFeedback,
  };
}
