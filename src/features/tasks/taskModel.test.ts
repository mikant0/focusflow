import {
  addTask,
  formatDueDate,
  generateTaskId,
  nextStatus,
  parseDueDate,
  parseStoredTasks,
  removeTask,
  setTaskStatus,
  type Task,
  type TaskInput,
  toggleTask,
  updateTask,
  validateTaskInput,
  validateTitle,
} from './taskModel';

// T06: Görev mantığı birim testleri (FR-02, issue #6).
function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'a',
    title: 'Rapor yaz',
    done: false,
    status: 'todo',
    priority: 'medium',
    category: '',
    dueDate: null,
    ...overrides,
  };
}

function makeInput(overrides: Partial<TaskInput> = {}): TaskInput {
  return { title: 'Yeni görev', priority: 'medium', category: '', dueDate: '', ...overrides };
}

const sample: Task[] = [
  makeTask(),
  makeTask({ id: 'b', title: 'Kitap oku', done: true, status: 'done', priority: 'low' }),
];

describe('validateTitle (denklik sınıfı / sınır değer: 0 · 1 · 100 · 101)', () => {
  it('0 karakteri reddeder', () => {
    expect(validateTitle('')).toEqual({ ok: false, error: 'Başlık boş olamaz.' });
  });

  it('1 karakteri kabul eder', () => {
    expect(validateTitle('x')).toEqual({ ok: true, title: 'x' });
  });

  it('100 karakteri kabul eder', () => {
    const title = 'a'.repeat(100);
    expect(validateTitle(title)).toEqual({ ok: true, title });
  });

  it('101 karakteri reddeder', () => {
    const result = validateTitle('a'.repeat(101));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('100');
    }
  });

  it('yalnızca boşluktan oluşan başlığı reddeder, kenar boşluklarını kırpar', () => {
    expect(validateTitle('   ').ok).toBe(false);
    expect(validateTitle('  Spor  ')).toEqual({ ok: true, title: 'Spor' });
    expect(validateTitle(` ${'a'.repeat(100)} `).ok).toBe(true);
  });

  it('emojiyi tek karakter sayar', () => {
    expect(validateTitle('🎯'.repeat(100)).ok).toBe(true);
    expect(validateTitle('🎯'.repeat(101)).ok).toBe(false);
  });
});

describe('parseDueDate / formatDueDate', () => {
  it('boş tarihi "tarih yok" kabul eder', () => {
    expect(parseDueDate('  ')).toEqual({ ok: true, dueDate: null });
  });

  it('GG.AA.YYYY tarihini YYYY-AA-GG olarak kaydeder', () => {
    expect(parseDueDate('05.12.2026')).toEqual({ ok: true, dueDate: '2026-12-05' });
    expect(parseDueDate('5.1.2027')).toEqual({ ok: true, dueDate: '2027-01-05' });
  });

  it('artık yılda 29 Şubat kabul edilir, diğer yıllarda edilmez', () => {
    expect(parseDueDate('29.02.2028').ok).toBe(true);
    expect(parseDueDate('29.02.2026')).toEqual({ ok: false, error: 'Böyle bir tarih yok.' });
  });

  it('olmayan gün/ay ve yanlış biçimi reddeder', () => {
    expect(parseDueDate('31.04.2026').ok).toBe(false);
    expect(parseDueDate('01.13.2026').ok).toBe(false);
    expect(parseDueDate('00.12.2026').ok).toBe(false);
    expect(parseDueDate('2026-12-05').ok).toBe(false);
    expect(parseDueDate('yarın').ok).toBe(false);
  });

  it('kayıtlı tarihi ekranda GG.AA.YYYY gösterir', () => {
    expect(formatDueDate('2026-12-05')).toBe('05.12.2026');
    expect(formatDueDate(null)).toBe('');
  });
});

describe('validateTaskInput', () => {
  it('geçerli alanları kırpılmış olarak döner', () => {
    expect(
      validateTaskInput(
        makeInput({ title: ' Sunum ', priority: 'high', category: ' Okul ', dueDate: '05.12.2026' }),
      ),
    ).toEqual({
      ok: true,
      fields: { title: 'Sunum', priority: 'high', category: 'Okul', dueDate: '2026-12-05' },
    });
  });

  it('kategori 30 karakteri geçerse reddeder', () => {
    expect(validateTaskInput(makeInput({ category: 'k'.repeat(30) })).ok).toBe(true);
    expect(validateTaskInput(makeInput({ category: 'k'.repeat(31) })).ok).toBe(false);
  });

  it('geçersiz tarihte hata döner', () => {
    expect(validateTaskInput(makeInput({ dueDate: '32.01.2026' })).ok).toBe(false);
  });
});

describe('addTask', () => {
  it('yeni görevi Yapılacak durumunda ve tüm alanlarıyla ekler', () => {
    const result = addTask(
      sample,
      makeInput({ title: 'Sunum', priority: 'high', category: 'Okul', dueDate: '05.12.2026' }),
      () => 'c',
    );
    expect(result).toEqual({
      ok: true,
      tasks: [
        ...sample,
        {
          id: 'c',
          title: 'Sunum',
          done: false,
          status: 'todo',
          priority: 'high',
          category: 'Okul',
          dueDate: '2026-12-05',
        },
      ],
    });
  });

  it('geçersiz girişte hata döner ve listeyi değiştirmez', () => {
    expect(addTask(sample, makeInput({ title: '' }), () => 'c').ok).toBe(false);
    expect(sample).toHaveLength(2);
  });

  it('varsayılan olarak benzersiz id üretir', () => {
    const first = addTask([], makeInput({ title: 'Bir' }));
    const second = addTask([], makeInput({ title: 'İki' }));
    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.tasks[0].id).not.toBe(second.tasks[0].id);
    }
  });
});

describe('updateTask', () => {
  it('yalnızca ilgili görevi günceller, durumu ve done alanını eşitler', () => {
    const result = updateTask(
      sample,
      'a',
      makeInput({ title: 'Raporu bitir', priority: 'low', status: 'done' }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.tasks[0]).toEqual(
        makeTask({ title: 'Raporu bitir', priority: 'low', status: 'done', done: true }),
      );
      expect(result.tasks[1]).toBe(sample[1]);
    }
  });

  it('durum verilmezse mevcut durumu korur', () => {
    const result = updateTask(sample, 'b', makeInput({ title: 'Kitap oku' }));
    expect(result.ok && result.tasks[1].status).toBe('done');
  });

  it('geçersiz girişte hata döner', () => {
    expect(updateTask(sample, 'a', makeInput({ title: 'a'.repeat(101) })).ok).toBe(false);
  });
});

describe('durum yönetimi', () => {
  it('setTaskStatus durumu ve done alanını birlikte değiştirir', () => {
    const doing = setTaskStatus(sample, 'a', 'doing');
    expect(doing[0]).toMatchObject({ status: 'doing', done: false });
    expect(setTaskStatus(doing, 'a', 'done')[0]).toMatchObject({ status: 'done', done: true });
  });

  it('nextStatus sırayla ilerler ve başa döner', () => {
    expect(nextStatus('todo')).toBe('doing');
    expect(nextStatus('doing')).toBe('done');
    expect(nextStatus('done')).toBe('todo');
  });

  it('toggleTask tamamlanmamışı Yapıldı, tamamlanmışı Yapılacak yapar', () => {
    expect(toggleTask(sample, 'a')[0]).toMatchObject({ status: 'done', done: true });
    expect(toggleTask(sample, 'b')[1]).toMatchObject({ status: 'todo', done: false });
  });

  it('olmayan id için listeyi aynen bırakır', () => {
    expect(toggleTask(sample, 'yok')).toEqual(sample);
  });
});

describe('removeTask', () => {
  it('görevi siler', () => {
    expect(removeTask(sample, 'a')).toEqual([sample[1]]);
  });

  it('olmayan id için listeyi aynen bırakır', () => {
    expect(removeTask(sample, 'yok')).toEqual(sample);
  });
});

describe('parseStoredTasks', () => {
  it('kayıtlı listeyi geri okur', () => {
    expect(parseStoredTasks(JSON.stringify(sample))).toEqual(sample);
  });

  it('eski biçimdeki kayıtları (id, title, done) varsayılanlarla tamamlar', () => {
    const raw = JSON.stringify([{ id: 'x', title: 'Eski', done: true }]);
    expect(parseStoredTasks(raw)).toEqual([
      makeTask({ id: 'x', title: 'Eski', done: true, status: 'done' }),
    ]);
  });

  it('boş, bozuk ya da dizi olmayan veride boş liste döner', () => {
    expect(parseStoredTasks(null)).toEqual([]);
    expect(parseStoredTasks('{bozuk')).toEqual([]);
    expect(parseStoredTasks('{"id":"a"}')).toEqual([]);
  });

  it('id ya da başlığı olmayan kayıtları atlar, bilinmeyen değerleri düzeltir', () => {
    const raw = JSON.stringify([
      { ...sample[0], priority: 'acil', status: 'belki' },
      { id: 'x' },
      null,
    ]);
    expect(parseStoredTasks(raw)).toEqual([sample[0]]);
  });
});

describe('generateTaskId', () => {
  it('boş olmayan metin üretir', () => {
    expect(generateTaskId()).toMatch(/^[a-z0-9]+-[a-z0-9]+$/);
  });
});
