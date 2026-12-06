import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { AppState, Pressable, Text, type AppStateStatus } from 'react-native';

import type { Task } from '../../shared/task';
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

beforeEach(() => {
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

function renderScreen(screenTasks: readonly Task[] = tasks) {
  return render(
    <FocusTimerProvider>
      <TimerScreen tasks={screenTasks} />
    </FocusTimerProvider>,
  );
}

/** App.tsx gibi: yalnızca aktif sekmeyi çizer, diğerini kapatır. */
function TabHarness() {
  const [showTimer, setShowTimer] = useState(true);
  return (
    <>
      {showTimer ? <TimerScreen tasks={tasks} /> : <Text>Başka sekme</Text>}
      <Pressable accessibilityRole="button" onPress={() => setShowTimer((value) => !value)}>
        <Text>Sekme değiştir</Text>
      </Pressable>
    </>
  );
}

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('TimerScreen', () => {
  it('varsayılan 25 dakika ve yalnızca açık görevleri gösterir', async () => {
    await renderScreen();
    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByText('Rapor yaz')).toBeTruthy();
    expect(screen.queryByText('Bitmiş iş')).toBeNull();
  });

  it('geçersiz süreyi reddeder ve uyarı gösterir', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '121');
    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Süre 1–120 dakika arasında olmalı.')).toBeTruthy();
    expect(scheduleTimerEnd).not.toHaveBeenCalled();
  });

  it('açık görev yoksa odak başlatılamaz', async () => {
    await renderScreen([]);
    expect(screen.getByText('Açık görev yok.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Başlat'));
    expect(screen.getByText('Önce bir görev seç.')).toBeTruthy();
  });

  it('başlat, duraklat, devam ve bitişte oturumu seçilen göreve ekler', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByText('Kitap oku'));
    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '2');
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

  it('odak bitince mola başlatılır, mola bitince yeni oturuma dönülür', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '1');
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(MIN);

    await fireEvent.press(screen.getByText('Mola başlat (5 dk)'));
    expect(screen.getByText('Mola')).toBeTruthy();
    expect(scheduleTimerEnd).toHaveBeenLastCalledWith(expect.any(Number), 'break');

    await advance(5 * MIN);
    expect(screen.getByText('Mola bitti')).toBeTruthy();
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();

    await fireEvent.press(screen.getByText('Yeni oturum'));
    expect(screen.getByText('Başlat')).toBeTruthy();
  });

  it('sekme değişip ekran kapanınca sayaç ve oturumlar korunur', async () => {
    await render(
      <FocusTimerProvider>
        <TabHarness />
      </FocusTimerProvider>,
    );
    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '1');
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(MIN);
    expect(screen.getByText('Tamamlanan oturum: 1')).toBeTruthy();

    await fireEvent.press(screen.getByText('Yeni oturum'));
    await fireEvent.changeText(screen.getByLabelText('Süre (dakika)'), '25');
    await fireEvent.press(screen.getByText('Başlat'));
    await advance(5 * MIN);

    // Odak ekranı kapanır (Görevler sekmesine geçiş gibi), arada süre akmaya devam eder.
    const cancelsBefore = jest.mocked(cancelTimerEnd).mock.calls.length;
    await fireEvent.press(screen.getByText('Sekme değiştir'));
    expect(screen.queryByText('Odak zamanlayıcı')).toBeNull();
    await advance(5 * MIN);

    await fireEvent.press(screen.getByText('Sekme değiştir'));
    expect(screen.getByText('15:00')).toBeTruthy();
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
});
