import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';
import { AuthScreen, type AuthGateway } from './src/features/auth';
import { TASKS_STORAGE_KEY } from './src/features/tasks/taskStorage';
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

    await fireEvent.press(screen.getByLabelText('Alışkanlık'));
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Sabah koşusu');
    await fireEvent.press(screen.getByText('Ekle'));
    await fireEvent.press(screen.getByLabelText('Sabah koşusu bugün yapıldı'));
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();

    // Diğer sekmelere geçip geri dönülür
    await fireEvent.press(screen.getByLabelText('Odak'));
    expect(screen.getByText('Odak zamanlayıcı')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Görevler'));
    expect(await screen.findByLabelText('Yeni görev başlığı')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Alışkanlık'));
    expect(screen.getByText('Sabah koşusu')).toBeTruthy();
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();
  });

  it('Alışkanlık ve Görevler formlarında kullanıcı yazmaya başlayınca eski hata mesajı temizlenir', async () => {
    await render(<App />);

    // Alışkanlık formu
    await fireEvent.press(screen.getByLabelText('Alışkanlık'));
    await fireEvent.press(screen.getByText('Ekle'));
    expect(screen.getByText('Alışkanlık adı boş olamaz.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Su iç');
    expect(screen.queryByText('Alışkanlık adı boş olamaz.')).toBeNull();

    // Görevler formu (başlık + geçersiz tarih)
    await fireEvent.press(screen.getByLabelText('Görevler'));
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
    await fireEvent.press(screen.getByLabelText('Görevler'));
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
    await fireEvent.press(screen.getByLabelText('Ayarlar'));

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

  it('Ayarlar üzerinden süre ayarlanınca Odak ekranına yansır ve açılır menüyle görev seçilip duraklat/devam çalışır', async () => {
    await AsyncStorage.setItem(
      TASKS_STORAGE_KEY,
      JSON.stringify([
        { id: 'k1', title: 'Rapor yaz', done: false },
        { id: 'k2', title: 'Matematik konu tekrarı', done: false },
      ]),
    );
    await render(<App />);

    await fireEvent.press(screen.getByLabelText('Ayarlar'));
    await fireEvent.changeText(screen.getByLabelText('Çalışma süresi (dakika)'), '0');
    expect(screen.getByText('Süre 1–120 dakika arasında olmalı.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Çalışma süresi (dakika)'), '15');
    expect(screen.queryByText('Süre 1–120 dakika arasında olmalı.')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Mola süresi 10 dk'));

    await fireEvent.press(screen.getByLabelText('Odak'));
    expect(screen.getByText('15:00')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();

    await fireEvent.press(await screen.findByLabelText('Görev seçimi'));
    await fireEvent.press(screen.getByText('Matematik konu tekrarı'));

    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Odak: Matematik konu tekrarı')).toBeTruthy();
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

  it('Ayarlar ekranından açık/koyu tema ve vurgu rengi arasında anlık geçiş yapılır', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByLabelText('Ayarlar'));

    const darkOption = screen.getByLabelText('Tema: Koyu');
    const lightOption = screen.getByLabelText('Tema: Açık');
    const systemOption = screen.getByLabelText('Tema: Sistem');

    expect(systemOption.props.accessibilityState).toEqual({ checked: true });

    await fireEvent.press(darkOption);
    expect(screen.getByLabelText('Tema: Koyu').props.accessibilityState).toEqual({ checked: true });

    await fireEvent.press(lightOption);
    expect(screen.getByLabelText('Tema: Açık').props.accessibilityState).toEqual({ checked: true });

    await fireEvent.press(screen.getByLabelText('Renk teması: Kehribar'));
    expect(screen.getByLabelText('Renk teması: Kehribar').props.accessibilityState).toEqual({
      checked: true,
    });
  });

  it('Alışkanlık kartı etkileşimi, tema geçişi ve modal üzerinden düzenleme/silme akışını korur', async () => {
    await render(<App />);
    await fireEvent.press(screen.getByLabelText('Alışkanlık'));

    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Meditasyon');
    await fireEvent.press(screen.getByText('Ekle'));
    await fireEvent.press(screen.getByLabelText('Meditasyon kartı'));
    expect(screen.getByText('1/1 Bugün Tamamlananlar')).toBeTruthy();

    // Ayarlar'da koyu tema + Eflatun seçilip geri dönülünce durum korunmalı
    await fireEvent.press(screen.getByLabelText('Ayarlar'));
    await fireEvent.press(screen.getByLabelText('Tema: Koyu'));
    await fireEvent.press(screen.getByLabelText('Renk teması: Eflatun'));
    await fireEvent.press(screen.getByLabelText('Alışkanlık'));
    expect(screen.getByText('1/1 Bugün Tamamlananlar')).toBeTruthy();

    // Kalem düğmesinden düzenleme modalı açılıp ad/not güncellenebilmeli ve modaldan silinebilmeli
    await fireEvent.press(screen.getByLabelText('Meditasyon düzenle'));
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adını düzenle'), 'Derin Nefes');
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık notu'), 'Akşam 10 dk');
    await fireEvent.press(screen.getByText('Kaydet'));

    expect(screen.getByText('Derin Nefes')).toBeTruthy();
    expect(screen.getByText('Akşam 10 dk')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Derin Nefes düzenle'));
    await fireEvent.press(screen.getByLabelText('Derin Nefes modal sil'));
    expect(screen.queryByText('Derin Nefes')).toBeNull();
  });
});
