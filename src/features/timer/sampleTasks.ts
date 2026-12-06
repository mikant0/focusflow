import type { Task } from '../../shared/task';

/**
 * Görevler ekranı (FR-02, Esra) hazır olana kadar kullanılan örnek görevler.
 * Görev modülü birleşince bunun yerine gerçek görev listesi verilecek.
 */
export const SAMPLE_TASKS: readonly Task[] = [
  { id: 'sample-1', title: 'Rapor taslağını yaz', done: false },
  { id: 'sample-2', title: 'Matematik konu tekrarı', done: false },
  { id: 'sample-3', title: 'E-postaları yanıtla', done: true },
];
