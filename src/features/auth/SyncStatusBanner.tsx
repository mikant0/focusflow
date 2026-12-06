import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../../shared/theme';
import { formatSyncStatusLabel, type SyncSnapshot, type SyncState } from './syncLogic';

type Props = {
  snapshot: SyncSnapshot;
  onRetry?: () => void;
};

const STATE_STYLE_MAP: Record<SyncState, { bg: string; text: string }> = {
  synced: { bg: '#DCFCE7', text: '#166534' },
  syncing: { bg: '#DBEAFE', text: '#1E40AF' },
  pending: { bg: '#FEF3C7', text: '#92400E' },
  offline: { bg: '#F3F4F6', text: '#374151' },
  error: { bg: '#FEE2E2', text: '#B91C1C' },
};

/**
 * Kullanıcıya eşitleme ve çevrimdışı kuyruk durumunu gösterir (FR-06).
 */
export function SyncStatusBanner({ snapshot, onRetry }: Props) {
  const palette = STATE_STYLE_MAP[snapshot.state];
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
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Tekrar Dene</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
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
    fontWeight: '600',
  },
  errorDetail: {
    fontSize: 12,
    color: '#B91C1C',
    marginTop: 2,
  },
  retryButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.background,
  },
  retryText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
});
