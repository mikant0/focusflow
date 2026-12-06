import type { Firestore } from 'firebase/firestore';

import { createFirestoreCollectionSubscriber } from './syncRealtime';

const mockCollection = jest.fn();
const mockOnSnapshot = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: (...args: unknown[]) => mockCollection(...args),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
}));

jest.mock('../../shared/firebase', () => ({
  auth: { currentUser: null },
  db: {},
}));

describe('syncRealtime (FR-06)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('boş uid için Firestore dinleyicisi açmaz', () => {
    const subscriber = createFirestoreCollectionSubscriber({} as Firestore);
    const unsub = subscriber('   ', {
      onTasks: jest.fn(),
      onHabits: jest.fn(),
      onSessions: jest.fn(),
    });
    unsub();
    expect(mockOnSnapshot).not.toHaveBeenCalled();
  });

  it('tasks, habits ve sessions alt koleksiyonlarını dinler, veriyi dönüştürür ve kapatır', () => {
    const callbacks = new Map<string, (snap: { docs: { id: string; data: () => unknown }[] }) => void>();
    const errorCallbacks = new Map<string, (err: unknown) => void>();
    const unsubs = [jest.fn(), jest.fn(), jest.fn()];

    mockCollection.mockImplementation((_db: unknown, ...segments: string[]) => segments.join('/'));
    let subIndex = 0;
    mockOnSnapshot.mockImplementation((path: string, onNext, onErr) => {
      callbacks.set(path, onNext);
      errorCallbacks.set(path, onErr);
      const unsub = unsubs[subIndex];
      subIndex += 1;
      return unsub;
    });

    const onTasks = jest.fn();
    const onHabits = jest.fn();
    const onSessions = jest.fn();
    const onError = jest.fn();

    const subscriber = createFirestoreCollectionSubscriber({} as Firestore);
    const unsubAll = subscriber('u-sync', { onTasks, onHabits, onSessions, onError });

    expect(mockCollection).toHaveBeenCalledTimes(3);
    expect(callbacks.has('users/u-sync/tasks')).toBe(true);
    expect(callbacks.has('users/u-sync/habits')).toBe(true);
    expect(callbacks.has('users/u-sync/sessions')).toBe(true);

    callbacks.get('users/u-sync/tasks')?.({
      docs: [
        { id: 't1', data: () => ({ title: 'Görev 1', done: false }) },
        { id: 'bad', data: () => ({ done: false }) },
      ],
    });
    expect(onTasks).toHaveBeenCalledWith([
      {
        id: 't1',
        title: 'Görev 1',
        done: false,
        status: 'todo',
        priority: 'medium',
        category: '',
        dueDate: null,
      },
    ]);

    callbacks.get('users/u-sync/habits')?.({
      docs: [{ id: 'h1', data: () => ({ title: 'Su iç', completions: ['2026-12-05'] }) }],
    });
    expect(onHabits).toHaveBeenCalledWith([
      { id: 'h1', name: 'Su iç', completions: ['2026-12-05'] },
    ]);

    callbacks.get('users/u-sync/sessions')?.({
      docs: [
        {
          id: 's1',
          data: () => ({ taskId: 't1', startedAt: 100, endedAt: 200, durationMs: 100 }),
        },
      ],
    });
    expect(onSessions).toHaveBeenCalledWith([
      { id: 's1', taskId: 't1', startedAt: 100, endedAt: 200, durationMs: 100 },
    ]);

    errorCallbacks.get('users/u-sync/tasks')?.({ code: 'unavailable' });
    expect(onError).toHaveBeenCalledWith({ code: 'unavailable' });

    unsubAll();
    for (const fn of unsubs) {
      expect(fn).toHaveBeenCalledTimes(1);
    }
  });
});
