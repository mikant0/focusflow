/**
 * Giriş yapılmamışken tamamlanan odak oturumlarını cihazda saklar (FR-04).
 *
 * Giriş yapılmışsa oturumlar users/{uid}/sessions altında Firestore'dan gelir (FR-06);
 * bu dosya yalnızca giriş yokken, uygulama kapanıp açılınca oturumların kaybolmaması içindir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { addSession, type FocusSession } from './sessions';

export const SESSIONS_STORAGE_KEY = 'focusflow/sessions/v1';

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isFocusSession(value: unknown): value is FocusSession {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.taskId === 'string' &&
    record.taskId.length > 0 &&
    isFiniteNumber(record.startedAt) &&
    isFiniteNumber(record.endedAt) &&
    isFiniteNumber(record.durationMs) &&
    record.durationMs > 0
  );
}

/**
 * Kayıtlı metni oturum listesine çevirir. Bozuk JSON ya da hatalı kayıtlar atlanır;
 * aynı ID iki kez kayıtlıysa yalnızca biri alınır.
 */
export function parseStoredSessions(raw: string | null): FocusSession[] {
  if (!raw) {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed
    .filter(isFocusSession)
    .map(({ id, taskId, startedAt, endedAt, durationMs }) => ({ id, taskId, startedAt, endedAt, durationMs }))
    .reduce<FocusSession[]>((list, session) => addSession(list, session), []);
}

/**
 * Cihazdan yüklenen oturumları bellekteki listeyle birleştirir.
 * Yükleme bitmeden tamamlanan bir oturum kaybolmaz, aynı oturum iki kez eklenmez.
 */
export function mergeSessions(
  stored: readonly FocusSession[],
  current: readonly FocusSession[],
): FocusSession[] {
  return current.reduce<FocusSession[]>((list, session) => addSession(list, session), [...stored]);
}

export async function loadSessions(): Promise<FocusSession[]> {
  return parseStoredSessions(await AsyncStorage.getItem(SESSIONS_STORAGE_KEY));
}

export async function saveSessions(sessions: readonly FocusSession[]): Promise<void> {
  await AsyncStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
}
