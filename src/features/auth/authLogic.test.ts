import {
  mapAuthError,
  normalizeEmail,
  PASSWORD_MIN_LENGTH,
  toAuthUser,
  validateCredentials,
  validateEmail,
  validatePassword,
} from './authLogic';

describe('authLogic (FR-01)', () => {
  describe('normalizeEmail & validateEmail', () => {
    it('boşlukları temizleyip küçük harfe çevirir', () => {
      expect(normalizeEmail('  Enes@FocusFlow.App  ')).toBe('enes@focusflow.app');
    });

    it('boş veya geçersiz e-postayı reddeder', () => {
      expect(validateEmail('   ')).toEqual({ ok: false, error: 'E-posta adresi boş olamaz.' });
      expect(validateEmail('gecersiz-eposta')).toEqual({
        ok: false,
        error: 'Geçerli bir e-posta adresi girin.',
      });
    });

    it('geçerli e-postayı normalize ederek kabul eder', () => {
      expect(validateEmail(' User@Example.com ')).toEqual({
        ok: true,
        email: 'user@example.com',
      });
    });
  });

  describe('validatePassword', () => {
    it('boş veya 8 karakterden kısa parolayı reddeder', () => {
      expect(validatePassword('')).toEqual({ ok: false, error: 'Parola boş olamaz.' });
      expect(validatePassword('1234567')).toEqual({
        ok: false,
        error: `Parola en az ${PASSWORD_MIN_LENGTH} karakter olmalıdır.`,
      });
    });

    it('tam 8 karakter parolayı (alt sınır) kabul eder', () => {
      expect(validatePassword('12345678')).toEqual({ ok: true });
    });
  });

  describe('validateCredentials', () => {
    it('e-posta ve parola kurallarını sırayla uygular', () => {
      expect(validateCredentials('hatali', '12345678')).toEqual({
        ok: false,
        error: 'Geçerli bir e-posta adresi girin.',
      });
      expect(validateCredentials('user@example.com', 'kisa')).toEqual({
        ok: false,
        error: 'Parola en az 8 karakter olmalıdır.',
      });
      expect(validateCredentials(' User@Example.com ', 'guclu123')).toEqual({
        ok: true,
        email: 'user@example.com',
      });
    });
  });

  describe('mapAuthError', () => {
    it('bilinen Firebase Auth hata kodlarını Türkçe uyarıya çevirir', () => {
      expect(mapAuthError({ code: 'auth/invalid-credential' })).toBe('E-posta veya parola hatalı.');
      expect(mapAuthError({ code: 'auth/email-already-in-use' })).toBe(
        'Bu e-posta adresi zaten kullanımda.'
      );
      expect(mapAuthError({ code: 'auth/too-many-requests' })).toContain('Çok fazla başarısız deneme');
    });

    it('bilinmeyen hatalarda ham veri veya sır sızdırmadan genel mesaj döner', () => {
      expect(mapAuthError(new Error('secret-token-value'))).toBe(
        'İşlem sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
      );
      expect(mapAuthError({ code: 'auth/unknown-code' })).toBe(
        'İşlem sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
      );
      expect(mapAuthError(null)).toBe(
        'İşlem sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.'
      );
    });
  });

  describe('toAuthUser', () => {
    it('null için null, kullanıcı için yalnızca güvenli alanları döner', () => {
      expect(toAuthUser(null)).toBeNull();
      const raw = {
        uid: 'u1',
        email: 'enes@example.com',
        emailVerified: true,
        accessToken: 'gizli-token',
      };
      expect(toAuthUser(raw)).toEqual({
        uid: 'u1',
        email: 'enes@example.com',
        emailVerified: true,
      });
    });
  });
});
