import type { Firestore } from 'firebase/firestore';

import {
  chunkItems,
  collectUserDocumentRefs,
  deleteUserFirestoreData,
  FIRESTORE_BATCH_LIMIT,
} from './accountDeletion';

const mockCollection = jest.fn();
const mockDoc = jest.fn();
const mockGetDocs = jest.fn();
const mockWriteBatch = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: (...args: unknown[]) => mockCollection(...args),
  doc: (...args: unknown[]) => mockDoc(...args),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  writeBatch: (...args: unknown[]) => mockWriteBatch(...args),
}));

describe('accountDeletion (FR-08)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('chunkItems öğeleri belirtilen boyutta parçalara böler', () => {
    expect(chunkItems([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkItems([], 10)).toEqual([]);
    expect(() => chunkItems([1], 0)).toThrow('sıfırdan büyük');
  });

  it('boş kullanıcı kimliğini reddeder', async () => {
    const fakeDb = {} as Firestore;
    await expect(collectUserDocumentRefs(fakeDb, '  ')).rejects.toThrow('boş olamaz');
  });

  it('alt koleksiyonları aşağıdan yukarıya toplar ve toplu siler', async () => {
    const fakeDb = {} as Firestore;
    mockCollection.mockImplementation((_db: unknown, ...segments: string[]) => segments.join('/'));
    mockDoc.mockImplementation((_db: unknown, ...segments: string[]) => ({
      path: segments.join('/'),
    }));

    mockGetDocs.mockImplementation(async (colPath: string) => {
      if (colPath === 'users/u1/habits') {
        return { docs: [{ id: 'h1', ref: { path: 'users/u1/habits/h1' } }] };
      }
      if (colPath === 'users/u1/habits/h1/checks') {
        return { docs: [{ id: '2026-12-03', ref: { path: 'users/u1/habits/h1/checks/2026-12-03' } }] };
      }
      if (colPath === 'users/u1/tasks') {
        return { docs: [{ id: 't1', ref: { path: 'users/u1/tasks/t1' } }] };
      }
      if (colPath === 'users/u1/sessions') {
        return { docs: [{ id: 's1', ref: { path: 'users/u1/sessions/s1' } }] };
      }
      return { docs: [] };
    });

    const deletedPaths: string[] = [];
    const mockCommit = jest.fn(async () => undefined);
    mockWriteBatch.mockReturnValue({
      delete: (ref: { path: string }) => {
        deletedPaths.push(ref.path);
      },
      commit: mockCommit,
    });

    const count = await deleteUserFirestoreData(fakeDb, 'u1');

    expect(count).toBe(5);
    expect(mockCommit).toHaveBeenCalledTimes(1);
    expect(deletedPaths).toEqual([
      'users/u1/habits/h1/checks/2026-12-03',
      'users/u1/habits/h1',
      'users/u1/tasks/t1',
      'users/u1/sessions/s1',
      'users/u1',
    ]);
  });

  it('450 sınırını aşan belgeleri birden çok batch ile siler', async () => {
    const fakeDb = {} as Firestore;
    mockCollection.mockImplementation((_db: unknown, ...segments: string[]) => segments.join('/'));
    mockDoc.mockImplementation((_db: unknown, ...segments: string[]) => ({
      path: segments.join('/'),
    }));

    const manyTasks = Array.from({ length: FIRESTORE_BATCH_LIMIT + 10 }, (_, index) => ({
      id: `t-${index}`,
      ref: { path: `users/u2/tasks/t-${index}` },
    }));

    mockGetDocs.mockImplementation(async (colPath: string) => {
      if (colPath === 'users/u2/tasks') {
        return { docs: manyTasks };
      }
      return { docs: [] };
    });

    const mockCommit = jest.fn(async () => undefined);
    mockWriteBatch.mockImplementation(() => ({
      delete: jest.fn(),
      commit: mockCommit,
    }));

    const count = await deleteUserFirestoreData(fakeDb, 'u2');
    expect(count).toBe(FIRESTORE_BATCH_LIMIT + 11);
    expect(mockCommit).toHaveBeenCalledTimes(2);
  });
});
