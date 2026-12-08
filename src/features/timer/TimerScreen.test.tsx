import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, type AppStateStatus } from 'react-native';

import { AppNavigationContext } from '../../shared/navigation';
import type { Task } from '../../shared/task';
import { TASKS_STORAGE_KEY } from '../tasks/taskStorage';
import { ThemeProvider } from '../../shared/ThemeProvider';
import { FocusTimerProvider, useFocusTimerContext } from './FocusTimerProvider';
import { cancelTimerEnd, scheduleTimerEnd } from './notifications';
import { TimerScreen } from './TimerScreen';

jest.mock('./notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve('notif-1')),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

const MIN = 60_000;
const tasks = [
  { id: 't1', title: 'Rapor yaz', done: false },
  { id: 't2', title: 'Kitap oku', done: false },
  { id: 't3', title: 'Bitmiş iş', done: true },
];

let appStateListener: ((state: AppStateStatus) => void) | undefined;

beforeEach(async () => {
  // Oturumlar artık cihazda saklanıyor; testler birbirinin kaydını görmesin.
  await AsyncStorage.clear();
  jest.useFakeTimers({ now: 1_700_000_000_000 });
  jest.clearAllMocks();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: AppStateStatus) => void;
    return { remove: jest.fn() } as never;
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function renderScreen(
  screenTasks: readonly Task[] = tasks,
  options?: { initialFocusMinutes?: number; initialBreakMinutes?: number },
) {
  return render(
    <FocusTimerProvider
      initialFocusMinutes={options?.initialFocusMinutes}
      initialBreakMinutes={options?.initialBreakMinutes}
    >
      <TimerScreen tasks={screenTasks} />
    </FocusTimerProvider>,
  );
}

/** App.tsx gibi: yalnızca aktif sekmeyi çizer, diğerini kapatır. */
function TabHarness() {
  const [showTimer, setShowTimer] = useState(true);
  return (
    <FocusTimerProvider initialFocusMinutes={1}>
      {showTimer ? <TimerScreen tasks={tasks} /> : <Text>Başka sekme</Text>}
      <Pressable accessibilityRole="button" onPress={() => setShowTimer((value) => !value)}>
        <Text>Sekme değiştir</Text>
      </Pressable>
    </FocusTimerProvider>
  );
}

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('TimerScreen', () => {
  it('varsayılan 25 dakika ve açılır görev menüsünde yalnızca açık görevleri gösterir', async () => {
    await renderScreen();
    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByText('Rapor yaz')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Görev seçimi'));
    expect(screen.getByText('Kitap oku')).toBeTruthy();
    expect(screen.queryByText('Bitmiş iş')).toBeNull();

    await fireEvent.press(screen.getByText('Kitap oku'));
    expect(screen.queryByText('Rapor yaz')).toBeNull();
  });

  it('Görevler ekranındaki "Odağa başla" kısayolundan gelince o görev seçili açılır', async () => {
    const clearFocusRequest = jest.fn();
    await render(
      <AppNavigationContext.Provider
        value={{ focusTaskId: 't2', openFocus: jest.fn(), clearFocusRequest }}
      >
        <FocusTimerProvider>
          <TimerScreen tasks={tasks} />
        </FocusTimerProvider>
      </AppNavigationContext.Provider>,
    );
    expect(screen.getByText('Kitap oku')).toBeTruthy();
    expect(screen.queryByText('Rapor yaz')).toBeNull();
    expect(clearFocusRequest).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Odak: Kitap oku')).toBeTruthy();
  });

  it('açık görev yoksa odak başlatılamaz', async () => {
    await renderScreen([]);
    expect(screen.getByText('Açık görev yok.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Önce bir görev seç.')).toBeTruthy();
  });

  it('başlat, duraklat, devam ve bitişte oturumu seçilen göreve ekler', async () => {
    await renderScreen(tasks, { initialFocusMinutes: 2 });
    await fireEvent.press(screen.getByLabelText('Görev seçimi'));
    await fireEvent.press(screen.getByText('Kitap oku'));
    await fireEvent.press(screen.getByText('Başlat'));

    expect(screen.getByText('Odak: Kitap oku')).toBeTruthy();
    expect(scheduleTimerEnd).toHaveBeenCalledWith(1_700_000_000_000 + 2 * MIN, 'focus');

    await advance(30_000);
    expect(screen.getByText('01:30')).toBeTruthy();

    await fireEvent.press(screen.getByText('Duraklat'));
    expect(cancelTimerEnd).toHaveBeenCalled();
    await advance(10 * MIN);
    expect(screen.getByText('01:30')).toBeTruthy();

    await fireEvent.press(screen.getByText('Devam'));
    await advance(90_000);

    expect(screen.getByText('Oturum tamamlandı')).toBeTruthy();
    expect(screen.getByText('Bu göreve toplam odak: 2 dk')).toBeTruthy();
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();
  });

  it('iptal edilen oturum kaydedilmez', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(5 * MIN);
    await fireEvent.press(screen.getByText('İptal'));

    expect(cancelTimerEnd).toHaveBeenCalled();
    expect(screen.getByText('Başlat')).toBeTruthy();
    expect(screen.getByText('Tamamlanan oturum: 0')).toBeTruthy();
  });

  it('arka plandan dönünce kalan süreyi bitiş zamanına göre günceller', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByText('Başlat'));

    // Arka planda zamanlayıcılar çalışmaz: saati ilerlet ama tick verme.
    await act(async () => {
      jest.setSystemTime(Date.now() + 10 * MIN);
      appStateListener?.('active');
    });
    expect(screen.getByText('15:00')).toBeTruthy();
  });

  it('odak bitince mola otomatik başlamaz, Başlat deyince başlar ve bitince yeni oturuma dönülür', async () => {
    await renderScreen(tasks, { initialFocusMinutes: 1, initialBreakMinutes: 10 });
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(MIN);

    const callsBeforeBreak = jest.mocked(scheduleTimerEnd).mock.calls.length;
    await fireEvent.press(screen.getByText('Mola başlat (10 dk)'));
    expect(screen.getByText('Mola')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getByText('01:00')).toBeTruthy();
    expect(screen.getByText('Odak Oturumu')).toBeTruthy();
    expect(scheduleTimerEnd).toHaveBeenCalledTimes(callsBeforeBreak);

    // Otomatik başlamadığı için zaman geçse de 10:00 sabit kalır
    await advance(5 * MIN);
    expect(screen.getByText('10:00')).toBeTruthy();

    await fireEvent.press(screen.getByText('Başlat'));
    expect(scheduleTimerEnd).toHaveBeenLastCalledWith(expect.any(Number), 'break');

    await advance(10 * MIN);
    expect(screen.getByText('Mola bitti')).toBeTruthy();
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();

    await fireEvent.press(screen.getByText('Yeni oturum'));
    expect(screen.getByText('Başlat')).toBeTruthy();
  });

  it('sekme değişip ekran kapanınca sayaç ve oturumlar korunur', async () => {
    await render(<TabHarness />);
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(MIN);
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();

    await fireEvent.press(screen.getByText('Yeni oturum'));
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(20_000);

    // Odak ekranı kapanır (Görevler sekmesine geçiş gibi), arada süre akmaya devam eder.
    const cancelsBefore = jest.mocked(cancelTimerEnd).mock.calls.length;
    await fireEvent.press(screen.getByText('Sekme değiştir'));
    expect(screen.queryByText('Odak zamanlayıcı')).toBeNull();
    await advance(20_000);

    await fireEvent.press(screen.getByText('Sekme değiştir'));
    expect(screen.getByText('00:20')).toBeTruthy();
    expect(screen.getByText('Duraklat')).toBeTruthy();
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();
    // Sekme değişimi planlanmış bildirimi silmez; bildirim ile uygulamadaki oturum tutarlı kalır.
    expect(cancelTimerEnd).toHaveBeenCalledTimes(cancelsBefore);
  });

  it('Provider olmadan kullanılırsa anlaşılır hata verir', async () => {
    function Orphan() {
      useFocusTimerContext();
      return null;
    }
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<Orphan />)).rejects.toThrow('FocusTimerProvider içinde kullanılmalı');
  });

  it('Tomato sıradaki mola, overlay görev menüsü ve hızlı mola geçişlerini gösterir', async () => {
    await render(
      <ThemeProvider initialMode="dark">
        <FocusTimerProvider initialFocusMinutes={50} initialBreakMinutes={10}>
          <TimerScreen tasks={tasks} />
        </FocusTimerProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText('50:00')).toBeTruthy();
    expect(screen.getByText('Sıradaki')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getByText('Kısa Mola')).toBeTruthy();

    // Açılır menü zamanlayıcıyı aşağı itmemek için absolute yerleşimde açılmalı
    await fireEvent.press(screen.getByLabelText('Görev seçimi'));
    const menu = screen.getByTestId('timer-task-dropdown-menu');
    expect(StyleSheet.flatten(menu.props.style)).toMatchObject({ position: 'absolute' });
    await fireEvent.press(screen.getByText('Kitap oku'));

    // Sağdaki atlama düğmesiyle doğrudan molaya geçip odağa dönebilmeli
    await fireEvent.press(screen.getByLabelText('Molaya geç'));
    expect(screen.getByText('Mola')).toBeTruthy();
    expect(screen.getByText('50:00')).toBeTruthy();
    expect(screen.getByText('Odak Oturumu')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Odağa dön'));
    expect(screen.getByText('Başlat')).toBeTruthy();
  });
});

describe('gerçek görev listesi (FR-04)', () => {
  it('görev verilmezse cihazda kayıtlı açık görevler listelenir', async () => {
    await AsyncStorage.setItem(
      TASKS_STORAGE_KEY,
      JSON.stringify([{ id: 'k1', title: 'Sunumu hazırla', done: false }]),
    );
    await render(
      <FocusTimerProvider>
        <TimerScreen />
      </FocusTimerProvider>,
    );
    expect(await screen.findByText('Sunumu hazırla')).toBeTruthy();
    await AsyncStorage.clear();
  });

  it('kayıtlı görev yoksa Görevler sekmesine yönlendirir', async () => {
    await AsyncStorage.clear();
    await render(
      <FocusTimerProvider>
        <TimerScreen />
      </FocusTimerProvider>,
    );
    expect(await screen.findByText('Görevler sekmesinden bir görev ekle.')).toBeTruthy();
  });

  it('gerçek görev seçilip odak bitince oturum o göreve yazılır ve uygulama yeniden açılınca kaybolmaz', async () => {
    await AsyncStorage.setItem(
      TASKS_STORAGE_KEY,
      JSON.stringify([
        { id: 'k1', title: 'Sunumu hazırla', done: false },
        { id: 'k2', title: 'Rapor oku', done: false },
      ]),
    );
    const app = () => (
      <FocusTimerProvider initialFocusMinutes={1}>
        <TimerScreen />
      </FocusTimerProvider>
    );

    const first = await render(app());
    await fireEvent.press(await screen.findByLabelText('Görev seçimi'));
    await fireEvent.press(screen.getByText('Rapor oku'));
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(MIN);

    expect(screen.getByText('Oturum tamamlandı')).toBeTruthy();
    expect(screen.getByText('Bu göreve toplam odak: 1 dk')).toBeTruthy();
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();
    await first.unmount();

    // Uygulama kapanıp yeniden açıldı: oturum cihazdan geri yüklenir.
    await render(app());
    expect(await screen.findByText('Tamamlanan oturum: 1')).toBeTruthy();
  });
});
