import * as Notifications from 'expo-notifications';

import { cancelTimerEnd, scheduleTimerEnd } from './notifications';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notif-1')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const mocked = jest.mocked(Notifications);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('bitiş bildirimi', () => {
  it('izin varsa bitiş zamanına bildirim planlar', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: true } as never);
    await expect(scheduleTimerEnd(123_000, 'focus')).resolves.toBe('notif-1');
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ title: 'Odak oturumu bitti' }),
        trigger: expect.objectContaining({ type: 'date', date: 123_000 }),
      }),
    );
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('izin yoksa ister; reddedilirse bildirim planlamaz', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    mocked.requestPermissionsAsync.mockResolvedValue({ granted: false } as never);
    await expect(scheduleTimerEnd(1, 'break')).resolves.toBeNull();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('mola bildirimi farklı başlık kullanır', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false } as never);
    mocked.requestPermissionsAsync.mockResolvedValue({ granted: true } as never);
    await scheduleTimerEnd(1, 'break');
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({ content: expect.objectContaining({ title: 'Mola bitti' }) }),
    );
  });

  it('platform hata verirse zamanlayıcıyı bozmadan null döner', async () => {
    mocked.getPermissionsAsync.mockRejectedValue(new Error('desteklenmiyor'));
    await expect(scheduleTimerEnd(1, 'focus')).resolves.toBeNull();
  });

  it('planlanmış bildirimi iptal eder; kimlik yoksa ya da hata olursa sessiz geçer', async () => {
    await cancelTimerEnd('notif-1');
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-1');

    mocked.cancelScheduledNotificationAsync.mockClear();
    await cancelTimerEnd(null);
    expect(mocked.cancelScheduledNotificationAsync).not.toHaveBeenCalled();

    mocked.cancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('yok'));
    await expect(cancelTimerEnd('eski')).resolves.toBeUndefined();
  });
});
