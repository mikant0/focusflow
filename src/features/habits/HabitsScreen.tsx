import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, elevation, pressScaleStyle, radii, spacing, typography } from '../../shared/theme';
import { currentStreak, type Habit, HABIT_NAME_MAX, isDoneOn, toDateKey } from './habitLogic';
import { useOptionalHabitsContext } from './HabitsProvider';
import { useHabits } from './useHabits';

type Props = {
  /** Testlerde saati sabitlemek için. */
  now?: () => Date;
  initialHabits?: Habit[];
};

const defaultNow = () => new Date();

export function HabitsScreen({ now, initialHabits }: Props) {
  const shared = useOptionalHabitsContext();
  const local = useHabits(now ?? defaultNow, initialHabits);
  const useLocal = Boolean(now || initialHabits || !shared);
  const { habits, addHabit, markToday, undoToday, removeHabit } = useLocal ? local : shared!;

  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = () => {
    const result = addHabit(name);
    if (result.ok) {
      setName('');
      setError(null);
    } else {
      setError(result.error);
    }
  };

  const today = toDateKey((now ?? defaultNow)());

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alışkanlıklar</Text>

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
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.empty}>Henüz alışkanlık yok. Yukarıdan bir tane ekle.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const done = isDoneOn(item, today);
          const streak = currentStreak(item, (now ?? defaultNow)());
          return (
            <View style={[styles.row, done && styles.rowDone]}>
              <View style={styles.info}>
                <Text numberOfLines={2} style={styles.name}>
                  {item.name}
                </Text>
                <View style={[styles.streakPill, streak > 0 && styles.streakPillActive]}>
                  <Text style={[styles.streak, streak > 0 && styles.streakActive]}>
                    Seri: {streak} gün
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name} ${done ? 'işaretini geri al' : 'bugün yapıldı'}`}
                accessibilityState={{ checked: done }}
                onPress={() => (done ? undoToday(item.id) : markToday(item.id))}
                style={({ pressed }) => [
                  styles.mark,
                  done && styles.markDone,
                  pressScaleStyle(pressed),
                ]}
              >
                <Text style={[styles.markLabel, done && styles.markLabelDone]}>
                  {done ? '✓ Bugün' : 'Bugün yaptım'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name} sil`}
                onPress={() => removeHabit(item.id)}
                style={({ pressed }) => [styles.remove, pressScaleStyle(pressed)]}
              >
                <Text style={styles.removeLabel}>Sil</Text>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, backgroundColor: colors.background },
  title: { ...typography.headline, color: colors.text, marginBottom: spacing.md },
  formCard: {
    backgroundColor: colors.surface,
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
    backgroundColor: colors.surfaceCard,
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
  listContent: { gap: spacing.sm, paddingBottom: spacing.lg },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  empty: { color: colors.muted, textAlign: 'center', fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.card,
  },
  rowDone: {
    backgroundColor: colors.surface,
    borderColor: colors.primaryContainer,
  },
  info: { flex: 1, flexShrink: 1, alignItems: 'flex-start', gap: spacing.xs },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  streakPill: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  streakPillActive: {
    backgroundColor: colors.primaryContainer,
  },
  streak: { fontSize: 12, fontWeight: '700', color: colors.muted },
  streakActive: { color: colors.onPrimaryContainer },
  mark: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    backgroundColor: colors.surfaceCard,
  },
  markDone: { backgroundColor: colors.primary },
  markLabel: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  markLabelDone: { color: colors.onPrimary },
  remove: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  removeLabel: { color: colors.error, fontWeight: '600', fontSize: 13 },
});
