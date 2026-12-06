export const PASSWORD_MIN_LENGTH = 8;

export type AuthMode = 'login' | 'register' | 'reset';

export type AuthUser = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
};

export type ValidationResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

export type PasswordValidationResult =
  | { ok: true }
  | { ok: false; error: string };

export type AuthActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

// Alan adı parçaları nokta içermez; böylece regex geri izlemeye (ReDoS) yol açmaz.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'E-posta veya parola hatalı.',
  'auth/wrong-password': 'E-posta veya parola hatalı.',
  'auth/user-not-found': 'Bu e-posta adresiyle kayıtlı kullanıcı bulunamadı.',
  'auth/invalid-email': 'Geçerli bir e-posta adresi girin.',
  'auth/email-already-in-use': 'Bu e-posta adresi zaten kullanımda.',
  'auth/weak-password': 'Parola en az 8 karakter olmalıdır.',
  'auth/too-many-requests': 'Çok fazla başarısız deneme. Lütfen biraz bekleyip tekrar deneyin.',
  'auth/network-request-failed': 'Ağ bağlantısı kurulamadı. İnternetinizi kontrol edin.',
  'auth/user-disabled': 'Bu hesap devre dışı bırakılmış.',
  'auth/missing-password': 'Parola boş olamaz.',
  'auth/requires-recent-login': 'Güvenlik nedeniyle tekrar giriş yapmanız gerekiyor.',
};

/** E-posta adresini kırpar ve küçük harfe çevirir. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** E-posta biçimini doğrular. */
export function validateEmail(email: string): ValidationResult {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return { ok: false, error: 'E-posta adresi boş olamaz.' };
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    return { ok: false, error: 'Geçerli bir e-posta adresi girin.' };
  }
  return { ok: true, email: normalized };
}

/** Parolanın boş olmadığını ve en az 8 karakter olduğunu doğrular (FR-01). */
export function validatePassword(password: string): PasswordValidationResult {
  if (!password) {
    return { ok: false, error: 'Parola boş olamaz.' };
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `Parola en az ${PASSWORD_MIN_LENGTH} karakter olmalıdır.`,
    };
  }
  return { ok: true };
}

/** Giriş/kayıt için e-posta ve parolayı birlikte doğrular. */
export function validateCredentials(email: string, password: string): ValidationResult {
  const emailResult = validateEmail(email);
  if (!emailResult.ok) {
    return emailResult;
  }
  const passwordResult = validatePassword(password);
  if (!passwordResult.ok) {
    return passwordResult;
  }
  return emailResult;
}

/** Firebase Auth hata kodunu kullanıcı dostu Türkçe mesaja çevirir (parola/token içermez). */
export function mapAuthError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string' && code in AUTH_ERROR_MESSAGES) {
      return AUTH_ERROR_MESSAGES[code];
    }
  }
  return 'İşlem sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
}

/** Firebase User nesnesinden yalnızca güvenli alanları ayıklar (NFR-07). */
export function toAuthUser(
  user: { uid: string; email: string | null; emailVerified: boolean } | null
): AuthUser | null {
  if (!user) {
    return null;
  }
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
  };
}
