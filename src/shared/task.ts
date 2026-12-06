/**
 * Ortak görev modeli (Esra + İlker anlaşması).
 * Değiştirmeden önce iki tarafa da haber verin: görevler (FR-02) ve odak (FR-04) modülleri bunu kullanır.
 */
export type Task = {
  id: string;
  title: string;
  done: boolean;
};
