import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../../shared/theme';
import { SyncStatusBanner, useOptionalSync } from '../auth';
import { TaskForm } from './TaskForm';
import { TaskRow } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksScreen() {
  const sync = useOptionalSync();
  const { tasks, loaded, add, update, remove, toggle, cycleStatus, undoMessage, undoLast } =
    useTasks();

  const doneCount = tasks.filter((task) => task.done).length;
  const syncBanner =
    sync?.snapshot && sync.snapshot.state !== 'synced' ? (
      <View style={styles.syncBanner}>
        <SyncStatusBanner snapshot={sync.snapshot} onRetry={() => void sync.retrySync()} />
      </View>
    ) : null;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Görevler</Text>
      <Text style={styles.summary}>
        {doneCount} / {tasks.length} tamamlandı
      </Text>
      {syncBanner}

      <TaskForm mode="add" onSubmit={add} />

      <FlatList
        style={styles.list}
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
            <Text style={styles.empty}>Henüz görev yok. Yukarıdan ekleyebilirsin.</Text>
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
      />

      {undoMessage ? (
        <View style={styles.undoBar}>
          <Text style={styles.undoText}>{undoMessage}</Text>
          <Pressable accessibilityRole="button" onPress={undoLast} style={styles.undoButton}>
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
  heading: { fontSize: 24, fontWeight: '700', color: colors.text },
  summary: { fontSize: 14, color: colors.muted, marginBottom: spacing.md },
  syncBanner: { marginBottom: spacing.sm },
  list: { marginTop: spacing.sm },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
  undoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.text,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  undoText: { color: colors.background, fontSize: 14 },
  undoButton: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  undoButtonText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
});
