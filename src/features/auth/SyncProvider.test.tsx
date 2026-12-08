import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { type AuthUser } from './authLogic';
import { AuthScreen } from './AuthScreen';
import { type AuthGateway } from './authService';
import { fromFirestoreHabit, fromFirestoreSession, fromFirestoreTask } from './syncDataLogic';
import { type SyncOperation } from './syncLogic';
import { SyncProvider } from './SyncProvider';
import { type SyncCollectionSubscriber, type UserCollectionsHandlers } from './syncRealtime';
import { createMemorySyncStorage, type SyncTransport } from './syncService';
import { HabitsScreen } from '../habits/HabitsScreen';
import { TasksScreen } from '../tasks/TasksScreen';
import { FocusTimerProvider } from '../timer/FocusTimerProvider';
import { TimerScreen } from '../timer/TimerScreen';

jest.mock('../timer/notifications', () => ({
  scheduleTimerEnd: jest.fn(() => Promise.resolve(null)),
  cancelTimerEnd: jest.fn(() => Promise.resolve()),
}));

type InMemoryFirestoreHub = {
  docsByPath: Map<string, Record<string, unknown>>;
  setOffline: (nextOffline: boolean) => void;
  transport: SyncTransport;
  subscribeCollections: SyncCollectionSubscriber;
};

function collectUserSnapshot(docsByPath: Map<string, Record<string, unknown>>, uid: string) {
  const tasks = [];
  const habits = [];
  const sessions = [];
  const prefix = `users/${uid}/`;

  for (const [docPath, data] of docsByPath.entries()) {
    if (!docPath.startsWith(prefix)) continue;
    const [, , col, docId] = docPath.split('/');
    if (col === 'tasks') {
      const parsed = fromFirestoreTask(docId, data);
      if (parsed) tasks.push(parsed);
    } else if (col === 'habits') {
      const parsed = fromFirestoreHabit(docId, data);
      if (parsed) habits.push(parsed);
    } else if (col === 'sessions') {
      const parsed = fromFirestoreSession(docId, data);
      if (parsed) sessions.push(parsed);
    }
  }
  return { tasks, habits, sessions };
}

/**
 * İki farklı cihazın aynı Firestore users/{uid}/... ağaçlarına yazıp gerçek zamanlı
 * onSnapshot olayları almasını simüle eden test merkezi (FR-06).
 */
function createInMemoryCloudHub(): InMemoryFirestoreHub {
  const docsByPath = new Map<string, Record<string, unknown>>();
  const activeListeners = new Map<string, Set<UserCollectionsHandlers>>();
  let offline = false;

  const notifyUid = (uid: string) => {
    const listeners = activeListeners.get(uid);
    if (!listeners) {
      return;
    }
    const { tasks, habits, sessions } = collectUserSnapshot(docsByPath, uid);
    for (const handler of listeners) {
      handler.onTasks(tasks);
      handler.onHabits(habits);
      handler.onSessions(sessions);
    }
  };

  return {
    docsByPath,
    setOffline: (nextOffline) => {
      offline = nextOffline;
    },
    transport: {
      applyOperation: async (op: SyncOperation) => {
        if (offline) {
          throw { code: 'unavailable' };
        }
        if (op.type === 'delete') {
          docsByPath.delete(op.path);
        } else {
          docsByPath.set(op.path, { ...(op.payload ?? {}) });
        }
        notifyUid(op.uid);
      },
    },
    subscribeCollections: (uid, handlers) => {
      let setForUid = activeListeners.get(uid);
      if (!setForUid) {
        setForUid = new Set();
        activeListeners.set(uid, setForUid);
      }
      setForUid.add(handlers);
      notifyUid(uid);
      return () => {
        setForUid.delete(handlers);
      };
    },
  };
}

function createFakeAuthGateway(initialUser: AuthUser | null = null) {
  let currentUser = initialUser;
  const listeners = new Set<(user: AuthUser | null) => void>();

  const emit = (user: AuthUser | null) => {
    currentUser = user;
    for (const listener of listeners) {
      listener(user);
    }
  };

  const gateway: AuthGateway = {
    subscribe: (onChange) => {
      listeners.add(onChange);
      onChange(currentUser);
      return () => {
        listeners.delete(onChange);
      };
    },
    signIn: async (email) => {
      const user = { uid: `uid-${email}`, email, emailVerified: true };
      emit(user);
      return user;
    },
    register: async (email) => {
      const user = { uid: `uid-${email}`, email, emailVerified: false };
      emit(user);
      return user;
    },
    signOut: async () => {
      emit(null);
    },
    sendPasswordReset: async () => undefined,
    resendVerification: async () => true,
    deleteAccount: async () => {
      emit(null);
    },
  };

  return { gateway, emit };
}

describe('SyncProvider entegrasyonu (FR-06)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('giriş yapılmadan yerel görev, alışkanlık ve oturum akışı Firestore çağrısı olmadan çalışır', async () => {
    const hub = createInMemoryCloudHub();
    const { gateway } = createFakeAuthGateway(null);
    const applySpy = jest.spyOn(hub.transport, 'applyOperation');

    await render(
      <SyncProvider
        authGateway={gateway}
        storage={createMemorySyncStorage()}
        transport={hub.transport}
        subscribeCollections={hub.subscribeCollections}
      >
        <FocusTimerProvider>
          <TasksScreen />
          <HabitsScreen now={() => new Date(2026, 11, 6, 12, 0)} />
          <AuthScreen gateway={gateway} />
        </FocusTimerProvider>
      </SyncProvider>
    );

    // İlk (soğuk) CI koşusunda ekranın açılması varsayılan 1 sn'yi aşabiliyor.
    await screen.findByText(/Henüz görev yok/, {}, { timeout: 10_000 });
    await fireEvent.changeText(screen.getByLabelText('Yeni görev başlığı'), 'Yerel görev');
    await fireEvent.press(screen.getAllByText('Ekle')[0]);
    expect(await screen.findByText('Yerel görev')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Yerel su iç');
    await fireEvent.press(screen.getAllByText('Ekle')[1]);
    expect(await screen.findByText('Yerel su iç')).toBeTruthy();

    expect(applySpy).not.toHaveBeenCalled();
    expect(hub.docsByPath.size).toBe(0);
    expect(screen.queryByTestId('sync-status-banner')).toBeNull();
  });

  it('kayıt → görev/alışkanlık ekle → başka cihazda gör ve çıkış sonrası gizlilik akışını doğrular', async () => {
    const hub = createInMemoryCloudHub();
    const deviceAAuth = createFakeAuthGateway(null);
    const fixedNow = () => new Date(2026, 11, 6, 12, 0);

    // 1. Cihaz A: Kayıt ol -> görev ekle -> alışkanlık işaretle
    const screenA = await render(
      <SyncProvider
        authGateway={deviceAAuth.gateway}
        storage={createMemorySyncStorage()}
        transport={hub.transport}
        subscribeCollections={hub.subscribeCollections}
      >
        <AuthScreen gateway={deviceAAuth.gateway} />
        <TasksScreen />
        <HabitsScreen now={fixedNow} />
      </SyncProvider>
    );

    await fireEvent.press(screen.getByText('Kayıt Ol'));
    await fireEvent.changeText(screen.getByLabelText('E-posta'), 'enes@focusflow.app');
    await fireEvent.changeText(screen.getByLabelText('Parola'), 'Guclu1234!');
    await fireEvent.press(screen.getByText('Hesap Oluştur'));

    await waitFor(() => {
      expect(screen.getByText('Eşitlendi')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByLabelText('Yeni görev başlığı'), 'Bulut görevi');
    await fireEvent.press(screen.getAllByText('Ekle')[0]);
    expect(screen.getByText('Bulut görevi')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Bulut su');
    await fireEvent.press(screen.getAllByText('Ekle')[1]);
    await fireEvent.press(screen.getByLabelText('Bulut su bugün yapıldı'));
    expect(screen.getByText('Seri: 1 gün')).toBeTruthy();

    await waitFor(() => {
      const keys = [...hub.docsByPath.keys()];
      expect(keys.some((k) => k.startsWith('users/uid-enes@focusflow.app/tasks/'))).toBe(true);
      expect(keys.some((k) => k.startsWith('users/uid-enes@focusflow.app/habits/'))).toBe(true);
    });

    await screenA.unmount();

    // 2. Cihaz B: Aynı kullanıcıyla giriş yapınca diğer cihazdaki tüm verileri görür
    await AsyncStorage.clear();
    const deviceBAuth = createFakeAuthGateway({
      uid: 'uid-enes@focusflow.app',
      email: 'enes@focusflow.app',
      emailVerified: true,
    });

    const screenB = await render(
      <SyncProvider
        authGateway={deviceBAuth.gateway}
        storage={createMemorySyncStorage()}
        transport={hub.transport}
        subscribeCollections={hub.subscribeCollections}
      >
        <TasksScreen />
        <HabitsScreen now={fixedNow} />
      </SyncProvider>
    );

    await waitFor(() => {
      expect(screenB.getByText('Bulut görevi')).toBeTruthy();
      expect(screenB.getByText('Bulut su')).toBeTruthy();
      expect(screenB.getByText('Seri: 1 gün')).toBeTruthy();
    });

    // Çıkış yapılınca kullanıcıya ait özel veriler ekrandan kalkar (T05)
    await fireEvent.press(screenB.getByText('Bulut görevi'));
    await act(async () => {
      await deviceBAuth.gateway.signOut();
    });

    await waitFor(() => {
      expect(screenB.queryByText('Bulut görevi')).toBeNull();
      expect(screenB.queryByText('Bulut su')).toBeNull();
      expect(screenB.getByText(/Henüz görev yok/)).toBeTruthy();
    });

    await screenB.unmount();
  });

  it('oturum tamamlanınca users/{uid}/sessions altına yazar ve başka cihazda gösterir', async () => {
    jest.useFakeTimers({ now: 1_700_000_000_000 });
    try {
      const hub = createInMemoryCloudHub();
      const deviceAAuth = createFakeAuthGateway({
        uid: 'uid-timer',
        email: 'timer@focusflow.app',
        emailVerified: true,
      });

      const screenA = await render(
        <SyncProvider
          authGateway={deviceAAuth.gateway}
          storage={createMemorySyncStorage()}
          transport={hub.transport}
          subscribeCollections={hub.subscribeCollections}
        >
          <FocusTimerProvider>
            <TimerScreen tasks={[{ id: 't-remote', title: 'Sunum hazırla', done: false }]} />
          </FocusTimerProvider>
        </SyncProvider>
      );

      await act(async () => {
        await Promise.resolve();
      });

      await fireEvent.press(screenA.getByText('Başlat'));
      await act(async () => {
        jest.advanceTimersByTime(25 * 60_000 + 250);
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(screenA.getByText('Tamamlanan oturum: 1')).toBeTruthy();
      expect(
        [...hub.docsByPath.keys()].some((k) => k.startsWith('users/uid-timer/sessions/'))
      ).toBe(true);
      await screenA.unmount();

      const deviceBAuth = createFakeAuthGateway({
        uid: 'uid-timer',
        email: 'timer@focusflow.app',
        emailVerified: true,
      });
      const screenB = await render(
        <SyncProvider
          authGateway={deviceBAuth.gateway}
          storage={createMemorySyncStorage()}
          transport={hub.transport}
          subscribeCollections={hub.subscribeCollections}
        >
          <FocusTimerProvider>
            <TimerScreen tasks={[{ id: 't-remote', title: 'Sunum hazırla', done: false }]} />
          </FocusTimerProvider>
        </SyncProvider>
      );
      await act(async () => {
        await Promise.resolve();
      });
      expect(screenB.getByText('Tamamlanan oturum: 1')).toBeTruthy();
      await screenB.unmount();
    } finally {
      jest.useRealTimers();
    }
  });

  it('çevrimdışı hata durumda uyarı bannerı gösterir ve Tekrar Dene ile eşitler', async () => {
    const hub = createInMemoryCloudHub();
    hub.setOffline(true);
    const { gateway } = createFakeAuthGateway({
      uid: 'uid-offline',
      email: 'offline@focusflow.app',
      emailVerified: true,
    });

    await render(
      <SyncProvider
        authGateway={gateway}
        storage={createMemorySyncStorage()}
        transport={hub.transport}
        subscribeCollections={hub.subscribeCollections}
      >
        <AuthScreen gateway={gateway} />
        <TasksScreen />
      </SyncProvider>
    );

    await screen.findByText(/Henüz görev yok/);
    await fireEvent.changeText(screen.getByLabelText('Yeni görev başlığı'), 'Çevrimdışı görev');
    await fireEvent.press(screen.getByText('Ekle'));

    expect(screen.getByText('Çevrimdışı görev')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByText('Eşitleme hatası · 1 bekliyor').length).toBeGreaterThanOrEqual(1);
    });

    hub.setOffline(false);
    await fireEvent.press(screen.getAllByTestId('sync-retry-button')[0]);

    await waitFor(() => {
      expect(screen.getByText('Eşitlendi')).toBeTruthy();
    });
  });
});
