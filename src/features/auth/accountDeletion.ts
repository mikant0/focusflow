import {
  collection,
  doc,
  type DocumentReference,
  type Firestore,
  getDocs,
  writeBatch,
} from 'firebase/firestore';

export const FIRESTORE_BATCH_LIMIT = 450;

/** Diziyi Firestore writeBatch sınırına uygun parçalara böler. */
export function chunkItems<T>(items: readonly T[], size: number = FIRESTORE_BATCH_LIMIT): T[][] {
  if (size <= 0) {
    throw new Error('Parça boyutu sıfırdan büyük olmalıdır.');
  }
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/** Kullanıcıya ait tüm alt koleksiyon ve kök belge referanslarını aşağıdan yukarıya toplar. */
export async function collectUserDocumentRefs(
  dbInstance: Firestore,
  uid: string
): Promise<DocumentReference[]> {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    throw new Error('Kullanıcı kimliği boş olamaz.');
  }

  const refs: DocumentReference[] = [];
  const habitsSnapshot = await getDocs(collection(dbInstance, 'users', cleanUid, 'habits'));

  for (const habitDoc of habitsSnapshot.docs) {
    const checksSnapshot = await getDocs(
      collection(dbInstance, 'users', cleanUid, 'habits', habitDoc.id, 'checks')
    );
    for (const checkDoc of checksSnapshot.docs) {
      refs.push(checkDoc.ref);
    }
    refs.push(habitDoc.ref);
  }

  for (const colName of ['tasks', 'sessions'] as const) {
    const snapshot = await getDocs(collection(dbInstance, 'users', cleanUid, colName));
    for (const itemDoc of snapshot.docs) {
      refs.push(itemDoc.ref);
    }
  }

  refs.push(doc(dbInstance, 'users', cleanUid));
  return refs;
}

/**
 * Kullanıcının Firestore'daki tüm kayıtlarını (alt koleksiyonlar dahil) siler (FR-08, NFR-07).
 * Silinen belge sayısını döner; kişisel veri loglamaz.
 */
export async function deleteUserFirestoreData(
  dbInstance: Firestore,
  uid: string
): Promise<number> {
  const refs = await collectUserDocumentRefs(dbInstance, uid);
  const chunks = chunkItems(refs, FIRESTORE_BATCH_LIMIT);

  for (const group of chunks) {
    const batch = writeBatch(dbInstance);
    for (const ref of group) {
      batch.delete(ref);
    }
    await batch.commit();
  }

  return refs.length;
}
