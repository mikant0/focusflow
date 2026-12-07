import { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSpringPop } from '../../shared/animations';
import { useAppTheme } from '../../shared/ThemeProvider';
import {
  pressScaleStyle,
  radii,
  spacing,
  type ThemeColors,
  type ThemeElevation,
} from '../../shared/theme';
import { formatFocusTotal } from './focusTotals';
import { TaskForm } from './TaskForm';
import { formatDueDate, PRIORITY_LABELS, STATUS_LABELS, type Task, type TaskInput } from './taskModel';

type Props = {
  task: Task;
  onToggle: (id: string) => void;
  onCycleStatus: (task: Task) => void;
  onRemove: (id: string) => void;
  /** Hata varsa mesajı, başarılıysa null döner. */
  onUpdate: (id: string, input: TaskInput) => string | null;
  /** Bu göreve kaydedilmiş toplam odak süresi (ms). */
  focusMs?: number;
  /** Verilirse tamamlanmamış görevde "Odağa başla" kısayolu gösterilir. */
  onStartFocus?: (id: string) => void;
};

/** Görev satırının altındaki odak satırı: toplam süre ve "Odağa başla" kısayolu. */
function FocusLine({
  task,
  focusMs,
  onStartFocus,
  styles,
}: {
  task: Task;
  focusMs: number;
  onStartFocus?: (id: string) => void;
  styles: ReturnType<typeof createStyles>;
}) {
  const total = formatFocusTotal(focusMs);
  const canStart = Boolean(onStartFocus) && !task.done;
  if (!total && !canStart) {
    return null;
  }
  return (
    <View style={styles.focusRow}>
      {canStart ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${task.title} için odağa başla`}
          onPress={() => onStartFocus?.(task.id)}
          style={({ pressed }) => [styles.focusButton, pressScaleStyle(pressed)]}
        >
          <Text style={styles.focusButtonText}>▶ Odağa başla</Text>
        </Pressable>
      ) : null}
      {total ? <Text style={styles.focusTotal}>⏱ Toplam odak: {total}</Text> : null}
    </View>
  );
}

function getStatusBadgeColors(
  colors: ThemeColors
): Record<Task['status'], { bg: string; text: string }> {
  return {
    todo: { bg: colors.surfaceContainer, text: colors.muted },
    doing: { bg: colors.infoContainer, text: colors.onInfoContainer },
    done: { bg: colors.tertiaryContainer, text: colors.onTertiaryContainer },
  };
}

function details(task: Task): string {
  const parts = [`${PRIORITY_LABELS[task.priority]} öncelik`];
  if (task.category) parts.push(task.category);
  if (task.dueDate) parts.push(formatDueDate(task.dueDate));
  return parts.join(' · ');
}

export function TaskRow({
  task,
  onToggle,
  onCycleStatus,
  onRemove,
  onUpdate,
  focusMs = 0,
  onStartFocus,
}: Props) {
  const { colors, elevation } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);
  const [editing, setEditing] = useState(false);
  const rowPop = useSpringPop(task.done, 0.93);

  if (editing) {
    return (
      <TaskForm
        mode="edit"
        initial={{
          title: task.title,
          priority: task.priority,
          category: task.category,
          dueDate: formatDueDate(task.dueDate),
          status: task.status,
        }}
        onSubmit={(input) => {
          const message = onUpdate(task.id, input);
          if (!message) setEditing(false);
          return message;
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  const badgePalette = getStatusBadgeColors(colors)[task.status];

  return (
    <Animated.View style={[styles.row, task.done && styles.rowDone, rowPop]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={`${task.title} tamamlandı`}
        onPress={() => onToggle(task.id)}
        style={({ pressed }) => [
          styles.checkbox,
          task.done && styles.checkboxDone,
          pressScaleStyle(pressed),
        ]}
      >
        {task.done ? <Text style={styles.checkmark}>✓</Text> : null}
      </Pressable>
      <View style={styles.body}>
        <Text style={[styles.title, task.done && styles.titleDone]}>{task.title}</Text>
        <View style={styles.metaRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Durum: ${STATUS_LABELS[task.status]}, değiştir`}
            onPress={() => onCycleStatus(task)}
            style={({ pressed }) => [
              styles.status,
              { backgroundColor: badgePalette.bg },
              pressScaleStyle(pressed),
            ]}
          >
            <Text style={[styles.statusText, { color: badgePalette.text }]}>
              {STATUS_LABELS[task.status]}
            </Text>
          </Pressable>
          <Text style={styles.meta}>{details(task)}</Text>
        </View>
        <FocusLine task={task} focusMs={focusMs} onStartFocus={onStartFocus} styles={styles} />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setEditing(true)}
        style={({ pressed }) => [styles.action, pressScaleStyle(pressed)]}
      >
        <Text style={styles.actionText}>Düzenle</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => onRemove(task.id)}
        style={({ pressed }) => [styles.action, pressScaleStyle(pressed)]}
      >
        <Text style={styles.actionDanger}>Sil</Text>
      </Pressable>
    </Animated.View>
  );
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing.md,
      borderRadius: radii.lg,
      backgroundColor: colors.surfaceCard,
      borderWidth: 1,
      borderColor: colors.border,
      ...elevation.card,
    },
    rowDone: {
      backgroundColor: colors.surface,
    },
    body: { flex: 1, flexShrink: 1 },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: radii.xs,
      borderWidth: 2,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.sm + 2,
      backgroundColor: colors.surfaceCard,
    },
    checkboxDone: { backgroundColor: colors.primary },
    checkmark: { color: colors.onPrimary, fontWeight: '800', fontSize: 13 },
    title: { fontSize: 16, fontWeight: '600', color: colors.text },
    titleDone: { color: colors.muted, textDecorationLine: 'line-through' },
    metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 4, gap: 6 },
    status: {
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
    },
    statusText: { fontSize: 12, fontWeight: '700' },
    meta: { fontSize: 12, color: colors.muted },
    focusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      marginTop: spacing.xs + 2,
      gap: spacing.sm,
    },
    focusButton: {
      backgroundColor: colors.primaryContainer,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 3,
    },
    focusButtonText: { color: colors.onPrimaryContainer, fontSize: 12, fontWeight: '800' },
    focusTotal: { fontSize: 12, fontWeight: '600', color: colors.muted },
    action: { paddingHorizontal: spacing.xs + 2, paddingVertical: spacing.xs },
    actionText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
    actionDanger: { color: colors.error, fontSize: 13, fontWeight: '600' },
  });
}
