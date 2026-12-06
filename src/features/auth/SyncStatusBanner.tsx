import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../shared/ThemeProvider';
import { pressScaleStyle, radii, spacing, type ThemeColors } from '../../shared/theme';
import { formatSyncStatusLabel, type SyncSnapshot, type SyncState } from './syncLogic';

type Props = {
  snapshot: SyncSnapshot;
  onRetry?: () => void;
};

function getStateColors(colors: ThemeColors): Record<SyncState, { bg: string; text: string }> {
  return {
    synced: { bg: colors.tertiaryContainer, text: colors.onTertiaryContainer },
    syncing: { bg: colors.infoContainer, text: colors.onInfoContainer },
    pending: { bg: colors.warningContainer, text: colors.onWarningContainer },
    offline: { bg: colors.surfaceContainer, text: colors.muted },
    error: { bg: colors.errorContainer, text: colors.onErrorContainer },
  };
}

/**
 * Kullanıcıya eşitleme ve çevrimdışı kuyruk durumunu M3 Expressive banner ile gösterir (FR-06).
 */
export function SyncStatusBanner({ snapshot, onRetry }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const palette = getStateColors(colors)[snapshot.state];
  const label = formatSyncStatusLabel(snapshot);
  const canRetry = Boolean(onRetry) && snapshot.pendingCount > 0 && snapshot.state !== 'syncing';

  return (
    <View
      testID="sync-status-banner"
      accessibilityRole="text"
      style={[styles.container, { backgroundColor: palette.bg }]}
    >
      <View style={styles.textWrap}>
        <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
        {snapshot.lastError ? <Text style={styles.errorDetail}>{snapshot.lastError}</Text> : null}
      </View>

      {canRetry ? (
        <Pressable
          testID="sync-retry-button"
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressScaleStyle(pressed)]}
        >
          <Text style={styles.retryText}>Tekrar Dene</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    textWrap: {
      flex: 1,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
    },
    errorDetail: {
      fontSize: 12,
      color: colors.onErrorContainer,
      marginTop: 2,
    },
    retryButton: {
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs + 1,
      backgroundColor: colors.surfaceCard,
    },
    retryText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: '800',
    },
  });
}
