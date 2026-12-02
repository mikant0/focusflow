import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatDuration } from '../../shared/formatDuration';
import type { Task } from '../../shared/task';
import { colors, spacing } from '../../shared/theme';
import { SAMPLE_TASKS } from './sampleTasks';
import { totalFocusMs } from './sessions';
import { DEFAULT_BREAK_MINUTES, DEFAULT_FOCUS_MINUTES, validateDurationMinutes } from './timerLogic';
import { useFocusTimerContext } from './FocusTimerProvider';
import type { FocusTimer } from './useFocusTimer';

type Props = {
  /** Görev listesi; Esra'nın görev modülü birleşene kadar örnek görevler kullanılır. */
  tasks?: readonly Task[];
};

export function TimerScreen({ tasks = SAMPLE_TASKS }: Props) {
  const timer = useFocusTimerContext();
  const openTasks = tasks.filter((task) => !task.done);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(openTasks[0]?.id ?? null);
  const [minutesText, setMinutesText] = useState(String(DEFAULT_FOCUS_MINUTES));
  const [error, setError] = useState<string | null>(null);

  const { state } = timer;
  const activeTaskId = state.status === 'idle' ? selectedTaskId : state.taskId;
  const activeTask = tasks.find((task) => task.id === activeTaskId);

  const startFocus = () => {
    const result = timer.start('focus', selectedTaskId, minutesText);
    setError(result.ok ? null : result.error);
  };

  const startBreak = () => {
    timer.start('break', null, DEFAULT_BREAK_MINUTES);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Odak zamanlayıcı</Text>

      {state.status === 'idle' ? (
        <IdlePanel
          tasks={openTasks}
          selectedTaskId={selectedTaskId}
          onSelectTask={setSelectedTaskId}
          minutesText={minutesText}
          onChangeMinutes={(text) => {
            setMinutesText(text);
            setError(null);
          }}
          error={error}
          onStart={startFocus}
        />
      ) : (
        <ActivePanel
          timer={timer}
          taskTitle={activeTask?.title}
          onStartBreak={startBreak}
        />
      )}

      {activeTask ? (
        <Text style={styles.total}>
          Bu göreve toplam odak: {Math.round(totalFocusMs(timer.sessions, activeTask.id) / 60_000)} dk
        </Text>
      ) : null}
      <Text style={styles.muted}>Tamamlanan oturum: {timer.sessions.length}</Text>
    </ScrollView>
  );
}

type IdlePanelProps = {
  tasks: readonly Task[];
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  minutesText: string;
  onChangeMinutes: (text: string) => void;
  error: string | null;
  onStart: () => void;
};

function IdlePanel(props: IdlePanelProps) {
  const preview = validateDurationMinutes(props.minutesText);
  return (
    <View>
      <Text style={styles.time}>{formatDuration(preview.ok ? preview.minutes * 60 : 0)}</Text>

      <Text style={styles.label}>Görev</Text>
      {props.tasks.length === 0 ? <Text style={styles.muted}>Açık görev yok.</Text> : null}
      <View style={styles.chips}>
        {props.tasks.map((task) => (
          <Pressable
            key={task.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: task.id === props.selectedTaskId }}
            onPress={() => props.onSelectTask(task.id)}
            style={[styles.chip, task.id === props.selectedTaskId && styles.chipSelected]}
          >
            <Text style={task.id === props.selectedTaskId ? styles.chipTextSelected : styles.chipText}>
              {task.title}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Süre (dakika, 1–120)</Text>
      <TextInput
        accessibilityLabel="Süre (dakika)"
        keyboardType="number-pad"
        maxLength={3}
        value={props.minutesText}
        onChangeText={props.onChangeMinutes}
        style={styles.input}
      />
      {props.error ? <Text style={styles.error}>{props.error}</Text> : null}

      <Button label="Başlat" onPress={props.onStart} primary />
    </View>
  );
}

type ActivePanelProps = {
  timer: FocusTimer;
  taskTitle: string | undefined;
  onStartBreak: () => void;
};

function ActivePanel({ timer, taskTitle, onStartBreak }: ActivePanelProps) {
  const { state } = timer;
  if (state.status === 'idle') {
    return null;
  }
  const heading = state.mode === 'focus' ? `Odak: ${taskTitle ?? ''}` : 'Mola';

  if (state.status === 'finished') {
    return (
      <View>
        <Text style={styles.heading}>{heading}</Text>
        <Text style={styles.done}>{state.mode === 'focus' ? 'Oturum tamamlandı' : 'Mola bitti'}</Text>
        {state.mode === 'focus' ? (
          <Button label={`Mola başlat (${DEFAULT_BREAK_MINUTES} dk)`} onPress={onStartBreak} primary />
        ) : null}
        <Button label="Yeni oturum" onPress={timer.reset} />
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.time}>{formatDuration(Math.ceil(timer.remainingMs / 1000))}</Text>
      {state.status === 'running' ? (
        <Button label="Duraklat" onPress={timer.pause} primary />
      ) : (
        <Button label="Devam" onPress={timer.resume} primary />
      )}
      <Button label="İptal" onPress={timer.cancel} />
    </View>
  );
}

function Button({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, primary && styles.buttonPrimary]}
    >
      <Text style={primary ? styles.buttonTextPrimary : styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  heading: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  time: {
    fontSize: 64,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginVertical: spacing.lg,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.background,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.sm,
    fontSize: 16,
    color: colors.text,
  },
  error: {
    color: '#B91C1C',
    marginTop: spacing.xs,
  },
  done: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
    marginVertical: spacing.lg,
  },
  button: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  buttonText: {
    color: colors.text,
    fontWeight: '600',
  },
  buttonTextPrimary: {
    color: colors.background,
    fontWeight: '700',
  },
  total: {
    marginTop: spacing.xl,
    color: colors.text,
  },
  muted: {
    color: colors.muted,
    marginTop: spacing.xs,
  },
});
