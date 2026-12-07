import { createSyncOperation } from './syncLogic';
import {
  diffById,
  fromFirestoreHabit,
  fromFirestoreSession,
  fromFirestoreTask,
  mergeSyncedCollection,
  toFirestoreHabitPayload,
  toFirestoreSessionPayload,
  toFirestoreTaskPayload,
} from './syncDataLogic';

describe('syncDataLogic (FR-06)', () => {
  it('görev payload dönüşümünü yapar ve geçersiz kayıtları eler', () => {
    const task = {
      id: 't1',
      title: 'Raporu yaz',
      done: false,
      status: 'doing' as const,
      priority: 'high' as const,
      category: 'Okul',
      dueDate: '2026-12-06',
    };

    const payload = toFirestoreTaskPayload(task);
    expect(payload).toEqual(task);
    expect(fromFirestoreTask('t1', payload)).toEqual(task);
    expect(fromFirestoreTask('  ', payload)).toBeNull();
    expect(fromFirestoreTask('t1', { done: false })).toBeNull();
  });

  it('alışkanlık payloadında Firestore kuralına uygun title alanını korur ve günleri sıralar', () => {
    const habit = {
      id: 'h1',
      name: '2 litre su iç',
      completions: ['2026-12-04', '2026-12-05'],
    };

    const payload = toFirestoreHabitPayload(habit);
    expect(payload).toEqual({
      id: 'h1',
      title: '2 litre su iç',
      name: '2 litre su iç',
      completions: ['2026-12-04', '2026-12-05'],
      note: '',
      weeklyTarget: 7,
      accent: 'teal',
    });

    expect(
      fromFirestoreHabit('h1', {
        title: '  Kitap oku  ',
        completions: ['2026-12-06', 'gecersiz', '2026-12-05', '2026-12-05'],
      })
    ).toEqual({
      id: 'h1',
      name: 'Kitap oku',
      completions: ['2026-12-05', '2026-12-06'],
    });

    expect(fromFirestoreHabit('h1', { completions: 'invalid' })).toBeNull();
    expect(fromFirestoreHabit('', { title: 'Su' })).toBeNull();
  });

  it('odak oturumu payload dönüşümünü ve geçersiz değer kontrolünü yapar', () => {
    const session = {
      id: 's1',
      taskId: 't1',
      startedAt: 1000,
      endedAt: 2000,
      durationMs: 1000,
    };

    const payload = toFirestoreSessionPayload(session);
    expect(payload).toEqual(session);
    expect(fromFirestoreSession('s1', payload)).toEqual(session);
    expect(fromFirestoreSession('s1', { ...payload, taskId: '' })).toBeNull();
    expect(fromFirestoreSession('  ', payload)).toBeNull();
    expect(fromFirestoreSession('s1', { ...payload, durationMs: -5 })).toBeNull();
  });

  it('diffById eklenen, güncellenen ve silinen kayıtları ayırır', () => {
    const unchanged = { id: 'a', value: 1 };
    const beforeUpdate = { id: 'b', value: 1 };
    const afterUpdate = { id: 'b', value: 2 };
    const removed = { id: 'c', value: 1 };
    const added = { id: 'd', value: 1 };

    const diff = diffById([unchanged, beforeUpdate, removed], [unchanged, afterUpdate, added]);
    expect(diff.upserts).toEqual([afterUpdate, added]);
    expect(diff.deletedIds).toEqual(['c']);
  });

  it('mergeSyncedCollection uzak kayıtları bekleyen kuyrukla birleştirip normalize eder', () => {
    const remote = [
      { id: 't1', title: 'Eski', done: false, status: 'todo' as const, priority: 'medium' as const, category: '', dueDate: null },
      { id: 't2', title: 'Silinecek', done: false, status: 'todo' as const, priority: 'medium' as const, category: '', dueDate: null },
    ];
    const queue = [
      createSyncOperation({
        uid: 'u1',
        collection: 'tasks',
        docId: 't1',
        type: 'upsert',
        payload: { title: 'Güncel', status: 'done', done: true },
        opId: 'op-1',
      }),
      createSyncOperation({
        uid: 'u1',
        collection: 'tasks',
        docId: 't2',
        type: 'delete',
        opId: 'op-2',
      }),
      createSyncOperation({
        uid: 'u1',
        collection: 'tasks',
        docId: 't3',
        type: 'upsert',
        payload: { done: false }, // title eksik olduğu için normalize aşamasında elenir
        opId: 'op-3',
      }),
    ];

    expect(mergeSyncedCollection(remote, queue, 'tasks', 'u1', fromFirestoreTask)).toEqual([
      {
        id: 't1',
        title: 'Güncel',
        done: true,
        status: 'done',
        priority: 'medium',
        category: '',
        dueDate: null,
      },
    ]);
  });
});

describe('alışkanlığın isteğe bağlı alanları', () => {
  it('not, haftalık hedef ve renk eşitlemede korunur', () => {
    const habit = {
      id: 'h1',
      name: 'Su iç',
      completions: [],
      note: '2 litre',
      weeklyTarget: 5,
      accent: 'sky' as const,
    };
    expect(fromFirestoreHabit('h1', toFirestoreHabitPayload(habit))).toEqual(habit);
  });

  it('varsayılan değerler modele eklenmez', () => {
    const habit = { id: 'h2', name: 'Yürü', completions: [] };
    expect(fromFirestoreHabit('h2', toFirestoreHabitPayload(habit))).toEqual(habit);
  });
});

