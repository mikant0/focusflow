import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../../shared/theme';
import { formatDueDate, PRIORITY_LABELS, STATUS_LABELS, type Task, type TaskInput } from './taskModel';
import { TaskForm } from './TaskForm';

type Props = {
  task: Task;
  onToggle: (id: string) => void;
  onCycleStatus: (task: Task) => void;
  onRemove: (id: string) => void;
  /** Hata varsa mesajı, başarılıysa null döner. */
  onUpdate: (id: string, input: TaskInput) => string | null;
};

const STATUS_COLORS: Record<Task['status'], string> = {
  todo: colors.muted,
  doing: '#1971C2',
  done: '#2F9E44',
};

function details(task: Task): string {
  const parts = [`${PRIORITY_LABELS[task.priority]} öncelik`];
  if (task.category) parts.push(task.category);
  if (task.dueDate) parts.push(formatDueDate(task.dueDate));
  return parts.join(' · ');
}

export function TaskRow({ task, onToggle, onCycleStatus, onRemove, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);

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

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={`${task.title} tamamlandı`}
        onPress={() => onToggle(task.id)}
        style={[styles.checkbox, task.done && styles.checkboxDone]}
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
            style={[styles.status, { borderColor: STATUS_COLORS[task.status] }]}
          >
            <Text style={[styles.statusText, { color: STATUS_COLORS[task.status] }]}>
              {STATUS_LABELS[task.status]}
            </Text>
          </Pressable>
          <Text style={styles.meta}>{details(task)}</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={styles.action}>
        <Text style={styles.actionText}>Düzenle</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => onRemove(task.id)} style={styles.action}>
        <Text style={styles.actionDanger}>Sil</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  body: { flex: 1 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  checkboxDone: { backgroundColor: colors.primary },
  checkmark: { color: colors.background, fontWeight: '700' },
  title: { fontSize: 16, color: colors.text },
  titleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 2 },
  status: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: spacing.xs + 2,
    marginRight: spacing.xs,
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  meta: { fontSize: 12, color: colors.muted },
  action: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  actionText: { color: colors.muted, fontSize: 14 },
  actionDanger: { color: '#C92A2A', fontSize: 14 },
});
