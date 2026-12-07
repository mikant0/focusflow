import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { type AppNavigation, AppNavigationContext } from '../../shared/navigation';
import { TASKS_STORAGE_KEY } from './taskStorage';
import { TasksScreen } from './TasksScreen';

// Bu testler giriş yapılmamış (yerel) kullanımı dener. Eşitleme ve zamanlayıcı modüllerinin
// gerçekleri Firebase ve bildirim kodunu yükler; Expo'nun tembel içe aktarımı yüzünden bu yük
// ilk testin süresine biniyor ve soğuk çalıştırmada 5 sn sınırını aşıyordu. Hafif sahteleri
// kullanıyoruz; gerçek bağlantılar App.test.tsx'te ve kendi modüllerinin testlerinde denenir.
jest.mock('../auth', () => ({ useOptionalSync: () => null, SyncStatusBanner: () => null }));
jest.mock('../auth/SyncProvider', () => ({ useOptionalSync: () => null }));

const mockSessions: { taskId: string; durationMs: number }[] = [];
jest.mock('../timer/FocusTimerProvider', () => ({
  useOptionalFocusTimer: () => ({ sessions: mockSessions }),
}));

// Soğuk çalıştırmada (önbellek boş, tüm testler paralel) güvenlik payı.
jest.setTimeout(20_000);
const FIND = { timeout: 10_000 };

const MIN = 60_000;

async function renderLoaded() {
  await render(<TasksScreen />);
  await screen.findByText(/Henüz görev yok/, undefined, FIND);
}

async function renderStored(
  stored: { id: string; title: string; done: boolean }[],
  navigation?: AppNavigation,
) {
  await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(stored));
  const ui = <TasksScreen />;
  await render(
    navigation ? (
      <AppNavigationContext.Provider value={navigation}>{ui}</AppNavigationContext.Provider>
    ) : (
      ui
    ),
  );
  await screen.findByText(stored[0].title, undefined, FIND);
}

async function addViaForm(title: string, extra: { category?: string; date?: string } = {}) {
  await fireEvent.changeText(screen.getByLabelText('Yeni görev başlığı'), title);
  if (extra.category !== undefined) {
    await fireEvent.changeText(screen.getByLabelText('Kategori'), extra.category);
  }
  if (extra.date !== undefined) {
    await fireEvent.changeText(screen.getByLabelText('Bitiş tarihi'), extra.date);
  }
  await fireEvent.press(screen.getByText('Ekle'));
}

describe('TasksScreen', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockSessions.length = 0;
  });

  it('görevi öncelik, kategori ve tarihle ekler ve cihaza kaydeder', async () => {
    await renderLoaded();
    await fireEvent.press(screen.getByLabelText('Öncelik: Yüksek'));
    await addViaForm('Sunum hazırla', { category: 'Okul', date: '05.12.2026' });

    expect(screen.getByText('Sunum hazırla')).toBeTruthy();
    expect(screen.getByText('Yüksek öncelik · Okul · 05.12.2026')).toBeTruthy();
    expect(screen.getByText('Yapılacak')).toBeTruthy();
    expect(screen.getByText('0 / 1 tamamlandı')).toBeTruthy();
    await waitFor(async () => {
      const stored = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
      expect(stored).toContain('"dueDate":"2026-12-05"');
      expect(stored).toContain('"priority":"high"');
    }, FIND);
  });

  it('geçersiz başlık ve tarihte uyarı gösterir, görev eklemez', async () => {
    await renderLoaded();
    await addViaForm('   ');
    expect(screen.getByText('Başlık boş olamaz.')).toBeTruthy();

    await addViaForm('a'.repeat(101));
    expect(screen.getByText(/en fazla 100 karakter/)).toBeTruthy();

    await addViaForm('Spor', { date: '31.02.2026' });
    expect(screen.getByText('Böyle bir tarih yok.')).toBeTruthy();
    expect(screen.getByText('0 / 0 tamamlandı')).toBeTruthy();
  });

  it('kayıtlı görevleri yükler; durum düğmesi Yapılacak → Yapılıyor → Yapıldı ilerler', async () => {
    await renderStored([{ id: 'a', title: 'Kitap oku', done: false }]);

    await fireEvent.press(screen.getByLabelText('Durum: Yapılacak, değiştir'));
    expect(screen.getByText('Yapılıyor')).toBeTruthy();
    expect(screen.getByText('0 / 1 tamamlandı')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Durum: Yapılıyor, değiştir'));
    expect(screen.getByText('1 / 1 tamamlandı')).toBeTruthy();

    await fireEvent.press(screen.getByRole('checkbox'));
    expect(screen.getByText('Yapılacak')).toBeTruthy();
  });

  it('silineni "Geri al" ile geri getirir', async () => {
    await renderLoaded();
    await addViaForm('Rapor yaz');
    await fireEvent.press(screen.getByText('Sil'));
    expect(screen.queryByText('Rapor yaz')).toBeNull();
    expect(screen.getByText('Görev silindi.')).toBeTruthy();

    await fireEvent.press(screen.getByText('Geri al'));
    expect(screen.getByText('Rapor yaz')).toBeTruthy();
    expect(screen.queryByText('Geri al')).toBeNull();
  });

  it('eklemeyi de geri alabilir', async () => {
    await renderLoaded();
    await addViaForm('Yanlışlıkla eklendi');
    expect(screen.getByText('Görev eklendi.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Geri al'));
    expect(screen.queryByText('Yanlışlıkla eklendi')).toBeNull();
  });

  it('görevi düzenler (başlık, durum, kategori), geçersizde uyarır, geri alınabilir', async () => {
    await renderLoaded();
    await addViaForm('Spor');
    await fireEvent.press(screen.getByText('Düzenle'));

    const input = screen.getByLabelText('Görev başlığını düzenle');
    await fireEvent.changeText(input, '');
    await fireEvent.press(screen.getByText('Kaydet'));
    expect(screen.getByText('Başlık boş olamaz.')).toBeTruthy();

    await fireEvent.changeText(input, 'Spor yap');
    await fireEvent.changeText(screen.getByLabelText('Kategoriyi düzenle'), 'Sağlık');
    await fireEvent.press(screen.getByLabelText('Durum: Yapılıyor'));
    await fireEvent.press(screen.getByText('Kaydet'));

    expect(screen.getByText('Spor yap')).toBeTruthy();
    expect(screen.getByText('Yapılıyor')).toBeTruthy();
    expect(screen.getByText('Orta öncelik · Sağlık')).toBeTruthy();
    expect(screen.queryByText('Kaydet')).toBeNull();

    await fireEvent.press(screen.getByText('Geri al'));
    expect(screen.getByText('Spor')).toBeTruthy();
  });

  it('düzenlemeden vazgeçince değişiklik yapılmaz', async () => {
    await renderLoaded();
    await addViaForm('Spor');
    await fireEvent.press(screen.getByText('Düzenle'));
    await fireEvent.changeText(screen.getByLabelText('Görev başlığını düzenle'), 'Başka');
    await fireEvent.press(screen.getByText('Vazgeç'));
    expect(screen.getByText('Spor')).toBeTruthy();
  });

  it('"Odağa başla" görevi zamanlayıcıya gönderir; tamamlanmış görevde kısayol yok', async () => {
    const navigation: AppNavigation = {
      focusTaskId: null,
      openFocus: jest.fn(),
      clearFocusRequest: jest.fn(),
    };
    await renderStored(
      [
        { id: 'a', title: 'Kitap oku', done: false },
        { id: 'b', title: 'Bitmiş iş', done: true },
      ],
      navigation,
    );

    await fireEvent.press(screen.getByLabelText('Kitap oku için odağa başla'));
    expect(navigation.openFocus).toHaveBeenCalledWith('a');
    expect(screen.queryByLabelText('Bitmiş iş için odağa başla')).toBeNull();
  });

  it('sekme gezinmesi yoksa (tek ekran) kısayolu göstermez', async () => {
    await renderStored([{ id: 'a', title: 'Kitap oku', done: false }]);
    expect(screen.queryByText('▶ Odağa başla')).toBeNull();
  });

  it('görev başına toplam odak süresini oturum kayıtlarından gösterir', async () => {
    mockSessions.push(
      { taskId: 'a', durationMs: 25 * MIN },
      { taskId: 'a', durationMs: 65 * MIN },
      { taskId: 'b', durationMs: 10 * MIN },
    );
    await renderStored([
      { id: 'a', title: 'Kitap oku', done: false },
      { id: 'b', title: 'Rapor yaz', done: true },
      { id: 'c', title: 'Henüz odak yok', done: false },
    ]);

    expect(screen.getByText('⏱ Toplam odak: 1 sa 30 dk')).toBeTruthy();
    expect(screen.getByText('⏱ Toplam odak: 10 dk')).toBeTruthy();
    expect(screen.getAllByText(/Toplam odak/)).toHaveLength(2);
  });
});
