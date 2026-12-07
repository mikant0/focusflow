import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from './ThemeProvider';
import { radii, spacing, type ThemeColors, type ThemeElevation, typography } from './theme';

type Props = {
  title: string;
  owner: string;
  requirements: string;
};

/** Modül sahibi kendi ekranını yazana kadar gösterilen M3 Expressive yer tutucu. */
export function PlaceholderScreen({ title, owner, requirements }: Props) {
  const { colors, elevation } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{requirements}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.line}>Sorumlu: {owner}</Text>
        <Text style={styles.line}>Gereksinimler: {requirements}</Text>
        <Text style={styles.hint}>Bu ekran henüz yazılmadı.</Text>
      </View>
    </View>
  );
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
      paddingBottom: 108,
      backgroundColor: colors.background,
    },
    card: {
      width: '100%',
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      padding: spacing.xl,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      ...elevation.card,
    },
    badge: {
      backgroundColor: colors.primaryContainer,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      marginBottom: spacing.md,
    },
    badgeText: {
      ...typography.label,
      color: colors.onPrimaryContainer,
    },
    title: {
      ...typography.headline,
      color: colors.text,
      marginBottom: spacing.sm,
      textAlign: 'center',
    },
    line: {
      ...typography.body,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    hint: {
      fontSize: 13,
      color: colors.muted,
      marginTop: spacing.md,
    },
  });
}
