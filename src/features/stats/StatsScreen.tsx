import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { spacing, type ThemeColors } from '../../shared/theme';
import { useAppTheme } from '../../shared/ThemeProvider';
import { useTasks } from '../tasks/useTasks';
import { useFocusTimerContext } from '../timer/FocusTimerProvider';
import { buildWeeklySummary, formatDuration, type WeeklySummary } from './statsLogic';

const DAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** Yalnızca çizim yapar; hesap statsLogic.ts'tedir. */
export function WeeklySummaryView({ summary }: { summary: WeeklySummary }) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (summary.isEmpty) {
    return (
      <View style={styles.empty}>
        <Text style={styles.title}>Haftalık Özet</Text>
        <Text style={styles.emptyText}>Bu hafta henüz veri yok.</Text>
        <Text style={styles.hint}>Bir görev seçip odak oturumu tamamladığında burada görünür.</Text>
      </View>
    );
  }

  const maxDayMs = Math.max(...summary.perDay.map((day) => day.totalMs), 1);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Haftalık Özet</Text>
      <View style={styles.cards}>
        <View style={styles.card}>
          <Text style={styles.value} accessibilityLabel="Haftalık toplam odak süresi">
            {formatDuration(summary.totalMs)}
          </Text>
          <Text style={styles.label}>Toplam odak</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.value}>{summary.sessionCount}</Text>
          <Text style={styles.label}>Oturum</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.value}>{summary.completedTasks}</Text>
          <Text style={styles.label}>Tamamlanan görev</Text>
        </View>
      </View>

      <Text style={styles.section}>Günlere göre odak</Text>
      {summary.perDay.map((day, index) => (
        <View key={day.dayStart} style={styles.row}>
          <Text style={styles.dayLabel}>{DAY_LABELS[index]}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.bar, { width: `${(day.totalMs / maxDayMs) * 100}%` }]} />
          </View>
          <Text style={styles.dayValue}>{formatDuration(day.totalMs)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

export function StatsScreen() {
  const { sessions } = useFocusTimerContext();
  // useTasks, giriş yoksa cihazdaki, giriş varsa eşitlenen görevleri verir (FR-06).
  const { tasks } = useTasks();

  return <WeeklySummaryView summary={buildWeeklySummary(sessions, tasks, new Date())} />;
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flexGrow: 1,
      padding: spacing.lg,
      paddingBottom: 108,
      backgroundColor: colors.background,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
      backgroundColor: colors.background,
    },
    title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
    emptyText: { fontSize: 18, color: colors.text, marginBottom: spacing.sm },
    hint: { fontSize: 14, color: colors.muted, textAlign: 'center' },
    cards: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
    card: {
      flex: 1,
      padding: spacing.md,
      borderRadius: 12,
      backgroundColor: colors.surface,
      alignItems: 'center',
    },
    value: { fontSize: 22, fontWeight: '700', color: colors.primary },
    label: { fontSize: 12, color: colors.muted, marginTop: spacing.xs, textAlign: 'center' },
    section: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
    dayLabel: { width: 36, color: colors.muted },
    barTrack: {
      flex: 1,
      height: 12,
      marginHorizontal: spacing.sm,
      borderRadius: 6,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    bar: { height: 12, borderRadius: 6, backgroundColor: colors.primary },
    dayValue: { width: 64, textAlign: 'right', color: colors.text },
  });
}
