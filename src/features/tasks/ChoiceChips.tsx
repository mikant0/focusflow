import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../shared/ThemeProvider';
import { pressScaleStyle, radii, spacing, type ThemeColors } from '../../shared/theme';

type Props<T extends string> = {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
};

/** Birkaç seçenekten birini seçtiren M3 Expressive düğme grubu (öncelik, durum). */
export function ChoiceChips<T extends string>({ label, options, labels, value, onChange }: Props<T>) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}:</Text>
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${label}: ${labels[option]}`}
            onPress={() => onChange(option)}
            style={({ pressed }) => [
              styles.chip,
              selected && styles.chipSelected,
              pressScaleStyle(pressed),
            ]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
              {labels[option]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: spacing.sm, gap: 6 },
    label: { fontSize: 13, fontWeight: '600', color: colors.muted, marginRight: spacing.xs },
    chip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm + 4,
      paddingVertical: 4,
      backgroundColor: colors.surfaceCard,
    },
    chipSelected: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
    chipTextSelected: { color: colors.onPrimaryContainer, fontWeight: '800' },
  });
}
