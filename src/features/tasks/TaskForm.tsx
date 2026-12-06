import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, spacing } from '../../shared/theme';
import { ChoiceChips } from './ChoiceChips';
import {
  CATEGORY_MAX_LENGTH,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type TaskInput,
  type TaskPriority,
  type TaskStatus,
} from './taskModel';

type Mode = 'add' | 'edit';

type Props = {
  mode: Mode;
  /** Düzenlemede mevcut değerler (tarih "GG.AA.YYYY" metni olarak). */
  initial?: TaskInput & { status: TaskStatus };
  /** Hata varsa mesajı, başarılıysa null döner. */
  onSubmit: (input: TaskInput) => string | null;
  onCancel?: () => void;
};

type Labels = { title: string; placeholder: string; category: string; date: string; submit: string };

const LABELS: Record<Mode, Labels> = {
  add: {
    title: 'Yeni görev başlığı',
    placeholder: 'Yeni görev ekle',
    category: 'Kategori',
    date: 'Bitiş tarihi',
    submit: 'Ekle',
  },
  edit: {
    title: 'Görev başlığını düzenle',
    placeholder: 'Görev başlığı',
    category: 'Kategoriyi düzenle',
    date: 'Bitiş tarihini düzenle',
    submit: 'Kaydet',
  },
};

const EMPTY: TaskInput & { status: TaskStatus } = {
  title: '',
  priority: 'medium',
  category: '',
  dueDate: '',
  status: 'todo',
};

/** Görev ekleme ve düzenleme formu; doğrulama taskModel'de yapılır. */
export function TaskForm({ mode, initial = EMPTY, onSubmit, onCancel }: Props) {
  const labels = LABELS[mode];
  const [title, setTitle] = useState(initial.title);
  const [priority, setPriority] = useState<TaskPriority>(initial.priority);
  const [category, setCategory] = useState(initial.category);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [status, setStatus] = useState<TaskStatus>(initial.status);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const input: TaskInput = { title, priority, category, dueDate };
    if (mode === 'edit') input.status = status;
    const message = onSubmit(input);
    setError(message);
    if (!message && mode === 'add') {
      setTitle('');
      setCategory('');
      setDueDate('');
      setPriority('medium');
    }
  };

  return (
    <View style={mode === 'edit' ? styles.editBox : undefined}>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel={labels.title}
          placeholder={labels.placeholder}
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={submit}
          maxLength={TITLE_MAX_LENGTH + 20}
          autoFocus={mode === 'edit'}
          style={[styles.input, styles.grow]}
        />
        <Pressable accessibilityRole="button" onPress={submit} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>{labels.submit}</Text>
        </Pressable>
        {onCancel ? (
          <Pressable accessibilityRole="button" onPress={onCancel} style={styles.textButton}>
            <Text style={styles.textButtonText}>Vazgeç</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.row, styles.spaced]}>
        <TextInput
          accessibilityLabel={labels.category}
          placeholder="Kategori (isteğe bağlı)"
          placeholderTextColor={colors.muted}
          value={category}
          onChangeText={setCategory}
          maxLength={CATEGORY_MAX_LENGTH + 10}
          style={[styles.input, styles.grow, styles.small]}
        />
        <TextInput
          accessibilityLabel={labels.date}
          placeholder="Tarih GG.AA.YYYY"
          placeholderTextColor={colors.muted}
          value={dueDate}
          onChangeText={setDueDate}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          style={[styles.input, styles.dateInput, styles.small]}
        />
      </View>

      <ChoiceChips
        label="Öncelik"
        options={TASK_PRIORITIES}
        labels={PRIORITY_LABELS}
        value={priority}
        onChange={setPriority}
      />
      {mode === 'edit' ? (
        <ChoiceChips
          label="Durum"
          options={TASK_STATUSES}
          labels={STATUS_LABELS}
          value={status}
          onChange={setStatus}
        />
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  spaced: { marginTop: spacing.sm },
  grow: { flex: 1 },
  editBox: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  small: { fontSize: 14, paddingVertical: spacing.xs },
  dateInput: { width: 140, marginLeft: spacing.sm },
  primaryButton: {
    marginLeft: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  primaryButtonText: { color: colors.background, fontWeight: '700', fontSize: 16 },
  textButton: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  textButtonText: { color: colors.muted, fontSize: 14 },
  error: { color: '#C92A2A', fontSize: 13, marginTop: spacing.xs },
});
