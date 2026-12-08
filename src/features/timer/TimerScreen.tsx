import { type ReactNode, useMemo, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  triggerSmoothLayout,
  useFadeSlideIn,
  usePressSpring,
  useSpringPop,
} from '../../shared/animations';
import { formatDuration } from '../../shared/formatDuration';
import type { Task } from '../../shared/task';
import { useTasks } from '../tasks/useTasks';
import { useAppTheme } from '../../shared/ThemeProvider';
import {
  pressScaleStyle,
  radii,
  spacing,
  type ThemeColors,
  type ThemeElevation,
  typography,
} from '../../shared/theme';
import { type FocusTimerContextValue, useFocusTimerContext } from './FocusTimerProvider';
import { totalFocusMs } from './sessions';
import { useFocusRequest } from './useFocusRequest';

type Props = {
  /** Görev listesi; Esra'nın görev modülü birleşene kadar örnek görevler kullanılır. */
  tasks?: readonly Task[];
};

const RING_SIZE = 256;
const RING_STROKE = 14;

type TomatoPalette = {
  activePrimary: string;
  activeOnPrimary: string;
  secondaryBg: string;
  secondaryText: string;
  trackColor: string;
  nextTimeColor: string;
};

function resolveTomatoPalette(
  isBreak: boolean,
  isDark: boolean,
  colors: ThemeColors,
): TomatoPalette {
  const breakColors = isDark
    ? {
        primary: '#A8C7FA',
        onPrimary: '#062E6F',
        secondaryBg: '#2A3F5F',
        secondaryText: '#D3E3FD',
        trackColor: '#2A3A4E',
      }
    : {
        primary: '#2E5B88',
        onPrimary: '#FFFFFF',
        secondaryBg: '#D6E6F7',
        secondaryText: '#0C2D4D',
        trackColor: '#CFDCEB',
      };

  if (isBreak) {
    return {
      activePrimary: breakColors.primary,
      activeOnPrimary: breakColors.onPrimary,
      secondaryBg: breakColors.secondaryBg,
      secondaryText: breakColors.secondaryText,
      trackColor: breakColors.trackColor,
      nextTimeColor: colors.primary,
    };
  }
  return {
    activePrimary: colors.primary,
    activeOnPrimary: colors.onPrimary,
    secondaryBg: colors.secondaryContainer,
    secondaryText: colors.onSecondaryContainer,
    trackColor: colors.surfaceContainerHigh,
    nextTimeColor: breakColors.primary,
  };
}

function resolveSelectedTaskId(
  openTasks: readonly Task[],
  selectedTaskId: string | null,
): string | null {
  return openTasks.some((task) => task.id === selectedTaskId)
    ? selectedTaskId
    : (openTasks[0]?.id ?? null);
}

function computeElapsedProgress(remainingMs: number, durationMs: number): number {
  if (durationMs <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, 1 - remainingMs / durationMs));
}

function NextUpNotice({
  isBreakActive,
  focusMinutes,
  breakMinutes,
  nextTimeColor,
  styles,
}: {
  isBreakActive: boolean;
  focusMinutes: number;
  breakMinutes: number;
  nextTimeColor: string;
  styles: TimerStyles;
}) {
  return (
    <View style={styles.nextUpBox}>
      <Text style={styles.nextUpLabel}>Sıradaki</Text>
      <Text style={[styles.nextUpTime, { color: nextTimeColor }]}>
        {formatDuration((isBreakActive ? focusMinutes : breakMinutes) * 60)}
      </Text>
      <Text style={styles.nextUpValue}>{isBreakActive ? 'Odak Oturumu' : 'Kısa Mola'}</Text>
    </View>
  );
}

function TimerStatsCard({
  activeTask,
  sessions,
  styles,
}: {
  activeTask: Task | undefined;
  sessions: FocusTimerContextValue['sessions'];
  styles: TimerStyles;
}) {
  return (
    <View style={styles.statsCard}>
      {activeTask ? (
        <Text style={styles.total}>
          Bu göreve toplam odak: {Math.round(totalFocusMs(sessions, activeTask.id) / 60_000)} dk
        </Text>
      ) : null}
      <Text style={styles.muted}>Tamamlanan oturum: {sessions.length}</Text>
    </View>
  );
}

function DropdownMenuList({
  openTasks,
  selectedId,
  styles,
  onSelect,
}: {
  openTasks: readonly Task[];
  selectedId: string | undefined;
  styles: TimerStyles;
  onSelect: (id: string) => void;
}) {
  const animStyle = useFadeSlideIn('open', -12, 190);
  const menuPop = useSpringPop('open', 0.94);
  return (
    <Animated.View
      testID="timer-task-dropdown-menu"
      style={[styles.dropdownMenu, animStyle, menuPop]}
    >
      {openTasks.map((task) => {
        const selected = task.id === selectedId;
        return (
          <Pressable
            key={task.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onSelect(task.id)}
            style={({ pressed }) => [
              styles.dropdownOption,
              selected && styles.dropdownOptionSelected,
              pressScaleStyle(pressed),
            ]}
          >
            <Text
              numberOfLines={1}
              style={selected ? styles.dropdownOptionTextSelected : styles.dropdownOptionText}
            >
              {task.title}
            </Text>
            {selected ? <Text style={styles.dropdownCheck}>✓</Text> : null}
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

function TaskDropdown({
  openTasks,
  selectedTask,
  locked,
  styles,
  onSelectTask,
}: {
  openTasks: readonly Task[];
  selectedTask: Task | undefined;
  locked: boolean;
  styles: TimerStyles;
  onSelectTask: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);

  if (openTasks.length === 0) {
    return (
      <View style={styles.dropdownWrap}>
        <View style={styles.dropdownEmpty}>
          <Text style={styles.muted}>Açık görev yok.</Text>
          <Text style={styles.muted}>Görevler sekmesinden bir görev ekle.</Text>
        </View>
      </View>
    );
  }

  const expanded = open && !locked;

  return (
    <View style={styles.dropdownWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Görev seçimi"
        accessibilityState={{ expanded, disabled: locked }}
        disabled={locked}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [
          styles.dropdownTrigger,
          locked && styles.dropdownLocked,
          pressScaleStyle(pressed),
        ]}
      >
        <View style={styles.dropdownTriggerInfo}>
          <Text style={styles.dropdownTag}>Görev</Text>
          <Text numberOfLines={1} style={styles.dropdownValue}>
            {selectedTask?.title ?? 'Görev seç'}
          </Text>
        </View>
        {locked ? null : <Text style={styles.dropdownArrow}>{expanded ? '▴' : '▾'}</Text>}
      </Pressable>

      {expanded ? (
        <DropdownMenuList
          openTasks={openTasks}
          selectedId={selectedTask?.id}
          styles={styles}
          onSelect={(id) => {
            onSelectTask(id);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

function resolveHeaderSubtitle(
  status: FocusTimerContextValue['state']['status'],
  mode: 'focus' | 'break' | null,
  taskTitle: string | undefined,
): string | null {
  if (status === 'idle') {
    return null;
  }
  return mode === 'break' ? 'Mola' : `Odak: ${taskTitle ?? ''}`;
}

function TimerView({ tasks }: { tasks: readonly Task[] }) {
  const { colors, elevation, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);
  const timer = useFocusTimerContext();
  const openTasks = tasks.filter((task) => !task.done);
  // Görevler ekranındaki "Odağa başla" kısayolundan gelindiyse o görev seçili açılır.
  const [selectedTaskId, setSelectedTaskId] = useFocusRequest(openTasks);
  const [error, setError] = useState<string | null>(null);

  const { state, focusMinutes, breakMinutes } = timer;
  const effectiveSelectedTaskId = resolveSelectedTaskId(openTasks, selectedTaskId);
  const activeTaskId = state.status === 'idle' ? effectiveSelectedTaskId : state.taskId;
  const activeTask = tasks.find((task) => task.id === activeTaskId);
  const isBreakActive = state.status !== 'idle' && state.mode === 'break';
  const palette = resolveTomatoPalette(isBreakActive, isDark, colors);
  const subtitle = resolveHeaderSubtitle(
    state.status,
    state.status === 'idle' ? null : state.mode,
    activeTask?.title,
  );

  const startFocus = () => {
    triggerSmoothLayout(200);
    const result = timer.start('focus', effectiveSelectedTaskId, focusMinutes);
    setError(result.ok ? null : result.error);
  };

  const startBreak = () => {
    triggerSmoothLayout(200);
    timer.prepareBreak(breakMinutes);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.activePrimary }]}>Odak zamanlayıcı</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      <TaskDropdown
        openTasks={openTasks}
        selectedTask={activeTask}
        locked={state.status !== 'idle'}
        styles={styles}
        onSelectTask={(id) => {
          setSelectedTaskId(id);
          setError(null);
        }}
      />

      {state.status === 'idle' ? (
        <IdlePanel
          styles={styles}
          colors={colors}
          palette={palette}
          focusMinutes={focusMinutes}
          error={error}
          onStart={startFocus}
          onSkipToBreak={startBreak}
        />
      ) : (
        <ActivePanel
          styles={styles}
          colors={colors}
          palette={palette}
          timer={timer}
          onStartBreak={startBreak}
        />
      )}

      <NextUpNotice
        isBreakActive={isBreakActive}
        focusMinutes={focusMinutes}
        breakMinutes={breakMinutes}
        nextTimeColor={palette.nextTimeColor}
        styles={styles}
      />
      <TimerStatsCard activeTask={activeTask} sessions={timer.sessions} styles={styles} />
    </ScrollView>
  );
}

type TimerStyles = ReturnType<typeof createStyles>;

function PlayGlyph({ color, styles }: { color: string; styles: TimerStyles }) {
  return <View style={[styles.playTriangle, { borderLeftColor: color }]} />;
}

function PauseGlyph({ color, styles }: { color: string; styles: TimerStyles }) {
  return (
    <View style={styles.pauseBars}>
      <View style={[styles.pauseBar, { backgroundColor: color }]} />
      <View style={[styles.pauseBar, { backgroundColor: color }]} />
    </View>
  );
}

function SkipGlyph({ color, styles }: { color: string; styles: TimerStyles }) {
  return (
    <View style={styles.skipWrap}>
      <View style={[styles.skipTriangle, { borderLeftColor: color }]} />
      <View style={[styles.skipBar, { backgroundColor: color }]} />
    </View>
  );
}

function RingArcHalf({
  side,
  degrees,
  color,
}: {
  side: 'left' | 'right';
  degrees: number;
  color: string;
}) {
  if (degrees <= 0) {
    return null;
  }
  const half = RING_SIZE / 2;
  const isRight = side === 'right';
  const baseHalfBorders = isRight
    ? {
        borderTopColor: color,
        borderRightColor: color,
        borderBottomColor: 'transparent',
        borderLeftColor: 'transparent',
      }
    : {
        borderTopColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: color,
        borderLeftColor: color,
      };

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: isRight ? half : 0,
        width: half,
        height: RING_SIZE,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: isRight ? -half : 0,
          width: RING_SIZE,
          height: RING_SIZE,
          borderRadius: half,
          borderWidth: RING_STROKE,
          transform: [{ rotate: `${-135 + degrees}deg` }],
          ...baseHalfBorders,
        }}
      />
    </View>
  );
}

function RingEndCaps({ progress, color }: { progress: number; color: string }) {
  if (progress <= 0) {
    return null;
  }
  const radius = RING_SIZE / 2 - RING_STROKE / 2;
  const capOffset = RING_STROKE / 2;
  const tipAngle = progress * 2 * Math.PI - Math.PI / 2;
  const center = RING_SIZE / 2;
  const tipLeft = center + radius * Math.cos(tipAngle) - capOffset;
  const tipTop = center + radius * Math.sin(tipAngle) - capOffset;

  return (
    <>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: center - capOffset,
          width: RING_STROKE,
          height: RING_STROKE,
          borderRadius: capOffset,
          backgroundColor: color,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: tipTop,
          left: tipLeft,
          width: RING_STROKE,
          height: RING_STROKE,
          borderRadius: capOffset,
          backgroundColor: color,
        }}
      />
    </>
  );
}

function CircularProgressRing({
  progress,
  trackColor,
  activeColor,
  fillColor,
  pulseKey,
  styles,
  children,
}: {
  progress: number;
  trackColor: string;
  activeColor: string;
  fillColor: string;
  pulseKey?: unknown;
  styles: TimerStyles;
  children: ReactNode;
}) {
  const rightDegrees = Math.min(progress, 0.5) * 360;
  const leftDegrees = Math.max(0, progress - 0.5) * 360;
  const ringPop = useSpringPop(pulseKey, 0.92);

  return (
    <Animated.View style={[styles.ringWrap, ringPop]}>
      <View style={[styles.ringContainer, { backgroundColor: fillColor }]}>
        <View style={[styles.ringTrack, { borderColor: trackColor }]} />
        <RingArcHalf side="right" degrees={rightDegrees} color={activeColor} />
        <RingArcHalf side="left" degrees={leftDegrees} color={activeColor} />
        <RingEndCaps progress={progress} color={activeColor} />
        <View style={styles.ringInner}>{children}</View>
      </View>
    </Animated.View>
  );
}

function TomatoExpressiveControls({
  primaryLabel,
  primaryGlyph,
  secondaryLabel,
  secondaryDisabled,
  skipLabel,
  palette,
  onPrimary,
  onSecondary,
  onSkip,
  styles,
}: {
  primaryLabel: string;
  primaryGlyph: 'play' | 'pause';
  secondaryLabel: string;
  secondaryDisabled?: boolean;
  skipLabel: string;
  palette: TomatoPalette;
  onPrimary: () => void;
  onSecondary: () => void;
  onSkip: () => void;
  styles: TimerStyles;
}) {
  const primaryPress = usePressSpring(0.92);
  const resetPress = usePressSpring(0.88);
  const skipPress = usePressSpring(0.9);

  return (
    <View style={styles.tomatoControlRow}>
      <Animated.View style={[styles.tomatoPrimarySlot, primaryPress.pressStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={primaryLabel}
          onPress={onPrimary}
          {...primaryPress.pressHandlers}
          style={[styles.tomatoPrimarySquircle, { backgroundColor: palette.activePrimary }]}
        >
          {primaryGlyph === 'pause' ? (
            <PauseGlyph color={palette.activeOnPrimary} styles={styles} />
          ) : (
            <PlayGlyph color={palette.activeOnPrimary} styles={styles} />
          )}
          <Text style={[styles.tomatoPrimaryLabel, { color: palette.activeOnPrimary }]}>
            {primaryLabel}
          </Text>
        </Pressable>
      </Animated.View>

      <Animated.View style={resetPress.pressStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={secondaryLabel}
          disabled={secondaryDisabled}
          onPress={onSecondary}
          {...resetPress.pressHandlers}
          style={[
            styles.tomatoResetCircle,
            { backgroundColor: palette.secondaryBg },
            secondaryDisabled && styles.tomatoButtonMuted,
          ]}
        >
          <Text style={[styles.tomatoCircleIcon, { color: palette.secondaryText }]}>↺</Text>
          <Text style={[styles.tomatoSecondaryLabel, { color: palette.secondaryText }]}>
            {secondaryLabel}
          </Text>
        </Pressable>
      </Animated.View>

      <Animated.View style={skipPress.pressStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={skipLabel}
          onPress={onSkip}
          {...skipPress.pressHandlers}
          style={[styles.tomatoSkipCapsule, { backgroundColor: palette.secondaryBg }]}
        >
          <SkipGlyph color={palette.secondaryText} styles={styles} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

type IdlePanelProps = {
  styles: TimerStyles;
  colors: ThemeColors;
  palette: TomatoPalette;
  focusMinutes: number;
  error: string | null;
  onStart: () => void;
  onSkipToBreak: () => void;
};

function IdlePanel({
  styles,
  colors,
  palette,
  focusMinutes,
  error,
  onStart,
  onSkipToBreak,
}: IdlePanelProps) {
  return (
    <View style={styles.section}>
      <CircularProgressRing
        progress={0}
        trackColor={palette.trackColor}
        activeColor={palette.activePrimary}
        fillColor={colors.background}
        styles={styles}
      >
        <Text style={styles.time}>{formatDuration(focusMinutes * 60)}</Text>
      </CircularProgressRing>

      <TomatoExpressiveControls
        primaryLabel="Başlat"
        primaryGlyph="play"
        secondaryLabel="Sıfırla"
        secondaryDisabled
        skipLabel="Molaya geç"
        palette={palette}
        onPrimary={onStart}
        onSecondary={() => undefined}
        onSkip={onSkipToBreak}
        styles={styles}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

type ActivePanelProps = {
  styles: TimerStyles;
  colors: ThemeColors;
  palette: TomatoPalette;
  timer: FocusTimerContextValue;
  onStartBreak: () => void;
};

function FinishedPanel({
  styles,
  colors,
  palette,
  mode,
  breakMinutes,
  onStartBreak,
  onReset,
}: {
  styles: TimerStyles;
  colors: ThemeColors;
  palette: TomatoPalette;
  mode: 'focus' | 'break';
  breakMinutes: number;
  onStartBreak: () => void;
  onReset: () => void;
}) {
  const isBreak = mode === 'break';
  const fillColor = isBreak ? palette.secondaryBg : colors.primaryContainer;

  return (
    <View style={styles.section}>
      <CircularProgressRing
        progress={1}
        trackColor={palette.trackColor}
        activeColor={palette.activePrimary}
        fillColor={fillColor}
        styles={styles}
      >
        <Text
          style={[
            styles.done,
            { color: isBreak ? palette.secondaryText : colors.onPrimaryContainer },
          ]}
        >
          {isBreak ? 'Mola bitti' : 'Oturum tamamlandı'}
        </Text>
      </CircularProgressRing>
      <View style={styles.finishedRow}>
        {isBreak ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={onStartBreak}
            style={({ pressed }) => [
              styles.finishedButton,
              styles.finishedWide,
              { backgroundColor: palette.activePrimary },
              pressScaleStyle(pressed),
            ]}
          >
            <Text style={[styles.tomatoPrimaryLabel, { color: palette.activeOnPrimary }]}>
              Mola başlat ({breakMinutes} dk)
            </Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={onReset}
          style={({ pressed }) => [
            styles.finishedButton,
            isBreak ? styles.finishedWide : styles.finishedCompact,
            { backgroundColor: isBreak ? palette.activePrimary : palette.secondaryBg },
            pressScaleStyle(pressed),
          ]}
        >
          <Text
            style={[
              styles.tomatoPrimaryLabel,
              { color: isBreak ? palette.activeOnPrimary : palette.secondaryText },
            ]}
          >
            Yeni oturum
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function resolveActivePrimaryLabel(
  status: 'running' | 'paused',
  isBreak: boolean,
  remainingMs: number,
  durationMs: number,
): string {
  if (status === 'running') {
    return 'Duraklat';
  }
  if (isBreak && remainingMs >= durationMs) {
    return 'Başlat';
  }
  return 'Devam';
}

function ActivePanel({ styles, colors, palette, timer, onStartBreak }: ActivePanelProps) {
  const { state, breakMinutes } = timer;
  if (state.status === 'idle') {
    return null;
  }
  const isBreak = state.mode === 'break';

  if (state.status === 'finished') {
    return (
      <FinishedPanel
        styles={styles}
        colors={colors}
        palette={palette}
        mode={state.mode}
        breakMinutes={breakMinutes}
        onStartBreak={onStartBreak}
        onReset={timer.reset}
      />
    );
  }

  const progress = computeElapsedProgress(timer.remainingMs, state.durationMs);
  const running = state.status === 'running';
  const primaryLabel = resolveActivePrimaryLabel(
    state.status,
    isBreak,
    timer.remainingMs,
    state.durationMs,
  );

  return (
    <View style={styles.section}>
      <CircularProgressRing
        progress={progress}
        trackColor={palette.trackColor}
        activeColor={palette.activePrimary}
        fillColor={colors.background}
        pulseKey={`${state.status}-${state.mode}`}
        styles={styles}
      >
        <Text style={styles.time}>{formatDuration(Math.ceil(timer.remainingMs / 1000))}</Text>
      </CircularProgressRing>

      <TomatoExpressiveControls
        primaryLabel={primaryLabel}
        primaryGlyph={running ? 'pause' : 'play'}
        secondaryLabel="İptal"
        skipLabel={isBreak ? 'Odağa dön' : 'Molaya geç'}
        palette={palette}
        onPrimary={() => {
          triggerSmoothLayout(180);
          if (running) {
            timer.pause();
          } else {
            timer.resume();
          }
        }}
        onSecondary={() => {
          triggerSmoothLayout(200);
          timer.cancel();
        }}
        onSkip={() => {
          triggerSmoothLayout(200);
          if (isBreak) {
            timer.reset();
          } else {
            onStartBreak();
          }
        }}
        styles={styles}
      />
    </View>
  );
}

/** Görevleri cihazdan ya da giriş yapılmışsa eşitlenen hesaptan alır (FR-02, FR-04). */
function TimerWithStoredTasks() {
  const { tasks } = useTasks();
  return <TimerView tasks={tasks} />;
}

/** `tasks` verilmezse gerçek görev listesi kullanılır; testler listeyi dışarıdan verir. */
export function TimerScreen({ tasks }: Props) {
  return tasks ? <TimerView tasks={tasks} /> : <TimerWithStoredTasks />;
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    container: {
      flexGrow: 1,
      padding: spacing.lg,
      paddingBottom: 108,
      backgroundColor: colors.background,
      gap: spacing.lg,
    },
    header: {
      alignItems: 'center',
      gap: 2,
    },
    title: {
      ...typography.headline,
      fontSize: 30,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.muted,
      textAlign: 'center',
    },
    dropdownWrap: {
      position: 'relative',
      zIndex: 30,
    },
    dropdownTrigger: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surfaceCard,
      borderRadius: radii.lg,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 4,
      borderWidth: 1,
      borderColor: colors.border,
      ...elevation.card,
    },
    dropdownLocked: {
      opacity: 0.78,
    },
    dropdownTriggerInfo: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingRight: spacing.sm,
    },
    dropdownTag: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primary,
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radii.pill,
      overflow: 'hidden',
    },
    dropdownValue: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    dropdownArrow: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.primary,
    },
    dropdownMenu: {
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      marginTop: spacing.xs + 2,
      zIndex: 40,
      elevation: 10,
      backgroundColor: colors.surfaceCard,
      borderRadius: radii.lg,
      padding: spacing.xs,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 4,
      ...elevation.floating,
    },
    dropdownOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
    },
    dropdownOptionSelected: {
      backgroundColor: colors.primaryContainer,
    },
    dropdownOptionText: {
      flex: 1,
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    dropdownOptionTextSelected: {
      flex: 1,
      fontSize: 14,
      fontWeight: '800',
      color: colors.onPrimaryContainer,
    },
    dropdownCheck: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.primary,
      marginLeft: spacing.sm,
    },
    dropdownEmpty: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      paddingVertical: spacing.sm + 4,
      paddingHorizontal: spacing.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    section: {
      gap: spacing.lg,
    },
    ringWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.xs,
    },
    ringContainer: {
      width: RING_SIZE,
      height: RING_SIZE,
      borderRadius: RING_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ringTrack: {
      position: 'absolute',
      inset: 0,
      borderRadius: RING_SIZE / 2,
      borderWidth: RING_STROKE,
    },
    ringInner: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
    },
    time: {
      ...typography.display,
      fontSize: 58,
      color: colors.text,
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
    done: {
      fontSize: 21,
      fontWeight: '800',
      textAlign: 'center',
    },
    tomatoControlRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm + 2,
    },
    tomatoPrimarySlot: {
      flex: 1,
      maxWidth: 140,
    },
    tomatoPrimarySquircle: {
      width: '100%',
      height: 74,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    tomatoPrimaryLabel: {
      fontSize: 13,
      fontWeight: '800',
    },
    tomatoResetCircle: {
      width: 74,
      height: 74,
      borderRadius: 37,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    tomatoButtonMuted: {
      opacity: 0.45,
    },
    tomatoCircleIcon: {
      fontSize: 20,
      fontWeight: '800',
      lineHeight: 22,
    },
    tomatoSecondaryLabel: {
      fontSize: 11,
      fontWeight: '700',
    },
    tomatoSkipCapsule: {
      width: 58,
      height: 74,
      borderRadius: 29,
      alignItems: 'center',
      justifyContent: 'center',
    },
    playTriangle: {
      width: 0,
      height: 0,
      marginLeft: 3,
      borderTopWidth: 8,
      borderBottomWidth: 8,
      borderLeftWidth: 14,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
    },
    pauseBars: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    pauseBar: {
      width: 4,
      height: 16,
      borderRadius: 2,
    },
    skipWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    skipTriangle: {
      width: 0,
      height: 0,
      borderTopWidth: 6,
      borderBottomWidth: 6,
      borderLeftWidth: 10,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
    },
    skipBar: {
      width: 3,
      height: 12,
      borderRadius: 1.5,
    },
    finishedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    finishedButton: {
      minHeight: 54,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    finishedWide: {
      flex: 2,
    },
    finishedCompact: {
      flex: 1,
    },
    error: {
      color: colors.error,
      textAlign: 'center',
      fontWeight: '600',
    },
    nextUpBox: {
      alignItems: 'center',
      gap: 2,
    },
    nextUpLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.muted,
    },
    nextUpTime: {
      fontSize: 18,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    nextUpValue: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    statsCard: {
      backgroundColor: colors.surfaceContainer,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.xs,
      alignItems: 'center',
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
}
