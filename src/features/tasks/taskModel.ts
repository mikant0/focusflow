/**
 * Görev modeli ve saf iş mantığı (FR-02, issue #6).
 *
 * Ortak model (İlker'in zamanlayıcısıyla paylaşılır): id, title, done alanları aynen korunur.
 * Issue #6 için eklenen alanlar: status, priority, category, dueDate.
 * `done` her zaman `status === 'done'` ile aynıdır; zamanlayıcı yalnızca `done`a bakabilir.
 */
export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Yapılacak',
  doing: 'Yapılıyor',
  done: 'Yapıldı',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
};

export type Task = {
  id: string;
  title: string;
  done: boolean;
  status: TaskStatus;
  priority: TaskPriority;
  /** Boş olabilir. */
  category: string;
  /** "YYYY-AA-GG" biçiminde ya da tarih yoksa null. */
  dueDate: string | null;
};

/** Formdan gelen ham değerler (tarih kullanıcının yazdığı "GG.AA.YYYY" metnidir). */
export type TaskInput = {
  title: string;
  priority: TaskPriority;
  category: string;
  dueDate: string;
  status?: TaskStatus;
};

export const TITLE_MIN_LENGTH = 1;
export const TITLE_MAX_LENGTH = 100;
export const CATEGORY_MAX_LENGTH = 30;

type Invalid = { ok: false; error: string };
export type TitleValidation = { ok: true; title: string } | Invalid;
export type DateValidation = { ok: true; dueDate: string | null } | Invalid;
export type TaskResult = { ok: true; tasks: Task[] } | Invalid;

/** Emoji gibi çok parçalı karakterleri tek karakter sayar. */
function characterCount(text: string): number {
  return Array.from(text).length;
}

/** Başlığı baştaki/sondaki boşluklardan arındırıp 1-100 karakter kuralına göre doğrular. */
export function validateTitle(rawTitle: string): TitleValidation {
  const title = rawTitle.trim();
  const length = characterCount(title);
  if (length < TITLE_MIN_LENGTH) {
    return { ok: false, error: 'Başlık boş olamaz.' };
  }
  if (length > TITLE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Başlık en fazla ${TITLE_MAX_LENGTH} karakter olabilir (şu an ${length}).`,
    };
  }
  return { ok: true, title };
}

const DATE_PATTERN = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Kullanıcının yazdığı "GG.AA.YYYY" tarihini doğrular ve "YYYY-AA-GG" olarak döner.
 * Boş bırakılırsa tarih yok (null) kabul edilir. 31.02.2026 gibi olmayan tarihler reddedilir.
 */
export function parseDueDate(rawDate: string): DateValidation {
  const text = rawDate.trim();
  if (!text) {
    return { ok: true, dueDate: null };
  }
  const match = DATE_PATTERN.exec(text);
  if (!match) {
    return { ok: false, error: 'Tarih GG.AA.YYYY biçiminde olmalı (ör. 05.12.2026).' };
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!exists) {
    return { ok: false, error: 'Böyle bir tarih yok.' };
  }
  return { ok: true, dueDate: `${year}-${pad(month)}-${pad(day)}` };
}

/** "YYYY-AA-GG" tarihini ekranda gösterilecek "GG.AA.YYYY" biçimine çevirir. */
export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) {
    return '';
  }
  const [year, month, day] = dueDate.split('-');
  return `${day}.${month}.${year}`;
}

type ValidFields = Omit<Task, 'id' | 'done' | 'status'>;

/** Formdaki tüm alanları doğrular; ilk hatayı döner. */
export function validateTaskInput(input: TaskInput): { ok: true; fields: ValidFields } | Invalid {
  const title = validateTitle(input.title);
  if (!title.ok) {
    return title;
  }
  const category = input.category.trim();
  if (characterCount(category) > CATEGORY_MAX_LENGTH) {
    return { ok: false, error: `Kategori en fazla ${CATEGORY_MAX_LENGTH} karakter olabilir.` };
  }
  const date = parseDueDate(input.dueDate);
  if (!date.ok) {
    return date;
  }
  return {
    ok: true,
    fields: { title: title.title, priority: input.priority, category, dueDate: date.dueDate },
  };
}

/** Benzersiz görev kimliği üretir (zaman + rastgele parça). */
export function generateTaskId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Listeye yeni görev ekler; giriş geçersizse listeyi değiştirmez ve hata döner. */
export function addTask(
  tasks: readonly Task[],
  input: TaskInput,
  makeId: () => string = generateTaskId,
): TaskResult {
  const validation = validateTaskInput(input);
  if (!validation.ok) {
    return validation;
  }
  const status = input.status ?? 'todo';
  const task: Task = { id: makeId(), ...validation.fields, status, done: status === 'done' };
  return { ok: true, tasks: [...tasks, task] };
}

/** Görevin alanlarını günceller; giriş geçersizse hata döner. */
export function updateTask(tasks: readonly Task[], id: string, input: TaskInput): TaskResult {
  const validation = validateTaskInput(input);
  if (!validation.ok) {
    return validation;
  }
  return {
    ok: true,
    tasks: tasks.map((task) => {
      if (task.id !== id) return task;
      const status = input.status ?? task.status;
      return { ...task, ...validation.fields, status, done: status === 'done' };
    }),
  };
}

/** Görevin durumunu değiştirir; `done` alanını da eşitler. */
export function setTaskStatus(tasks: readonly Task[], id: string, status: TaskStatus): Task[] {
  return tasks.map((task) =>
    task.id === id ? { ...task, status, done: status === 'done' } : task,
  );
}

/** Durumu sırayla ilerletir: Yapılacak → Yapılıyor → Yapıldı → Yapılacak. */
export function nextStatus(status: TaskStatus): TaskStatus {
  const index = TASK_STATUSES.indexOf(status);
  return TASK_STATUSES[(index + 1) % TASK_STATUSES.length];
}

/** Kutucuk: tamamlanmışsa Yapılacak'a, değilse Yapıldı'ya geçirir. */
export function toggleTask(tasks: readonly Task[], id: string): Task[] {
  const task = tasks.find((item) => item.id === id);
  if (!task) {
    return [...tasks];
  }
  return setTaskStatus(tasks, id, task.done ? 'todo' : 'done');
}

/** Görevi listeden siler. */
export function removeTask(tasks: readonly Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

function isStatus(value: unknown): value is TaskStatus {
  return TASK_STATUSES.includes(value as TaskStatus);
}

function isPriority(value: unknown): value is TaskPriority {
  return TASK_PRIORITIES.includes(value as TaskPriority);
}

function readStatus(record: Record<string, unknown>): TaskStatus {
  if (isStatus(record.status)) return record.status;
  return record.done === true ? 'done' : 'todo';
}

/** Kayıtlı veriyi güvenle görev nesnesine çevirir; eski kayıtlardaki eksik alanları varsayılanla doldurur. */
export function normalizeTask(value: unknown): Task | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.title !== 'string') return null;
  const status = readStatus(record);
  return {
    id: record.id,
    title: record.title,
    done: status === 'done',
    status,
    priority: isPriority(record.priority) ? record.priority : 'medium',
    category: typeof record.category === 'string' ? record.category : '',
    dueDate: typeof record.dueDate === 'string' ? record.dueDate : null,
  };
}

/** Depodan okunan metni görev listesine çevirir; bozuk veri uygulamayı çökertmez. */
export function parseStoredTasks(raw: string | null): Task[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeTask).filter((task): task is Task => task !== null);
  } catch {
    return [];
  }
}
