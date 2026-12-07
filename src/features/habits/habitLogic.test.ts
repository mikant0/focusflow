import {
  buildCalendarWeeks,
  createHabit,
  currentStreak,
  daysBetween,
  type Habit,
  HABIT_NAME_MAX,
  isDoneOn,
  longestStreak,
  markDone,
  normalizeWeeklyTarget,
  toDateKey,
  toggleCompletionOn,
  unmarkToday,
  updateHabitDetails,
  validateHabitName,
} from './habitLogic';

/** Yerel saatle bir an üretir (ay 1–12). */
function at(year: number, month: number, day: number, hour = 12, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute);
}

/** Verilen anlarda sırayla işaretlenmiş bir alışkanlık. */
function habitMarkedAt(...moments: Date[]): Habit {
  return moments.reduce((habit, moment) => markDone(habit, moment).habit, createHabit('h1', 'Su iç'));
}

describe('T03 · FR-05 alışkanlık ve seri', () => {
  describe('aynı gün çift işaret', () => {
    it('ikinci işaret seriyi artırmaz ve değişiklik yok döner', () => {
      const first = markDone(createHabit('h1', 'Su iç'), at(2026, 12, 3, 9));
      const second = markDone(first.habit, at(2026, 12, 3, 21));

      expect(first.changed).toBe(true);
      expect(second.changed).toBe(false);
      expect(second.habit).toBe(first.habit);
      expect(second.habit.completions).toEqual(['2026-12-03']);
      expect(currentStreak(second.habit, at(2026, 12, 3, 22))).toBe(1);
    });

    it('00:00 ve 23:59 aynı güne düşer, tek işaret sayılır', () => {
      const habit = habitMarkedAt(at(2026, 12, 3, 0, 0), at(2026, 12, 3, 23, 59));
      expect(habit.completions).toEqual(['2026-12-03']);
    });
  });

  describe('gün sınırı (yerel saat)', () => {
    it('23:59 ve ertesi gün 00:00 iki ayrı gündür, seri 2 olur', () => {
      const habit = habitMarkedAt(at(2026, 12, 3, 23, 59), at(2026, 12, 4, 0, 0));
      expect(habit.completions).toEqual(['2026-12-03', '2026-12-04']);
      expect(currentStreak(habit, at(2026, 12, 4, 0, 1))).toBe(2);
    });

    it('gün anahtarı UTC değil yerel takvim gününe göre üretilir', () => {
      const lateNight = at(2026, 12, 3, 23, 59);
      expect(toDateKey(lateNight)).toBe('2026-12-03');
      expect(toDateKey(at(2026, 12, 4, 0, 0))).toBe('2026-12-04');
    });

    it('ay ve yıl geçişinde seri kopmaz', () => {
      const habit = habitMarkedAt(at(2026, 12, 31, 23, 59), at(2027, 1, 1, 0, 0));
      expect(currentStreak(habit, at(2027, 1, 1))).toBe(2);
    });

    it('artık yıl: 28 Şubat → 29 Şubat → 1 Mart kesintisiz sayılır', () => {
      const habit = habitMarkedAt(at(2028, 2, 28), at(2028, 2, 29), at(2028, 3, 1));
      expect(currentStreak(habit, at(2028, 3, 1))).toBe(3);
    });
  });

  describe('atlanan gün', () => {
    it('bir gün atlanırsa seri sıfırlanır', () => {
      const habit = habitMarkedAt(at(2026, 12, 1), at(2026, 12, 2));
      // 3 Aralık işaretlenmedi, şimdi 4 Aralık.
      expect(currentStreak(habit, at(2026, 12, 4))).toBe(0);
    });

    it('atlanan günden sonra yeni işaret seriyi 1’den başlatır', () => {
      const habit = habitMarkedAt(at(2026, 12, 1), at(2026, 12, 2), at(2026, 12, 4));
      expect(currentStreak(habit, at(2026, 12, 4))).toBe(1);
      expect(longestStreak(habit)).toBe(2);
    });

    it('bugün henüz işaretlenmediyse dünkü seri korunur (gün bitmedi)', () => {
      const habit = habitMarkedAt(at(2026, 12, 2), at(2026, 12, 3));
      expect(currentStreak(habit, at(2026, 12, 4, 23, 59))).toBe(2);
    });

    it('hiç işaret yoksa seri 0', () => {
      expect(currentStreak(createHabit('h1', 'Su iç'), at(2026, 12, 3))).toBe(0);
    });

    it('gelecek tarihli işaret (cihaz saati geri alınmış) seriye eklenmez', () => {
      const habit = habitMarkedAt(at(2026, 12, 5));
      expect(currentStreak(habit, at(2026, 12, 3))).toBe(0);
    });
  });

  describe('işareti geri alma', () => {
    it('bugünkü işareti kaldırır, seri bir azalır', () => {
      const habit = habitMarkedAt(at(2026, 12, 2), at(2026, 12, 3));
      const result = unmarkToday(habit, at(2026, 12, 3, 18));
      expect(result.changed).toBe(true);
      expect(isDoneOn(result.habit, '2026-12-03')).toBe(false);
      expect(currentStreak(result.habit, at(2026, 12, 3, 18))).toBe(1);
    });

    it('bugün işaretli değilse değişiklik yapmaz', () => {
      const habit = habitMarkedAt(at(2026, 12, 2));
      const result = unmarkToday(habit, at(2026, 12, 3));
      expect(result.changed).toBe(false);
      expect(result.habit).toBe(habit);
    });
  });

  describe('durumu değiştirmez (saf fonksiyon)', () => {
    it('markDone orijinal nesneyi değiştirmez', () => {
      const original = createHabit('h1', 'Su iç');
      markDone(original, at(2026, 12, 3));
      expect(original.completions).toEqual([]);
    });

    it('geç eklenen eski tarih sıralı tutulur', () => {
      const habit = habitMarkedAt(at(2026, 12, 3), at(2026, 12, 1));
      expect(habit.completions).toEqual(['2026-12-01', '2026-12-03']);
    });
  });
});

describe('validateHabitName', () => {
  it.each([
    ['', false],
    ['   ', false],
    ['a', true],
    ['x'.repeat(HABIT_NAME_MAX), true],
    ['x'.repeat(HABIT_NAME_MAX + 1), false],
  ])('"%s" uzunluğu için geçerlilik: %s', (input, expected) => {
    expect(validateHabitName(input).ok).toBe(expected);
  });

  it('baştaki ve sondaki boşlukları atar', () => {
    expect(validateHabitName('  Kitap oku  ')).toEqual({ ok: true, value: 'Kitap oku' });
  });
});

describe('daysBetween', () => {
  it('yaz saati geçişinden bağımsız olarak tam gün sayar', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });

  it('geçersiz anahtarda hata verir', () => {
    expect(() => daysBetween('03.12.2026', '2026-12-04')).toThrow('Geçersiz tarih anahtarı');
  });
});

describe('toggleCompletionOn', () => {
  it('önceki günü işaretler, tekrar basınca kaldırır ve sıralamayı korur', () => {
    const base = habitMarkedAt(at(2026, 12, 3));
    const added = toggleCompletionOn(base, '2026-12-01', '2026-12-03');
    expect(added.changed).toBe(true);
    expect(added.habit.completions).toEqual(['2026-12-01', '2026-12-03']);

    const bridged = toggleCompletionOn(added.habit, '2026-12-02', '2026-12-03');
    expect(currentStreak(bridged.habit, at(2026, 12, 3))).toBe(3);

    const removed = toggleCompletionOn(bridged.habit, '2026-12-02', '2026-12-03');
    expect(removed.changed).toBe(true);
    expect(removed.habit.completions).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('gelecek günü reddeder', () => {
    const base = createHabit('h1', 'Su iç');
    const result = toggleCompletionOn(base, '2026-12-04', '2026-12-03');
    expect(result.changed).toBe(false);
    expect(result.habit).toBe(base);
  });
});

describe('updateHabitDetails & buildCalendarWeeks', () => {
  it('alışkanlık adını, notunu, haftalık hedefini ve vurgu rengini günceller', () => {
    const base = markDone(createHabit('h1', 'Su iç'), at(2026, 12, 3)).habit;
    const updated = updateHabitDetails(base, {
      name: '  3 Litre Su  ',
      note: ' Sabah ve akşam ',
      weeklyTarget: 5,
      accent: 'amber',
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.habit.name).toBe('3 Litre Su');
      expect(updated.habit.note).toBe('Sabah ve akşam');
      expect(updated.habit.weeklyTarget).toBe(5);
      expect(updated.habit.accent).toBe('amber');
      expect(updated.habit.completions).toEqual(['2026-12-03']);
    }

    const reset = updateHabitDetails(base, {
      name: 'Su iç',
      note: '   ',
      weeklyTarget: 7,
      accent: 'teal',
    });
    expect(reset.ok).toBe(true);
    if (reset.ok) {
      expect(reset.habit.note).toBeUndefined();
      expect(reset.habit.weeklyTarget).toBeUndefined();
      expect(reset.habit.accent).toBeUndefined();
    }

    expect(updateHabitDetails(base, { name: '  ' }).ok).toBe(false);
    expect(normalizeWeeklyTarget(0)).toBe(1);
    expect(normalizeWeeklyTarget(99)).toBe(7);
    expect(normalizeWeeklyTarget(undefined)).toBe(7);
  });

  it('Pazartesi-Pazar takvim haftalarını ve gelecek gün bayrağını doğru üretir', () => {
    const weeks = buildCalendarWeeks(at(2026, 12, 3), 2);
    expect(weeks).toHaveLength(2);
    expect(weeks[0].isCurrentWeek).toBe(false);
    expect(weeks[0].label).toBe('23 – 29 Kas');
    expect(weeks[0].days.map((day) => day.key)).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);

    expect(weeks[1].isCurrentWeek).toBe(true);
    expect(weeks[1].label).toBe('30 Kas – 6 Ara');
    expect(weeks[1].days[3].isToday).toBe(true);
    expect(weeks[1].days[3].isFuture).toBe(false);
    expect(weeks[1].days[4].isFuture).toBe(true);

    const sundayWeeks = buildCalendarWeeks(at(2026, 12, 6), 2);
    expect(sundayWeeks[1].days[6].key).toBe('2026-12-06');
    expect(sundayWeeks[1].days[6].isToday).toBe(true);
  });
});
