import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, spacing } from '../../shared/theme';
import { SyncStatusBanner, useOptionalSync } from '../auth';
import { currentStreak, type Habit, HABIT_NAME_MAX, isDoneOn, toDateKey } from './habitLogic';
import { useHabits } from './useHabits';

type Props = {
  /** Testlerde saati sabitlemek için. */
  now?: () => Date;
  initialHabits?: Habit[];
};

const defaultNow = () => new Date();

export function HabitsScreen({ now = defaultNow, initialHabits }: Props) {
  const sync = useOptionalSync();
  const { habits, addHabit, markToday, undoToday, removeHabit } = useHabits(now, initialHabits);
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

  const today = toDateKey(now());
  const syncBanner =
    sync?.snapshot && sync.snapshot.state !== 'synced' ? (
      <View style={styles.syncBanner}>
        <SyncStatusBanner snapshot={sync.snapshot} onRetry={() => void sync.retrySync()} />
      </View>
    ) : null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alışkanlıklar</Text>
      {syncBanner}

      <View style={styles.form}>
        <TextInput
          accessibilityLabel="Alışkanlık adı"
          placeholder="Örn. 2 litre su iç"
          value={name}
          onChangeText={setName}
          maxLength={HABIT_NAME_MAX}
          onSubmitEditing={handleAdd}
          style={styles.input}
        />
        <Pressable accessibilityRole="button" onPress={handleAdd} style={styles.addButton}>
          <Text style={styles.addLabel}>Ekle</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={habits}
        keyExtractor={(habit) => habit.id}
        ListEmptyComponent={
          <Text style={styles.empty}>Henüz alışkanlık yok. Yukarıdan bir tane ekle.</Text>
        }
        renderItem={({ item }) => {
          const done = isDoneOn(item, today);
          const streak = currentStreak(item, now());
          return (
            <View style={styles.row}>
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.streak}>Seri: {streak} gün</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name} ${done ? 'işaretini geri al' : 'bugün yapıldı'}`}
                accessibilityState={{ checked: done }}
                onPress={() => (done ? undoToday(item.id) : markToday(item.id))}
                style={[styles.mark, done && styles.markDone]}
              >
                <Text style={[styles.markLabel, done && styles.markLabelDone]}>
                  {done ? '✓ Bugün' : 'Bugün yaptım'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name} sil`}
                onPress={() => removeHabit(item.id)}
                style={styles.remove}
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
  container: { flex: 1, padding: spacing.md, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  syncBanner: { marginBottom: spacing.sm },
  form: { flexDirection: 'row', gap: spacing.sm },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    color: colors.text,
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  addLabel: { color: '#FFFFFF', fontWeight: '700' },
  error: { color: '#B91C1C', marginTop: spacing.xs },
  empty: { color: colors.muted, marginTop: spacing.lg, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  info: { flex: 1 },
  name: { fontSize: 16, color: colors.text },
  streak: { fontSize: 13, color: colors.muted, marginTop: 2 },
  mark: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  markDone: { backgroundColor: colors.primary },
  markLabel: { color: colors.primary, fontWeight: '600' },
  markLabelDone: { color: '#FFFFFF' },
  remove: { paddingHorizontal: spacing.xs },
  removeLabel: { color: colors.muted },
});
