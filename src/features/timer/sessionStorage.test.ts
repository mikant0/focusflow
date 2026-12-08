import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FocusSession } from './sessions';
import {
  SESSIONS_STORAGE_KEY,
  loadSessions,
  mergeSessions,
  parseStoredSessions,
  saveSessions,
} from './sessionStorage';

const MIN = 60_000;

function session(id: string, taskId = 'task-1'): FocusSession {
  return { id, taskId, startedAt: 1_000, endedAt: 1_000 + 25 * MIN, durationMs: 25 * MIN };
}

afterEach(async () => {
  await AsyncStorage.clear();
});

describe('parseStoredSessions', () => {
  it('boş, bozuk ya da dizi olmayan kayıtta boş liste döner', () => {
    expect(parseStoredSessions(null)).toEqual([]);
    expect(parseStoredSessions('')).toEqual([]);
    expect(parseStoredSessions('{bozuk')).toEqual([]);
    expect(parseStoredSessions('{"id":"s1"}')).toEqual([]);
  });

  it('hatalı kayıtları atlar, fazladan alanları almaz', () => {
    const raw = JSON.stringify([
      { ...session('s1'), extra: 'alan' },
      { id: 's2', taskId: '', startedAt: 1, endedAt: 2, durationMs: 1 },
      { id: 's3', taskId: 'task-1', startedAt: 1, endedAt: 2, durationMs: 0 },
      { id: 's4', taskId: 'task-1', startedAt: 'dün', endedAt: 2, durationMs: 1 },
      null,
      'metin',
    ]);
    expect(parseStoredSessions(raw)).toEqual([session('s1')]);
  });

  it('T07 · aynı oturum kayıtta iki kez geçse de bir kez alınır', () => {
    const raw = JSON.stringify([session('s1'), session('s1'), session('s2')]);
    expect(parseStoredSessions(raw).map((item) => item.id)).toEqual(['s1', 's2']);
  });
});

describe('mergeSessions', () => {
  it('yükleme sırasında tamamlanan oturumu korur, aynı oturumu iki kez eklemez', () => {
    const merged = mergeSessions([session('s1'), session('s2')], [session('s2'), session('s3')]);
    expect(merged.map((item) => item.id)).toEqual(['s1', 's2', 's3']);
  });
});

describe('cihaz kaydı', () => {
  it('kaydedilen oturumlar geri yüklenir', async () => {
    await saveSessions([session('s1'), session('s2', 'task-2')]);
    expect(JSON.parse((await AsyncStorage.getItem(SESSIONS_STORAGE_KEY)) ?? '[]')).toHaveLength(2);
    await expect(loadSessions()).resolves.toEqual([session('s1'), session('s2', 'task-2')]);
  });

  it('hiç kayıt yoksa boş liste yüklenir', async () => {
    await expect(loadSessions()).resolves.toEqual([]);
  });
});
