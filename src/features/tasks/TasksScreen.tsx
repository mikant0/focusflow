import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, elevation, pressScaleStyle, radii, spacing, typography } from '../../shared/theme';
import { TaskForm } from './TaskForm';
import { TaskRow } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksScreen() {
  const { tasks, loaded, add, update, remove, toggle, cycleStatus, undoMessage, undoLast } =
    useTasks();

  const doneCount = tasks.filter((task) => task.done).length;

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

      <View style={styles.formCard}>
        <TaskForm mode="add" onSubmit={add} />
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={tasks}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            onToggle={toggle}
            onCycleStatus={cycleStatus}
            onRemove={remove}
            onUpdate={update}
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
        <View style={styles.undoBar}>
          <Text style={styles.undoText}>{undoMessage}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={undoLast}
            style={({ pressed }) => [styles.undoButton, pressScaleStyle(pressed)]}
          >
            <Text style={styles.undoButtonText}>Geri al</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
  list: { marginTop: spacing.md },
  listContent: { gap: spacing.sm, paddingBottom: spacing.lg },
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
