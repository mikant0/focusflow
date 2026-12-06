import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatDuration } from '../../shared/formatDuration';
import type { Task } from '../../shared/task';
import { colors, elevation, pressScaleStyle, radii, spacing, typography } from '../../shared/theme';
import { useFocusTimerContext } from './FocusTimerProvider';
import { SAMPLE_TASKS } from './sampleTasks';
import { totalFocusMs } from './sessions';
import { DEFAULT_BREAK_MINUTES, DEFAULT_FOCUS_MINUTES, validateDurationMinutes } from './timerLogic';
import type { FocusTimer } from './useFocusTimer';

type Props = {
  /** Görev listesi; Esra'nın görev modülü birleşene kadar örnek görevler kullanılır. */
  tasks?: readonly Task[];
};

function resolveSelectedTaskId(
  openTasks: readonly Task[],
  selectedTaskId: string | null
): string | null {
  return openTasks.some((task) => task.id === selectedTaskId)
    ? selectedTaskId
    : (openTasks[0]?.id ?? null);
}

export function TimerScreen({ tasks = SAMPLE_TASKS }: Props) {
  const timer = useFocusTimerContext();
  const openTasks = tasks.filter((task) => !task.done);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(openTasks[0]?.id ?? null);
  const [minutesText, setMinutesText] = useState(String(DEFAULT_FOCUS_MINUTES));
  const [error, setError] = useState<string | null>(null);

  const { state } = timer;
  const effectiveSelectedTaskId = resolveSelectedTaskId(openTasks, selectedTaskId);
  const activeTaskId = state.status === 'idle' ? effectiveSelectedTaskId : state.taskId;
  const activeTask = tasks.find((task) => task.id === activeTaskId);

  const startFocus = () => {
    const result = timer.start('focus', effectiveSelectedTaskId, minutesText);
    setError(result.ok ? null : result.error);
  };

  const startBreak = () => {
    timer.start('break', null, DEFAULT_BREAK_MINUTES);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Odak zamanlayıcı</Text>

      {state.status === 'idle' ? (
        <IdlePanel
          tasks={openTasks}
          selectedTaskId={effectiveSelectedTaskId}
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
        <ActivePanel timer={timer} taskTitle={activeTask?.title} onStartBreak={startBreak} />
      )}

      <View style={styles.statsCard}>
        {activeTask ? (
          <Text style={styles.total}>
            Bu göreve toplam odak: {Math.round(totalFocusMs(timer.sessions, activeTask.id) / 60_000)}{' '}
            dk
          </Text>
        ) : null}
        <Text style={styles.muted}>Tamamlanan oturum: {timer.sessions.length}</Text>
      </View>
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
    <View style={styles.section}>
      <View style={styles.heroCard}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>Odak Modu</Text>
        </View>
        <Text style={styles.time}>{formatDuration(preview.ok ? preview.minutes * 60 : 0)}</Text>
      </View>

      <View style={styles.configCard}>
        <Text style={styles.label}>Görev</Text>
        {props.tasks.length === 0 ? <Text style={styles.muted}>Açık görev yok.</Text> : null}
        <View style={styles.chips}>
          {props.tasks.map((task) => {
            const selected = task.id === props.selectedTaskId;
            return (
              <Pressable
                key={task.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => props.onSelectTask(task.id)}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipSelected,
                  pressScaleStyle(pressed),
                ]}
              >
                <Text style={selected ? styles.chipTextSelected : styles.chipText}>{task.title}</Text>
              </Pressable>
            );
          })}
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
  const isBreak = state.mode === 'break';

  if (state.status === 'finished') {
    return (
      <View style={[styles.heroCard, isBreak ? styles.heroBreak : styles.heroActive]}>
        <Text style={styles.heading}>{heading}</Text>
        <Text style={styles.done}>
          {state.mode === 'focus' ? 'Oturum tamamlandı' : 'Mola bitti'}
        </Text>
        <View style={styles.actions}>
          {state.mode === 'focus' ? (
            <Button
              label={`Mola başlat (${DEFAULT_BREAK_MINUTES} dk)`}
              onPress={onStartBreak}
              primary
            />
          ) : null}
          <Button label="Yeni oturum" onPress={timer.reset} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.heroCard, isBreak ? styles.heroBreak : styles.heroActive]}>
      <Text style={styles.heading}>{heading}</Text>
      <Text style={styles.time}>{formatDuration(Math.ceil(timer.remainingMs / 1000))}</Text>
      <View style={styles.actions}>
        {state.status === 'running' ? (
          <Button label="Duraklat" onPress={timer.pause} primary />
        ) : (
          <Button label="Devam" onPress={timer.resume} primary />
        )}
        <Button label="İptal" onPress={timer.cancel} />
      </View>
    </View>
  );
}

function Button({
  label,
  onPress,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.buttonPrimary,
        pressScaleStyle(pressed),
      ]}
    >
      <Text style={primary ? styles.buttonTextPrimary : styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  title: {
    ...typography.headline,
    color: colors.text,
  },
  section: {
    gap: spacing.md,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.card,
  },
  heroActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  heroBreak: {
    backgroundColor: colors.tertiaryContainer,
    borderColor: colors.tertiary,
  },
  heroBadge: {
    backgroundColor: colors.primaryContainer,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  heroBadgeText: {
    ...typography.label,
    color: colors.onPrimaryContainer,
  },
  configCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heading: {
    ...typography.title,
    color: colors.onPrimaryContainer,
    textAlign: 'center',
  },
  time: {
    ...typography.display,
    color: colors.text,
    textAlign: 'center',
    marginVertical: spacing.md,
    fontVariant: ['tabular-nums'],
  },
  label: {
    ...typography.label,
    color: colors.muted,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceCard,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    backgroundColor: colors.surfaceCard,
  },
  error: {
    color: colors.error,
    marginTop: spacing.xs,
    fontWeight: '600',
  },
  done: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.onPrimaryContainer,
    textAlign: 'center',
    marginVertical: spacing.lg,
  },
  actions: {
    width: '100%',
  },
  button: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
    backgroundColor: colors.surfaceCard,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  buttonText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 15,
  },
  buttonTextPrimary: {
    color: colors.onPrimary,
    fontWeight: '800',
    fontSize: 15,
  },
  statsCard: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  total: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
});
