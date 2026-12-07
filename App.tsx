import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthScreen, SyncProvider } from './src/features/auth';
import { HabitsScreen } from './src/features/habits';
import { StatsScreen } from './src/features/stats';
import { TasksScreen } from './src/features/tasks';
import { FocusTimerProvider, TimerScreen } from './src/features/timer';
import { colors, spacing } from './src/shared/theme';

// Geçici sekme çubuğu: navigasyon kütüphanesi kararı (docs/adr) verilince değiştirilecek.
const tabs = [
  { key: 'timer', label: 'Odak', Screen: TimerScreen },
  { key: 'tasks', label: 'Görevler', Screen: TasksScreen },
  { key: 'habits', label: 'Alışkanlık', Screen: HabitsScreen },
  { key: 'stats', label: 'Özet', Screen: StatsScreen },
  { key: 'auth', label: 'Hesap', Screen: AuthScreen },
] as const;

type TabKey = (typeof tabs)[number]['key'];

// Zamanlayıcı ve eşitleme sağlayıcıları sekme değişince sıfırlanmasın diye en dışta tutulur (FR-03, FR-06).
export default function App() {
  return (
    <SyncProvider>
      <FocusTimerProvider>
        <AppTabs />
      </FocusTimerProvider>
    </SyncProvider>
  );
}

function AppTabs() {
  const [active, setActive] = useState<TabKey>('timer');
  const ActiveScreen = tabs.find((tab) => tab.key === active)?.Screen ?? TimerScreen;

  return (
    <View style={styles.container}>
      <View style={styles.screen}>
        <ActiveScreen />
      </View>
      <View style={styles.tabBar}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            accessibilityRole="button"
            accessibilityState={{ selected: tab.key === active }}
            onPress={() => setActive(tab.key)}
            style={styles.tab}
          >
            <Text style={[styles.tabLabel, tab.key === active && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    paddingTop: spacing.xl,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingBottom: spacing.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  tabLabel: {
    fontSize: 13,
    color: colors.muted,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});
