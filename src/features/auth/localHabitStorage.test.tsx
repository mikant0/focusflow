import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { HabitsScreen } from '../habits/HabitsScreen';
import { type AuthGateway } from './authService';
import { HABITS_STORAGE_KEY, mergeHabits, parseStoredHabits } from './localHabitStorage';
import { SyncProvider } from './SyncProvider';

const signedOut: AuthGateway = {
  subscribe: (onChange) => {
    onChange(null);
    return () => undefined;
  },
  signIn: jest.fn(),
  register: jest.fn(),
  signOut: jest.fn(),
  sendPasswordReset: jest.fn(),
  resendVerification: jest.fn(),
  deleteAccount: jest.fn(),
};

const app = () => (
  <SyncProvider authGateway={signedOut}>
    <HabitsScreen />
  </SyncProvider>
);

describe('yerel alışkanlık kalıcılığı', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('giriş yapılmadan eklenen alışkanlık uygulama yeniden açılınca durur', async () => {
    const first = await render(app());
    await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Kitap oku');
    await fireEvent.press(screen.getByText('Ekle'));
    await waitFor(async () => {
      expect(await AsyncStorage.getItem(HABITS_STORAGE_KEY)).toContain('Kitap oku');
    });
    await first.unmount();

    await render(app());
    expect(await screen.findByText('Kitap oku')).toBeTruthy();
  });

  it('bozuk ya da eksik kayıtları atlar', () => {
    expect(parseStoredHabits(null)).toEqual([]);
    expect(parseStoredHabits('{bozuk')).toEqual([]);
    expect(parseStoredHabits('{"a":1}')).toEqual([]);
    expect(parseStoredHabits('[null,{"name":"kimliksiz"},{"id":"h1","name":"Su","completions":[]}]')).toEqual([
      { id: 'h1', name: 'Su', completions: [] },
    ]);
  });

  it('birleştirirken bellekteki güncel kaydı korur', () => {
    const old = { id: 'h1', name: 'Eski', completions: [] };
    const current = { id: 'h1', name: 'Yeni', completions: [] };
    expect(mergeHabits([old], [current])).toEqual([current]);
  });
});
