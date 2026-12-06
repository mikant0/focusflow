/**
 * Oturum bitişi için yerel bildirim (FR-03 "bitişte bildirim").
 *
 * Bildirim, oturum başlarken bitiş zamanına (endsAt) planlanır; uygulama arka planda
 * ya da kapalıyken de işletim sistemi gösterir. Duraklat/iptal planlanmış bildirimi siler.
 * İzin verilmezse ya da platform desteklemezse zamanlayıcı bildirimsiz çalışmaya devam eder.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { TimerMode } from './timerLogic';

const CHANNEL_ID = 'focus-timer';

let setupDone = false;

async function ensureSetup(): Promise<boolean> {
  if (!setupDone) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      // Android 13+ izin penceresi, en az bir kanal olmadan çıkmaz.
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Odak zamanlayıcı',
        importance: AndroidImportance.HIGH,
      });
    }
    setupDone = true;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/** Bitiş anına bildirim planlar; planlanamazsa null döner. */
export async function scheduleTimerEnd(endsAt: number, mode: TimerMode): Promise<string | null> {
  try {
    if (!(await ensureSetup())) {
      return null;
    }
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: mode === 'focus' ? 'Odak oturumu bitti' : 'Mola bitti',
        body: mode === 'focus' ? 'Harika iş! Şimdi kısa bir mola ver.' : 'Yeni bir odak oturumuna hazırsın.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: endsAt,
        channelId: CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

/** Planlanmış bildirimi siler; kimlik yoksa bir şey yapmaz. */
export async function cancelTimerEnd(id: string | null): Promise<void> {
  if (!id) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Bildirim zaten gösterilmiş ya da silinmiş olabilir; zamanlayıcıyı etkilemez.
  }
}
