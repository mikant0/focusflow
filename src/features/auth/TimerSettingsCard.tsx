import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '../../shared/ThemeProvider';
import { pressScaleStyle, radii, spacing, type ThemeColors } from '../../shared/theme';
import { useOptionalTimerPreferences } from '../timer/timerPreferences';
import {
  DEFAULT_BREAK_MINUTES,
  DEFAULT_FOCUS_MINUTES,
  validateDurationMinutes,
} from '../timer/timerLogic';

const FOCUS_PRESETS = [15, 25, 45, 50] as const;
const BREAK_PRESETS = [5, 10, 15] as const;

function DurationSettingRow({
  label,
  inputLabel,
  presets,
  valueMinutes,
  onCommitMinutes,
  colors,
  styles,
}: {
  label: string;
  inputLabel: string;
  presets: readonly number[];
  valueMinutes: number;
  onCommitMinutes: (minutes: number) => void;
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}) {
  const [text, setText] = useState(String(valueMinutes));
  const [error, setError] = useState<string | null>(null);

  const handleSelectPreset = (minutes: number) => {
    setText(String(minutes));
    setError(null);
    onCommitMinutes(minutes);
  };

  const handleChangeText = (next: string) => {
    setText(next);
    const check = validateDurationMinutes(next);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    onCommitMinutes(check.minutes);
  };

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.presetsRow}>
        {presets.map((preset) => {
          const selected = valueMinutes === preset && error === null;
          return (
            <Pressable
              key={preset}
              accessibilityRole="radio"
              accessibilityLabel={`${label} ${preset} dk`}
              accessibilityState={{ checked: selected }}
              onPress={() => handleSelectPreset(preset)}
              style={({ pressed }) => [
                styles.presetChip,
                selected && styles.presetChipActive,
                pressScaleStyle(pressed),
              ]}
            >
              <Text style={[styles.presetText, selected && styles.presetTextActive]}>
                {preset} dk
              </Text>
            </Pressable>
          );
        })}
        <View style={styles.inputWrap}>
          <TextInput
            accessibilityLabel={inputLabel}
            keyboardType="number-pad"
            maxLength={3}
            value={text}
            onChangeText={handleChangeText}
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Text style={styles.unit}>dk</Text>
        </View>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/** Ayarlar ekranı içindeki odak ve mola süre ayar kartı. */
export function TimerSettingsCard() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const prefs = useOptionalTimerPreferences();
  const [fallbackFocus, setFallbackFocus] = useState(DEFAULT_FOCUS_MINUTES);
  const [fallbackBreak, setFallbackBreak] = useState(DEFAULT_BREAK_MINUTES);

  const focusMinutes = prefs?.focusMinutes ?? fallbackFocus;
  const breakMinutes = prefs?.breakMinutes ?? fallbackBreak;
  const setFocusMinutes = prefs?.setFocusMinutes ?? setFallbackFocus;
  const setBreakMinutes = prefs?.setBreakMinutes ?? setFallbackBreak;

  return (
    <View style={styles.card}>
      <Text style={styles.sectionHeading}>Zamanlayıcı</Text>

      <DurationSettingRow
        label="Çalışma süresi"
        inputLabel="Çalışma süresi (dakika)"
        presets={FOCUS_PRESETS}
        valueMinutes={focusMinutes}
        onCommitMinutes={setFocusMinutes}
        colors={colors}
        styles={styles}
      />

      <DurationSettingRow
        label="Mola süresi"
        inputLabel="Mola süresi (dakika)"
        presets={BREAK_PRESETS}
        valueMinutes={breakMinutes}
        onCommitMinutes={setBreakMinutes}
        colors={colors}
        styles={styles}
      />
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      marginTop: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.md,
    },
    sectionHeading: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },
    fieldGroup: {
      gap: spacing.xs,
    },
    fieldLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.muted,
    },
    presetsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: spacing.xs,
    },
    presetChip: {
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: spacing.xs + 2,
      borderRadius: radii.pill,
      backgroundColor: colors.surfaceContainer,
      borderWidth: 1,
      borderColor: colors.border,
    },
    presetChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    presetText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    presetTextActive: {
      color: colors.onPrimary,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginLeft: 'auto',
    },
    input: {
      minWidth: 52,
      backgroundColor: colors.surfaceCard,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.md,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs + 1,
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      textAlign: 'center',
    },
    unit: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.muted,
    },
    error: {
      color: colors.error,
      fontSize: 12,
      fontWeight: '600',
    },
  });
}
