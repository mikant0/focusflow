import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { FocusSession } from './sessions';
import { SESSIONS_STORAGE_KEY } from './sessionStorage';
import { useFocusTimer } from './useFocusTimer';

jest.mock('./notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve(null)),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

type MockSync = { uid: string; sessions: FocusSession[]; pushSession: jest.Mock } | null;
let mockSync: MockSync = null;

jest.mock('../auth/SyncProvider', () => ({
  useOptionalSync: () => mockSync,
}));

const MIN = 60_000;

async function storedSessions(): Promise<FocusSession[]> {
  return JSON.parse((await AsyncStorage.getItem(SESSIONS_STORAGE_KEY)) ?? '[]') as FocusSession[];
}

beforeEach(async () => {
  mockSync = null;
  jest.useFakeTimers({ now: 1_700_000_000_000 });
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('oturumların cihazda saklanması (FR-04)', () => {
  it('giriş yokken tamamlanan oturum uygulama yeniden açılınca geri gelir', async () => {
    const first = await renderHook(() => useFocusTimer());
    await act(async () => {
      first.result.current.start('focus', 'task-1', 1);
    });
    await act(async () => {
      jest.advanceTimersByTime(MIN);
    });
    expect(first.result.current.sessions).toHaveLength(1);
    const finishedId = first.result.current.sessions[0].id;
    await waitFor(async () => expect(await storedSessions()).toHaveLength(1));
    await first.unmount();

    // Uygulama kapanıp açıldı: bellekteki durum yok, oturum cihazdan yüklenir.
    const second = await renderHook(() => useFocusTimer());
    await waitFor(() => expect(second.result.current.sessions).toHaveLength(1));
    expect(second.result.current.sessions[0]).toMatchObject({ id: finishedId, taskId: 'task-1', durationMs: MIN });
  });

  it('iptal edilen oturum cihaza da yazılmaz', async () => {
    const hook = await renderHook(() => useFocusTimer());
    await act(async () => {
      hook.result.current.start('focus', 'task-1', 1);
    });
    await act(async () => {
      jest.advanceTimersByTime(30_000);
      hook.result.current.cancel();
    });
    await act(async () => {
      jest.advanceTimersByTime(MIN);
    });
    expect(hook.result.current.sessions).toHaveLength(0);
    expect(await storedSessions()).toEqual([]);
  });

  it('giriş yapılınca cihazda kalan oturumlar hesaba bir kez aktarılır ve cihazdan silinir', async () => {
    const stored: FocusSession = {
      id: 's-eski',
      taskId: 'task-1',
      startedAt: 1,
      endedAt: 1 + 25 * MIN,
      durationMs: 25 * MIN,
    };
    await AsyncStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify([stored, stored]));
    const pushSession = jest.fn();
    mockSync = { uid: 'u1', sessions: [], pushSession };

    await renderHook(() => useFocusTimer());

    await waitFor(() => expect(pushSession).toHaveBeenCalledWith(stored));
    expect(pushSession).toHaveBeenCalledTimes(1);
    await waitFor(async () => expect(await storedSessions()).toEqual([]));
  });
});
