import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import {
  triggerSmoothLayout,
  usePressSpring,
  useSmoothFade,
  useSpringPop,
} from '../../shared/animations';
import { useAppTheme } from '../../shared/ThemeProvider';
import {
  pressScaleStyle,
  radii,
  spacing,
  type ThemeColors,
  type ThemeElevation,
  typography,
} from '../../shared/theme';
import { SyncStatusBanner, useOptionalSync } from '../auth';
import { type HabitCardPalette, HabitEditModal } from './HabitEditModal';
import {
  buildCalendarWeeks,
  currentStreak,
  type DateKey,
  type DaySlot,
  DEFAULT_WEEKLY_TARGET,
  type Habit,
  HABIT_NAME_MAX,
  type HabitUpdateInput,
  isDoneOn,
  toDateKey,
  type WeekPage,
} from './habitLogic';
import { useOptionalHabitsContext } from './HabitsProvider';
import { useHabits } from './useHabits';

type Props = {
  /** Testlerde saati sabitlemek için. */
  now?: () => Date;
  initialHabits?: Habit[];
};

const WEEK_COUNT = 6;
const DEFAULT_DAY_WIDTH = 42;
const defaultNow = () => new Date();

/** Eşitleme beklemede ya da hatalıysa uyarı gösterir. */
function HabitsSyncBanner({ style }: { style: StyleProp<ViewStyle> }) {
  const sync = useOptionalSync();
  if (!sync?.snapshot || sync.snapshot.state === 'synced') {
    return null;
  }
  return (
    <View style={style}>
      <SyncStatusBanner snapshot={sync.snapshot} onRetry={() => void sync.retrySync()} />
    </View>
  );
}

export function HabitsScreen({ now, initialHabits }: Props) {
  const { colors, elevation } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);
  const shared = useOptionalHabitsContext();
  const local = useHabits(now ?? defaultNow, initialHabits);
  const useLocal = Boolean(now || initialHabits || !shared);
  const { habits, addHabit, markToday, undoToday, toggleDay, editHabit, removeHabit } = useLocal
    ? local
    : shared!;
  const themePalette: HabitCardPalette = {
    cardBg: colors.primaryContainer,
    onCardBg: colors.onPrimaryContainer,
    pillBg: colors.primary,
    onPillBg: colors.onPrimary,
  };

  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);

  const handleAdd = () => {
    triggerSmoothLayout();
    const result = addHabit(name);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setName('');
    setError(null);
  };

  const nowDate = (now ?? defaultNow)();
  const today = toDateKey(nowDate);
  const weekPages = buildCalendarWeeks(nowDate, WEEK_COUNT);
  const doneTodayCount = habits.filter((habit) => isDoneOn(habit, today)).length;
  const editingHabit = habits.find((habit) => habit.id === editingHabitId) ?? null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Alışkanlıklar</Text>
        <Text style={styles.subtitle}>
          {doneTodayCount}/{habits.length} Bugün Tamamlananlar
        </Text>
      </View>

      <HabitsSyncBanner style={styles.syncBanner} />

      <View style={styles.formCard}>
        <View style={styles.form}>
          <TextInput
            accessibilityLabel="Alışkanlık adı"
            placeholder="Örn. 2 litre su iç"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (error) setError(null);
            }}
            maxLength={HABIT_NAME_MAX}
            onSubmitEditing={handleAdd}
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleAdd}
            style={({ pressed }) => [styles.addButton, pressScaleStyle(pressed)]}
          >
            <Text style={styles.addLabel}>Ekle</Text>
          </Pressable>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <FlatList
        contentContainerStyle={styles.listContent}
        data={habits}
        keyExtractor={(habit) => habit.id}
        ListEmptyComponent={<EmptyHabitsCard styles={styles} />}
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            today={today}
            nowDate={nowDate}
            weekPages={weekPages}
            palette={themePalette}
            styles={styles}
            onToggleToday={(done) => {
              triggerSmoothLayout();
              if (done) {
                undoToday(item.id);
              } else {
                markToday(item.id);
              }
            }}
            onToggleDay={(day) => {
              triggerSmoothLayout();
              toggleDay(item.id, day);
            }}
            onEdit={() => setEditingHabitId(item.id)}
          />
        )}
      />

      <EditHabitDialog
        habit={editingHabit}
        today={today}
        nowDate={nowDate}
        onSave={(id, input) => {
          triggerSmoothLayout();
          return editHabit(id, input);
        }}
        onMarkToday={(id) => {
          triggerSmoothLayout();
          markToday(id);
        }}
        onUndoToday={(id) => {
          triggerSmoothLayout();
          undoToday(id);
        }}
        onDelete={(id) => {
          triggerSmoothLayout();
          removeHabit(id);
        }}
        onClose={() => setEditingHabitId(null)}
      />
    </View>
  );
}

type HabitStyles = ReturnType<typeof createStyles>;

function EmptyHabitsCard({ styles }: { styles: HabitStyles }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.empty}>Henüz alışkanlık yok. Yukarıdan bir tane ekle.</Text>
    </View>
  );
}

function EditHabitDialog({
  habit,
  today,
  nowDate,
  onSave,
  onMarkToday,
  onUndoToday,
  onDelete,
  onClose,
}: {
  habit: Habit | null;
  today: DateKey;
  nowDate: Date;
  onSave: (id: string, input: HabitUpdateInput) => ReturnType<typeof useHabits>['editHabit'] extends (
    id: string,
    input: HabitUpdateInput,
  ) => infer R
    ? R
    : never;
  onMarkToday: (id: string) => void;
  onUndoToday: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  if (!habit) {
    return null;
  }
  return (
    <HabitEditModal
      key={habit.id}
      habit={habit}
      nowDate={nowDate}
      onSave={(input) => onSave(habit.id, input)}
      onToggleToday={() => (isDoneOn(habit, today) ? onUndoToday(habit.id) : onMarkToday(habit.id))}
      onDelete={() => onDelete(habit.id)}
      onClose={onClose}
    />
  );
}

function PencilIcon({ color, styles }: { color: string; styles: HabitStyles }) {
  return (
    <View style={styles.pencilWrap}>
      <View style={[styles.pencilTip, { borderRightColor: color }]} />
      <View style={[styles.pencilShaft, { backgroundColor: color }]} />
    </View>
  );
}

function CheckIcon({ color, styles }: { color: string; styles: HabitStyles }) {
  return <View style={[styles.checkVector, { borderColor: color }]} />;
}

function HabitCardMeta({
  habit,
  streak,
  weekDoneCount,
  target,
  done,
  palette,
  onToggleToday,
  pressHandlers,
  styles,
}: {
  habit: Habit;
  streak: number;
  weekDoneCount: number;
  target: number;
  done: boolean;
  palette: HabitCardPalette;
  onToggleToday: () => void;
  pressHandlers: ReturnType<typeof usePressSpring>['pressHandlers'];
  styles: HabitStyles;
}) {
  const showTargetBadge = target < DEFAULT_WEEKLY_TARGET;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${habit.name} kartı`}
      onPress={onToggleToday}
      {...pressHandlers}
      style={styles.cardMainPress}
    >
      <View style={styles.info}>
        <Text numberOfLines={2} style={[styles.name, done && { color: palette.onCardBg }]}>
          {habit.name}
        </Text>
        {habit.note ? (
          <Text numberOfLines={1} style={[styles.note, done && { color: palette.onCardBg }]}>
            {habit.note}
          </Text>
        ) : null}
        {showTargetBadge ? (
          <View style={styles.streakPill}>
            <Text style={[styles.streak, { color: palette.pillBg }]}>
              Hedef: {weekDoneCount}/{target}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.streakPill, streak > 0 && styles.streakPillActive]}>
        <Text style={[styles.streak, streak > 0 && { color: palette.pillBg }]}>
          Seri: {streak} gün
        </Text>
      </View>
    </Pressable>
  );
}

function HabitCard({
  habit,
  today,
  nowDate,
  weekPages,
  palette,
  styles,
  onToggleToday,
  onToggleDay,
  onEdit,
}: {
  habit: Habit;
  today: DateKey;
  nowDate: Date;
  weekPages: readonly WeekPage[];
  palette: HabitCardPalette;
  styles: HabitStyles;
  onToggleToday: (done: boolean) => void;
  onToggleDay: (day: DateKey) => void;
  onEdit: () => void;
}) {
  const done = isDoneOn(habit, today);
  const streak = currentStreak(habit, nowDate);
  const currentWeekDays = weekPages[weekPages.length - 1]?.days ?? [];
  const weekDoneCount = currentWeekDays.filter((day) => isDoneOn(habit, day.key)).length;
  const target = habit.weeklyTarget ?? DEFAULT_WEEKLY_TARGET;
  const fillOpacity = useSmoothFade(done, 260);
  const cardPop = useSpringPop(done, 0.94);
  const checkPop = useSpringPop(done, 0.72);
  const cardPress = usePressSpring(0.96);
  const editPress = usePressSpring(0.88);

  return (
    <Animated.View
      style={[
        styles.card,
        done && { borderColor: palette.cardBg },
        cardPop,
        cardPress.pressStyle,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: palette.cardBg, opacity: fillOpacity },
        ]}
      />
      <View style={styles.cardTopRow}>
        <Animated.View style={checkPop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${habit.name} ${done ? 'işaretini geri al' : 'bugün yapıldı'}`}
            accessibilityState={{ checked: done }}
            hitSlop={8}
            onPress={() => onToggleToday(done)}
            {...cardPress.pressHandlers}
            style={({ pressed }) => [
              styles.checkCircle,
              done && { backgroundColor: palette.pillBg, borderWidth: 0 },
              pressScaleStyle(pressed),
            ]}
          >
            {done ? <CheckIcon color={palette.onPillBg} styles={styles} /> : null}
          </Pressable>
        </Animated.View>

        <HabitCardMeta
          habit={habit}
          streak={streak}
          weekDoneCount={weekDoneCount}
          target={target}
          done={done}
          palette={palette}
          onToggleToday={() => onToggleToday(done)}
          pressHandlers={cardPress.pressHandlers}
          styles={styles}
        />

        <Animated.View style={editPress.pressStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${habit.name} düzenle`}
            onPress={onEdit}
            {...editPress.pressHandlers}
            style={[styles.editPill, { backgroundColor: palette.pillBg }]}
          >
            <PencilIcon color={palette.onPillBg} styles={styles} />
          </Pressable>
        </Animated.View>
      </View>

      <WeekPager
        habit={habit}
        cardDone={done}
        weekPages={weekPages}
        palette={palette}
        onToggleDay={onToggleDay}
        styles={styles}
      />
    </Animated.View>
  );
}

function DayEdgeBridges({
  isFirstOfWeek,
  isLastOfWeek,
  isDone,
  prevDone,
  nextDone,
  color,
  styles,
}: {
  isFirstOfWeek: boolean;
  isLastOfWeek: boolean;
  isDone: boolean;
  prevDone: boolean;
  nextDone: boolean;
  color: string;
  styles: HabitStyles;
}) {
  if (!isDone) {
    return null;
  }
  return (
    <>
      {isFirstOfWeek && prevDone ? (
        <View style={[styles.leftBleed, { backgroundColor: color }]} />
      ) : null}
      {isLastOfWeek && nextDone ? (
        <View style={[styles.rightBleed, { backgroundColor: color }]} />
      ) : null}
      {!isLastOfWeek && nextDone ? (
        <View style={[styles.mergeBridge, { backgroundColor: color }]} />
      ) : null}
    </>
  );
}

function getDayCellStyles({
  isDone,
  prevDone,
  nextDone,
  palette,
  styles,
}: {
  isDone: boolean;
  prevDone: boolean;
  nextDone: boolean;
  palette: HabitCardPalette;
  styles: HabitStyles;
}) {
  return [
    styles.dayCell,
    isDone ? { backgroundColor: palette.pillBg } : null,
    isDone && prevDone ? styles.dayCellMergeLeft : null,
    isDone && nextDone ? styles.dayCellMergeRight : null,
  ];
}

function resolveDayTextColors(isDone: boolean, cardDone: boolean, palette: HabitCardPalette) {
  if (isDone) {
    return { numberColor: palette.onPillBg, weekdayColor: palette.onPillBg };
  }
  const base = cardDone ? palette.onCardBg : undefined;
  return { numberColor: base, weekdayColor: base };
}

function WeekDayCell({
  habitName,
  day,
  isFirstOfWeek,
  isLastOfWeek,
  isDone,
  cardDone,
  prevDone,
  nextDone,
  palette,
  onPress,
  styles,
}: {
  habitName: string;
  day: DaySlot;
  isFirstOfWeek: boolean;
  isLastOfWeek: boolean;
  isDone: boolean;
  cardDone: boolean;
  prevDone: boolean;
  nextDone: boolean;
  palette: HabitCardPalette;
  onPress: () => void;
  styles: HabitStyles;
}) {
  const cellStyles = getDayCellStyles({ isDone, prevDone, nextDone, palette, styles });
  const textColors = resolveDayTextColors(isDone, cardDone, palette);
  const dayPop = useSpringPop(isDone, 0.85);
  const { pressStyle, pressHandlers } = usePressSpring(0.88);

  return (
    <Animated.View style={[styles.dayCellSlot, dayPop, pressStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${habitName} ${day.key} ${isDone ? 'kaldır' : 'işaretle'}`}
        accessibilityState={{ checked: isDone, disabled: day.isFuture }}
        disabled={day.isFuture}
        onPress={onPress}
        {...pressHandlers}
        style={[cellStyles, day.isFuture && styles.dayCellFuture]}
      >
        <DayEdgeBridges
          isFirstOfWeek={isFirstOfWeek}
          isLastOfWeek={isLastOfWeek}
          isDone={isDone}
          prevDone={prevDone}
          nextDone={nextDone}
          color={palette.pillBg}
          styles={styles}
        />
        <Text
          style={[
            styles.dayNumber,
            textColors.numberColor ? { color: textColors.numberColor } : null,
          ]}
        >
          {day.dayNumber}
        </Text>
        <Text
          style={[
            styles.dayWeekday,
            textColors.weekdayColor ? { color: textColors.weekdayColor } : null,
          ]}
        >
          {day.weekday}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function WeekPageRow({
  habitName,
  page,
  pageIndex,
  pageWidth,
  doneFlags,
  cardDone,
  palette,
  onToggleDay,
  styles,
}: {
  habitName: string;
  page: WeekPage;
  pageIndex: number;
  pageWidth: number;
  doneFlags: readonly boolean[];
  cardDone: boolean;
  palette: HabitCardPalette;
  onToggleDay: (day: DateKey) => void;
  styles: HabitStyles;
}) {
  return (
    <View style={[styles.weekPageRow, { width: pageWidth }]}>
      {page.days.map((day, dayIndex) => {
        const flatIndex = pageIndex * 7 + dayIndex;
        return (
          <WeekDayCell
            key={day.key}
            habitName={habitName}
            day={day}
            isFirstOfWeek={dayIndex === 0}
            isLastOfWeek={dayIndex === 6}
            isDone={doneFlags[flatIndex]}
            cardDone={cardDone}
            prevDone={flatIndex > 0 && doneFlags[flatIndex - 1]}
            nextDone={flatIndex < doneFlags.length - 1 && doneFlags[flatIndex + 1]}
            palette={palette}
            onPress={() => onToggleDay(day.key)}
            styles={styles}
          />
        );
      })}
    </View>
  );
}

function alignPagerToOffset(scrollView: ComponentRef<typeof ScrollView> | null, x: number) {
  if (scrollView && typeof scrollView.scrollTo === 'function') {
    scrollView.scrollTo({ x, animated: false });
  }
}

function WeekPager({
  habit,
  cardDone,
  weekPages,
  palette,
  onToggleDay,
  styles,
}: {
  habit: Habit;
  cardDone: boolean;
  weekPages: readonly WeekPage[];
  palette: HabitCardPalette;
  onToggleDay: (day: DateKey) => void;
  styles: HabitStyles;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const alignedWidthRef = useRef<number | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  const pageWidth = measuredWidth ?? DEFAULT_DAY_WIDTH * 7;
  const lastWeekOffset = (weekPages.length - 1) * pageWidth;
  const allDays = useMemo(() => weekPages.flatMap((page) => page.days), [weekPages]);
  const doneFlags = allDays.map((day) => isDoneOn(habit, day.key));

  useEffect(() => {
    if (measuredWidth === null || alignedWidthRef.current === measuredWidth) {
      return undefined;
    }
    alignedWidthRef.current = measuredWidth;
    const targetX = (weekPages.length - 1) * measuredWidth;
    alignPagerToOffset(scrollRef.current, targetX);
    const frameId = requestAnimationFrame(() => alignPagerToOffset(scrollRef.current, targetX));
    const timerId = setTimeout(() => alignPagerToOffset(scrollRef.current, targetX), 60);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
    };
  }, [measuredWidth, weekPages.length]);

  const handleContainerLayout = (width: number) => {
    const rounded = Math.round(width);
    if (rounded > 0 && rounded !== measuredWidth) {
      setMeasuredWidth(rounded);
    }
  };

  return (
    <View
      testID={`habit-week-pager-${habit.id}`}
      onLayout={(e) => handleContainerLayout(e.nativeEvent.layout.width)}
    >
      <ScrollView
        testID={`habit-week-scroll-${habit.id}`}
        key={measuredWidth === null ? 'prelayout' : 'ready'}
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: lastWeekOffset, y: 0 }}
        onLayout={() => {
          if (measuredWidth !== null) {
            alignPagerToOffset(scrollRef.current, lastWeekOffset);
          }
        }}
      >
        {weekPages.map((page, pageIndex) => (
          <WeekPageRow
            key={page.id}
            habitName={habit.name}
            page={page}
            pageIndex={pageIndex}
            pageWidth={pageWidth}
            doneFlags={doneFlags}
            cardDone={cardDone}
            palette={palette}
            onToggleDay={onToggleDay}
            styles={styles}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    container: { flex: 1, padding: spacing.lg, backgroundColor: colors.background },
    header: { marginBottom: spacing.md, gap: 2 },
    title: { ...typography.headline, color: colors.text },
    subtitle: { ...typography.body, color: colors.muted, fontWeight: '600' },
    syncBanner: { marginBottom: spacing.sm },
    formCard: {
      backgroundColor: colors.surfaceCard,
      borderRadius: radii.lg,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.md,
    },
    form: { flexDirection: 'row', gap: spacing.sm },
    input: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      color: colors.text,
      backgroundColor: colors.surface,
      fontSize: 15,
    },
    addButton: {
      backgroundColor: colors.primary,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.lg,
      justifyContent: 'center',
    },
    addLabel: { color: colors.onPrimary, fontWeight: '800', fontSize: 14 },
    error: { color: colors.error, marginTop: spacing.xs, fontWeight: '600', fontSize: 13 },
    listContent: { gap: spacing.sm + 2, paddingBottom: 108 },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      alignItems: 'center',
    },
    empty: { color: colors.muted, textAlign: 'center', fontSize: 14 },
    card: {
      gap: spacing.sm,
      paddingVertical: spacing.md,
      borderRadius: radii.xl,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      ...elevation.card,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm + 2,
      paddingHorizontal: spacing.md,
    },
    checkCircle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 3.5,
      borderColor: colors.text,
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkVector: {
      width: 11,
      height: 6,
      borderLeftWidth: 2.2,
      borderBottomWidth: 2.2,
      transform: [{ rotate: '-45deg' }, { translateY: -1 }],
    },
    cardMainPress: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    info: { flex: 1, flexShrink: 1, alignItems: 'flex-start', gap: 3 },
    name: { fontSize: 16, fontWeight: '700', color: colors.text },
    note: { fontSize: 12, fontWeight: '500', color: colors.muted },
    streakPill: {
      backgroundColor: colors.surfaceContainerHigh,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 2,
    },
    streakPillActive: {
      backgroundColor: colors.surfaceCard,
    },
    streak: { fontSize: 12, fontWeight: '700', color: colors.muted },
    editPill: {
      width: 44,
      height: 34,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pencilWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 1.5,
      transform: [{ rotate: '-45deg' }],
    },
    pencilTip: {
      width: 0,
      height: 0,
      borderTopWidth: 2.5,
      borderBottomWidth: 2.5,
      borderRightWidth: 4.5,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
    },
    pencilShaft: {
      width: 11,
      height: 5,
      borderRadius: 1,
    },
    weekPageRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
    },
    dayCellSlot: {
      flex: 1,
    },
    dayCell: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 7,
      borderRadius: radii.pill,
      gap: 2,
    },
    leftBleed: {
      position: 'absolute',
      left: -spacing.md,
      top: 0,
      bottom: 0,
      width: spacing.md + 1,
    },
    rightBleed: {
      position: 'absolute',
      right: -spacing.md,
      top: 0,
      bottom: 0,
      width: spacing.md + 1,
    },
    mergeBridge: {
      position: 'absolute',
      right: -1,
      top: 0,
      bottom: 0,
      width: 2,
    },
    dayCellFuture: {
      opacity: 0.35,
    },
    dayCellMergeLeft: {
      borderTopLeftRadius: 0,
      borderBottomLeftRadius: 0,
    },
    dayCellMergeRight: {
      borderTopRightRadius: 0,
      borderBottomRightRadius: 0,
    },
    dayWeekday: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.muted,
      textTransform: 'uppercase',
    },
    dayNumber: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
    },
  });
}
