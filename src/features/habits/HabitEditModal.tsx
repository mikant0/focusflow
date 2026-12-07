import { useMemo, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useFadeSlideIn } from '../../shared/animations';
import { useAppTheme } from '../../shared/ThemeProvider';
import { pressScaleStyle, radii, spacing, type ThemeColors, typography } from '../../shared/theme';
import {
  currentStreak,
  HABIT_NAME_MAX,
  HABIT_NOTE_MAX,
  type Habit,
  type HabitUpdateInput,
  isDoneOn,
  longestStreak,
  normalizeWeeklyTarget,
  toDateKey,
} from './habitLogic';
import type { AddResult } from './useHabits';

export type HabitCardPalette = {
  cardBg: string;
  onCardBg: string;
  pillBg: string;
  onPillBg: string;
};

type Props = {
  habit: Habit;
  nowDate: Date;
  onSave: (input: HabitUpdateInput) => AddResult;
  onToggleToday: () => void;
  onDelete: () => void;
  onClose: () => void;
};

const TARGET_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export function HabitEditModal({
  habit,
  nowDate,
  onSave,
  onToggleToday,
  onDelete,
  onClose,
}: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [name, setName] = useState(habit.name);
  const [note, setNote] = useState(habit.note ?? '');
  const [weeklyTarget, setWeeklyTarget] = useState(normalizeWeeklyTarget(habit.weeklyTarget));
  const [error, setError] = useState<string | null>(null);

  const todayDone = isDoneOn(habit, toDateKey(nowDate));
  const streak = currentStreak(habit, nowDate);
  const bestStreak = longestStreak(habit);
  const sheetAnim = useFadeSlideIn(habit.id, 14, 210);

  const handleSave = () => {
    const result = onSave({ name, note, weeklyTarget });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.sheet, sheetAnim]}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <Text style={styles.title}>Alışkanlığı düzenle</Text>
              <Text style={styles.statsLine}>
                Güncel seri: {streak} gün · En uzun: {bestStreak} gün · Toplam:{' '}
                {habit.completions.length} gün
              </Text>
            </View>

            <Text style={styles.label}>Ad</Text>
            <TextInput
              accessibilityLabel="Alışkanlık adını düzenle"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (error) setError(null);
              }}
              maxLength={HABIT_NAME_MAX}
              placeholder="Örn. 2 litre su iç"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Text style={styles.label}>Not (isteğe bağlı)</Text>
            <TextInput
              accessibilityLabel="Alışkanlık notu"
              value={note}
              onChangeText={setNote}
              maxLength={HABIT_NOTE_MAX}
              placeholder="Örn. Sabah uyanınca 1 bardak"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <Text style={styles.label}>Haftalık hedef ({weeklyTarget} gün / hafta)</Text>
            <View style={styles.targetRow}>
              {TARGET_DAYS.map((count) => {
                const selected = weeklyTarget === count;
                return (
                  <Pressable
                    key={count}
                    accessibilityRole="radio"
                    accessibilityLabel={`Haftalık hedef ${count} gün`}
                    accessibilityState={{ selected }}
                    onPress={() => setWeeklyTarget(count)}
                    style={({ pressed }) => [
                      styles.targetChip,
                      selected && styles.targetChipSelected,
                      pressScaleStyle(pressed),
                    ]}
                  >
                    <Text style={[styles.targetText, selected && styles.targetTextSelected]}>
                      {count}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.quickActions}>
              <Pressable
                accessibilityRole="button"
                onPress={onToggleToday}
                style={({ pressed }) => [styles.quickButton, pressScaleStyle(pressed)]}
              >
                <Text style={styles.quickButtonText}>
                  {todayDone ? 'Bugünkü işareti kaldır' : 'Bugün yapıldı olarak işaretle'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${habit.name} modal sil`}
                onPress={() => {
                  onDelete();
                  onClose();
                }}
                style={({ pressed }) => [styles.deleteButton, pressScaleStyle(pressed)]}
              >
                <Text style={styles.deleteButtonText}>Alışkanlığı sil</Text>
              </Pressable>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.cancelButton, pressScaleStyle(pressed)]}
            >
              <Text style={styles.cancelText}>Vazgeç</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleSave}
              style={({ pressed }) => [styles.saveButton, pressScaleStyle(pressed)]}
            >
              <Text style={styles.saveText}>Kaydet</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    sheet: {
      backgroundColor: colors.surfaceCard,
      borderRadius: radii.xl,
      padding: spacing.lg,
      maxHeight: '88%',
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.md,
    },
    header: {
      gap: 4,
      marginBottom: spacing.xs,
    },
    title: {
      ...typography.title,
      color: colors.text,
    },
    statsLine: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.muted,
    },
    label: {
      ...typography.label,
      color: colors.muted,
      marginTop: spacing.md,
      marginBottom: spacing.xs,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      color: colors.text,
      backgroundColor: colors.surface,
      fontSize: 15,
    },
    error: {
      color: colors.error,
      fontSize: 13,
      fontWeight: '600',
      marginTop: spacing.xs,
    },
    targetRow: {
      flexDirection: 'row',
      gap: spacing.xs,
    },
    targetChip: {
      flex: 1,
      height: 38,
      borderRadius: radii.md,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    targetChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    targetText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    targetTextSelected: {
      color: colors.onPrimary,
    },
    quickActions: {
      marginTop: spacing.md,
      gap: spacing.xs,
    },
    quickButton: {
      backgroundColor: colors.secondaryContainer,
      borderRadius: radii.md,
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: spacing.md,
      alignItems: 'center',
    },
    quickButtonText: {
      color: colors.onSecondaryContainer,
      fontWeight: '700',
      fontSize: 13,
    },
    deleteButton: {
      backgroundColor: colors.errorContainer,
      borderRadius: radii.md,
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: spacing.md,
      alignItems: 'center',
    },
    deleteButtonText: {
      color: colors.onErrorContainer,
      fontWeight: '700',
      fontSize: 13,
    },
    footer: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingTop: spacing.xs,
    },
    cancelButton: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radii.pill,
      paddingVertical: spacing.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelText: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 14,
    },
    saveButton: {
      flex: 2,
      backgroundColor: colors.primary,
      borderRadius: radii.pill,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    saveText: {
      color: colors.onPrimary,
      fontWeight: '800',
      fontSize: 14,
    },
  });
}
