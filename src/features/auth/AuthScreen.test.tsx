import { fireEvent, render, screen } from '@testing-library/react-native';

import { type AuthUser } from './authLogic';
import { AuthScreen } from './AuthScreen';
import { type AuthGateway } from './authService';

function createMockGateway(initialUser: AuthUser | null = null): {
  gateway: AuthGateway;
  mocks: {
    signIn: jest.Mock;
    register: jest.Mock;
    signOut: jest.Mock;
    sendPasswordReset: jest.Mock;
    resendVerification: jest.Mock;
    deleteAccount: jest.Mock;
  };
} {
  let listener: ((user: AuthUser | null) => void) | null = null;

  const signIn = jest.fn(async (email: string) => {
    const user: AuthUser = { uid: 'uid-1', email, emailVerified: true };
    listener?.(user);
    return user;
  });

  const register = jest.fn(async (email: string) => {
    const user: AuthUser = { uid: 'uid-2', email, emailVerified: false };
    listener?.(user);
    return user;
  });

  const signOut = jest.fn(async () => {
    listener?.(null);
  });

  const sendPasswordReset = jest.fn(async () => undefined);
  const resendVerification = jest.fn(async () => true);
  const deleteAccount = jest.fn(async () => {
    listener?.(null);
  });

  const gateway: AuthGateway = {
    subscribe: (onChange) => {
      listener = onChange;
      onChange(initialUser);
      return () => {
        listener = null;
      };
    },
    signIn,
    register,
    signOut,
    sendPasswordReset,
    resendVerification,
    deleteAccount,
  };

  return {
    gateway,
    mocks: { signIn, register, signOut, sendPasswordReset, resendVerification, deleteAccount },
  };
}

describe('AuthScreen (FR-01)', () => {
  it('8 karakterden kısa parolayı Firebase çağrısı yapmadan reddeder', async () => {
    const { gateway, mocks } = createMockGateway();
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'enes@example.com');
    await fireEvent.changeText(screen.getByLabelText('Parola'), '1234567');
    await fireEvent.press(screen.getByTestId('auth-submit-button'));

    expect(mocks.signIn).not.toHaveBeenCalled();
    expect(screen.getByText('Parola en az 8 karakter olmalıdır.')).toBeTruthy();
  });

  it('hatalı girişte anlaşılır Türkçe uyarı gösterir', async () => {
    const { gateway, mocks } = createMockGateway();
    mocks.signIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' });

    await render(<AuthScreen gateway={gateway} />);
    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'enes@example.com');
    await fireEvent.changeText(screen.getByLabelText('Parola'), 'yanlis123');
    await fireEvent.press(screen.getByTestId('auth-submit-button'));

    expect(screen.getByText('E-posta veya parola hatalı.')).toBeTruthy();
  });

  it('kayıt olunca doğrulama uyarısı gösterir, tekrar gönder ve çıkış çalışır', async () => {
    const { gateway, mocks } = createMockGateway();
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.press(screen.getByText('Kayıt Ol'));
    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'Yeni@Example.com');
    await fireEvent.changeText(screen.getByLabelText('Parola'), 'guclu1234');
    await fireEvent.press(screen.getByText('Hesap Oluştur'));

    expect(mocks.register).toHaveBeenCalledWith('yeni@example.com', 'guclu1234');
    expect(screen.getByText('yeni@example.com')).toBeTruthy();
    expect(screen.getByText('E-posta henüz doğrulanmadı')).toBeTruthy();

    await fireEvent.press(screen.getByText('Doğrulama e-postasını tekrar gönder'));
    expect(mocks.resendVerification).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Doğrulama e-postası tekrar gönderildi.')).toBeTruthy();

    await fireEvent.press(screen.getByText('Çıkış Yap'));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Oturum kapatıldı.')).toBeTruthy();
  });

  it('şifre sıfırlama bağlantısı gönderir', async () => {
    const { gateway, mocks } = createMockGateway();
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.press(screen.getByText('Şifremi unuttum'));
    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'enes@example.com');
    await fireEvent.press(screen.getByText('Sıfırlama Bağlantısı Gönder'));

    expect(mocks.sendPasswordReset).toHaveBeenCalledWith('enes@example.com');
    expect(
      screen.getByText('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.')
    ).toBeTruthy();

    await fireEvent.press(screen.getByText('Giriş ekranına dön'));
    expect(screen.getByLabelText('Parola')).toBeTruthy();
  });

  it('geçerli bilgilerle giriş yapar ve doğrulanmış e-posta rozetini gösterir', async () => {
    const { gateway, mocks } = createMockGateway();
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'enes@example.com');
    await fireEvent.changeText(screen.getByLabelText('Parola'), 'guclu1234');
    await fireEvent.press(screen.getByTestId('auth-submit-button'));

    expect(mocks.signIn).toHaveBeenCalledWith('enes@example.com', 'guclu1234');
    expect(screen.getByText('Ayarlar')).toBeTruthy();
    expect(screen.getByText('enes@example.com')).toBeTruthy();
    expect(screen.getByText('E-posta doğrulandı')).toBeTruthy();
    expect(screen.queryByText('Doğrulama e-postasını tekrar gönder')).toBeNull();
  });

  it('şifre sıfırlamada geçersiz e-postayı reddeder', async () => {
    const { gateway, mocks } = createMockGateway();
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.press(screen.getByText('Şifremi unuttum'));
    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'hatali');
    await fireEvent.press(screen.getByText('Sıfırlama Bağlantısı Gönder'));

    expect(mocks.sendPasswordReset).not.toHaveBeenCalled();
    expect(screen.getByText('Geçerli bir e-posta adresi girin.')).toBeTruthy();
  });

  it('FR-08: hesap silme onayını iptal eder ve onaylanınca hesabı siler', async () => {
    const { gateway, mocks } = createMockGateway({
      uid: 'uid-del',
      email: 'sil@example.com',
      emailVerified: true,
    });
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.press(screen.getByTestId('auth-open-delete-button'));
    expect(screen.getByText('Hesabı kalıcı olarak sil')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('auth-cancel-delete-button'));
    expect(screen.queryByText('Hesabı kalıcı olarak sil')).toBeNull();

    await fireEvent.press(screen.getByTestId('auth-open-delete-button'));
    await fireEvent.changeText(screen.getByLabelText('Mevcut parola (gerekirse)'), 'guclu1234');
    await fireEvent.press(screen.getByTestId('auth-confirm-delete-button'));

    expect(mocks.deleteAccount).toHaveBeenCalledWith('guclu1234');
    expect(screen.getByText('Hesabınız ve tüm verileriniz kalıcı olarak silindi.')).toBeTruthy();
  });

  it('Ayarlar ekranında çalışma ve mola süresi hazır çipleri ve doğrulama çalışır', async () => {
    const { gateway } = createMockGateway();
    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.press(screen.getByLabelText('Çalışma süresi 50 dk'));
    expect(screen.getByLabelText('Çalışma süresi (dakika)').props.value).toBe('50');

    await fireEvent.changeText(screen.getByLabelText('Mola süresi (dakika)'), '121');
    expect(screen.getByText('Süre 1–120 dakika arasında olmalı.')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Mola süresi 10 dk'));
    expect(screen.queryByText('Süre 1–120 dakika arasında olmalı.')).toBeNull();
  });
});
