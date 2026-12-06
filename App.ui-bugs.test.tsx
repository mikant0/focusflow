import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';
import { AuthScreen, type AuthGateway } from './src/features/auth';
import { FocusTimerProvider, TimerScreen } from './src/features/timer';

jest.mock('./src/features/timer/notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve('notif-1')),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

describe('Uygulama arayüzü üzerinden bug testleri', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('sekme değişimlerinde alışkanlık ve seri durumunu kaybetmez', async () => {
    await render(<App />);

    await fireEvent.press(screen.getByText('Alışkanlık'));
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Sabah koşusu');
    await fireEvent.press(screen.getByText('Ekle'));
    await fireEvent.press(screen.getByLabelText('Sabah koşusu bugün yapıldı'));
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();

    // Diğer sekmelere geçip geri dönülür
    await fireEvent.press(screen.getByText('Odak'));
    expect(screen.getByText('Odak zamanlayıcı')).toBeTruthy();

    await fireEvent.press(screen.getByText('Görevler'));
    expect(await screen.findByLabelText('Yeni görev başlığı')).toBeTruthy();

    await fireEvent.press(screen.getByText('Alışkanlık'));
    expect(screen.getByText('Sabah koşusu')).toBeTruthy();
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();
  });

  it('Alışkanlık ve Görevler formlarında kullanıcı yazmaya başlayınca eski hata mesajı temizlenir', async () => {
    await render(<App />);

    // Alışkanlık formu
    await fireEvent.press(screen.getByText('Alışkanlık'));
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Alışkanlık adı boş olamaz.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Su iç');
    expect(screen.queryByText('Alışkanlık adı boş olamaz.')).toBeNull();

    // Görevler formu (başlık + geçersiz tarih)
    await fireEvent.press(screen.getByText('Görevler'));
    await screen.findByLabelText('Yeni görev başlığı');
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Başlık boş olamaz.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Yeni görev başlığı'), 'Bug testi');
    expect(screen.queryByText('Başlık boş olamaz.')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Bitiş tarihi'), '31.02.2026');
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Böyle bir tarih yok.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Bitiş tarihi'), '06.12.2026');
    expect(screen.queryByText('Böyle bir tarih yok.')).toBeNull();

    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Bug testi')).toBeTruthy();
  });

  it('Görevler ekranında durum ilerletme, düzenleme, silme ve geri alma akışı tutarlı çalışır', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByText('Görevler'));
    await screen.findByLabelText('Yeni görev başlığı');

    await fireEvent.changeText(screen.getByLabelText('Yeni görev başlığı'), 'Arayüz kontrolü');
    await fireEvent.press(screen.getByText('Ekle'));

    await fireEvent.press(screen.getByLabelText('Durum: Yapılacak, değiştir'));
    expect(screen.getByText('Yapılıyor')).toBeTruthy();

    await fireEvent.press(screen.getByText('Düzenle'));
    await fireEvent.changeText(screen.getByLabelText('Görev başlığını düzenle'), 'Güncel görev');
    await fireEvent.press(screen.getByText('Kaydet'));
    expect(screen.getByText('Güncel görev')).toBeTruthy();

    await fireEvent.press(screen.getByText('Sil'));
    expect(screen.queryByText('Güncel görev')).toBeNull();

    await fireEvent.press(screen.getByText('Geri al'));
    expect(screen.getByText('Güncel görev')).toBeTruthy();
  });

  it('Hesap ekranında yazı yazılınca eski doğrulama hatası temizlenir', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByText('Hesap'));

    await fireEvent.press(screen.getByTestId('auth-submit-button'));
    expect(screen.getByText('E-posta adresi boş olamaz.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'enes@example.com');
    expect(screen.queryByText('E-posta adresi boş olamaz.')).toBeNull();
  });

  it('Odak ekranında seçili görev tamamlanırsa otomatik olarak açık göreve geçer', async () => {
    const initialTasks = [
      { id: 't1', title: 'İlk görev', done: false },
      { id: 't2', title: 'İkinci görev', done: false },
    ];
    const updatedTasks = [
      { id: 't1', title: 'İlk görev', done: true },
      { id: 't2', title: 'İkinci görev', done: false },
    ];

    const view = await render(
      <FocusTimerProvider>
        <TimerScreen tasks={initialTasks} />
      </FocusTimerProvider>
    );

    await view.rerender(
      <FocusTimerProvider>
        <TimerScreen tasks={updatedTasks} />
      </FocusTimerProvider>
    );

    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Odak: İkinci görev')).toBeTruthy();
    await fireEvent.press(screen.getByText('İptal'));
  });

  it('Odak ekranında geçersiz süre sonrası yeni süre girince hata temizlenir ve duraklat/devam çalışır', async () => {
    await render(<App />);

    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '0');
    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Süre 1–120 dakika arasında olmalı.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '15');
    expect(screen.queryByText('Süre 1–120 dakika arasında olmalı.')).toBeNull();

    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Duraklat')).toBeTruthy();

    await fireEvent.press(screen.getByText('Duraklat'));
    expect(screen.getByText('Devam')).toBeTruthy();

    await fireEvent.press(screen.getByText('Devam'));
    expect(screen.getByText('Duraklat')).toBeTruthy();

    await fireEvent.press(screen.getByText('İptal'));
    expect(screen.getByText('Başlat')).toBeTruthy();
  });

  it('Hesap silmede hata alındıktan sonra Vazgeç denince hata mesajı temizlenir', async () => {
    const gateway: AuthGateway = {
      subscribe: (onChange) => {
        onChange({ uid: 'u1', email: 'test@example.com', emailVerified: true });
        return () => undefined;
      },
      signIn: jest.fn(),
      register: jest.fn(),
      signOut: jest.fn(),
      sendPasswordReset: jest.fn(),
      resendVerification: jest.fn(),
      deleteAccount: jest.fn(async () => {
        throw { code: 'auth/wrong-password' };
      }),
    };

    await render(<AuthScreen gateway={gateway} />);

    await fireEvent.press(screen.getByTestId('auth-open-delete-button'));
    await fireEvent.changeText(screen.getByLabelText('Mevcut parola (gerekirse)'), 'yanlis');
    await fireEvent.press(screen.getByTestId('auth-confirm-delete-button'));
    expect(screen.getByText('E-posta veya parola hatalı.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('auth-cancel-delete-button'));
    expect(screen.queryByText('E-posta veya parola hatalı.')).toBeNull();
  });
});
