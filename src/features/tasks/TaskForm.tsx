import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '../../shared/ThemeProvider';
import { pressScaleStyle, radii, spacing, type ThemeColors } from '../../shared/theme';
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
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
          onChangeText={(text) => {
            setTitle(text);
            if (error) setError(null);
          }}
          onSubmitEditing={submit}
          maxLength={TITLE_MAX_LENGTH + 20}
          autoFocus={mode === 'edit'}
          style={[styles.input, styles.grow]}
        />
        <Pressable
          accessibilityRole="button"
          onPress={submit}
          style={({ pressed }) => [styles.primaryButton, pressScaleStyle(pressed)]}
        >
          <Text style={styles.primaryButtonText}>{labels.submit}</Text>
        </Pressable>
        {onCancel ? (
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={({ pressed }) => [styles.textButton, pressScaleStyle(pressed)]}
          >
            <Text style={styles.textButtonText}>Vazgeç</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.row, styles.spaced]}>
        <TextInput
          accessibilityLabel={labels.category}
          placeholder="Kategori, ör. Okul (isteğe bağlı)"
          placeholderTextColor={colors.muted}
          value={category}
          onChangeText={(text) => {
            setCategory(text);
            if (error) setError(null);
          }}
          maxLength={CATEGORY_MAX_LENGTH + 10}
          style={[styles.input, styles.grow, styles.small]}
        />
        <TextInput
          accessibilityLabel={labels.date}
          placeholder="Tarih GG.AA.YYYY"
          placeholderTextColor={colors.muted}
          value={dueDate}
          onChangeText={(text) => {
            setDueDate(text);
            if (error) setError(null);
          }}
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

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center' },
    spaced: { marginTop: spacing.sm },
    grow: { flex: 1 },
    editBox: {
      padding: spacing.md,
      borderRadius: radii.lg,
      backgroundColor: colors.surfaceContainer,
      borderWidth: 1,
      borderColor: colors.border,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 1,
      fontSize: 15,
      color: colors.text,
      backgroundColor: colors.surfaceCard,
    },
    small: { fontSize: 14, paddingVertical: spacing.xs + 2 },
    dateInput: { width: 140, marginLeft: spacing.sm },
    primaryButton: {
      marginLeft: spacing.sm,
      backgroundColor: colors.primary,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.md + 4,
      paddingVertical: spacing.sm + 2,
    },
    primaryButtonText: { color: colors.onPrimary, fontWeight: '800', fontSize: 14 },
    textButton: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
    textButtonText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
    error: { color: colors.error, fontSize: 13, marginTop: spacing.xs, fontWeight: '600' },
  });
}
