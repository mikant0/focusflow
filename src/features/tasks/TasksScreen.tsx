import { useMemo } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { triggerSmoothLayout, useFadeSlideIn } from '../../shared/animations';
import { useAppTheme } from '../../shared/ThemeProvider';
import {
  pressScaleStyle,
  radii,
  spacing,
  type ThemeColors,
  type ThemeElevation,
  typography,
} from '../../shared/theme';
import { useAppNavigation } from '../../shared/navigation';
import { SyncStatusBanner, useOptionalSync } from '../auth';
import { useOptionalFocusTimer } from '../timer/FocusTimerProvider';
import { focusTotalsByTask } from './focusTotals';
import { TaskForm } from './TaskForm';
import { TaskRow } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksScreen() {
  const { colors, elevation } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);
  const sync = useOptionalSync();
  const { tasks, loaded, add, update, remove, toggle, cycleStatus, undoMessage, undoLast } =
    useTasks();
  // Görev başına toplam odak süresi İlker'in zamanlayıcısının oturum kayıtlarından gelir.
  const sessions = useOptionalFocusTimer()?.sessions;
  const focusTotals = useMemo(() => focusTotalsByTask(sessions ?? []), [sessions]);
  const navigation = useAppNavigation();
  const startFocus = navigation ? (taskId: string) => navigation.openFocus(taskId) : undefined;

  const doneCount = tasks.filter((task) => task.done).length;
  const syncBanner =
    sync?.snapshot && sync.snapshot.state !== 'synced' ? (
      <View style={styles.syncBanner}>
        <SyncStatusBanner snapshot={sync.snapshot} onRetry={() => void sync.retrySync()} />
      </View>
    ) : null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Görevler</Text>
        <View style={styles.summaryPill}>
          <Text style={styles.summary}>
            {doneCount} / {tasks.length} tamamlandı
          </Text>
        </View>
      </View>
      {syncBanner}

      <View style={styles.formCard}>
        <TaskForm
          mode="add"
          onSubmit={(input) => {
            triggerSmoothLayout();
            return add(input);
          }}
        />
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={tasks}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            onToggle={(id) => {
              triggerSmoothLayout();
              toggle(id);
            }}
            onCycleStatus={(task) => {
              triggerSmoothLayout();
              cycleStatus(task);
            }}
            onRemove={(id) => {
              triggerSmoothLayout();
              remove(id);
            }}
            onUpdate={(id, input) => {
              triggerSmoothLayout();
              return update(id, input);
            }}
            focusMs={focusTotals.get(item.id) ?? 0}
            onStartFocus={startFocus}
          />
        )}
        ListEmptyComponent={
          loaded ? (
            <View style={styles.emptyCard}>
              <Text style={styles.empty}>Henüz görev yok. Yukarıdan ekleyebilirsin.</Text>
            </View>
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
      />

      {undoMessage ? (
        <UndoBanner
          message={undoMessage}
          onUndo={() => {
            triggerSmoothLayout();
            undoLast();
          }}
          styles={styles}
        />
      ) : null}
    </View>
  );
}

function UndoBanner({
  message,
  onUndo,
  styles,
}: {
  message: string;
  onUndo: () => void;
  styles: ReturnType<typeof createStyles>;
}) {
  const animStyle = useFadeSlideIn(message, 12, 180);
  return (
    <Animated.View style={[styles.undoBar, animStyle]}>
      <Text style={styles.undoText}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onUndo}
        style={({ pressed }) => [styles.undoButton, pressScaleStyle(pressed)]}
      >
        <Text style={styles.undoButtonText}>Geri al</Text>
      </Pressable>
    </Animated.View>
  );
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    container: {
      flex: 1,
      padding: spacing.lg,
      backgroundColor: colors.background,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    heading: { ...typography.headline, color: colors.text },
    summaryPill: {
      backgroundColor: colors.primaryContainer,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs + 2,
    },
    summary: { ...typography.label, color: colors.onPrimaryContainer },
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    syncBanner: { marginBottom: spacing.sm },
    list: { marginTop: spacing.md },
    listContent: { gap: spacing.sm, paddingBottom: 108 },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      alignItems: 'center',
    },
    empty: { color: colors.muted, textAlign: 'center', fontSize: 14 },
    undoBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.inverseSurface,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      marginTop: spacing.sm,
      marginBottom: 80,
      ...elevation.floating,
    },
    undoText: {
      flex: 1,
      marginRight: spacing.sm,
      color: colors.inverseOnSurface,
      fontSize: 14,
      fontWeight: '500',
    },
    undoButton: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
    undoButtonText: { color: colors.inversePrimary, fontWeight: '800', fontSize: 14 },
  });
}
