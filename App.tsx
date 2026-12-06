import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform, Pressable, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';

import { AuthScreen } from './src/features/auth';
import { HabitsProvider, HabitsScreen } from './src/features/habits';
import { StatsScreen } from './src/features/stats';
import { TasksScreen } from './src/features/tasks';
import { FocusTimerProvider, TimerScreen } from './src/features/timer';
import { colors, pressScaleStyle, radii, spacing } from './src/shared/theme';

// Geçici sekme çubuğu: navigasyon kütüphanesi kararı (docs/adr) verilince değiştirilecek.
const tabs = [
  { key: 'timer', label: 'Odak', icon: '◷', Screen: TimerScreen },
  { key: 'tasks', label: 'Görevler', icon: '☑', Screen: TasksScreen },
  { key: 'habits', label: 'Alışkanlık', icon: '✦', Screen: HabitsScreen },
  { key: 'stats', label: 'Özet', icon: '◔', Screen: StatsScreen },
  { key: 'auth', label: 'Hesap', icon: '◎', Screen: AuthScreen },
] as const;

type TabKey = (typeof tabs)[number]['key'];

const TOP_INSET =
  Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? spacing.lg) + spacing.xs : spacing.xl;

// Zamanlayıcı ve alışkanlıklar sekme değişince sıfırlanmasın diye durumları ekranların dışında tutulur.
export default function App() {
  return (
    <FocusTimerProvider>
      <HabitsProvider>
        <AppTabs />
      </HabitsProvider>
    </FocusTimerProvider>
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
        {tabs.map((tab) => {
          const selected = tab.key === active;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setActive(tab.key)}
              style={({ pressed }) => [styles.tab, pressScaleStyle(pressed)]}
            >
              <View style={[styles.indicator, selected && styles.indicatorActive]}>
                <Text style={[styles.tabIcon, selected && styles.tabIconActive]}>{tab.icon}</Text>
              </View>
              <Text style={[styles.tabLabel, selected && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <StatusBar style="light" />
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
    paddingTop: TOP_INSET,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md + 4,
    paddingHorizontal: spacing.xs,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  indicator: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  indicatorActive: {
    backgroundColor: colors.primaryContainer,
  },
  tabIcon: {
    fontSize: 16,
    color: colors.muted,
  },
  tabIconActive: {
    color: colors.onPrimaryContainer,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
  },
  tabLabelActive: {
    color: colors.onPrimaryContainer,
    fontWeight: '800',
  },
});
