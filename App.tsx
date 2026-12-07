import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AuthScreen, SyncProvider } from './src/features/auth';
import { HabitsProvider, HabitsScreen } from './src/features/habits';
import { StatsScreen } from './src/features/stats';
import { TasksScreen } from './src/features/tasks';
import { FocusTimerProvider, TimerScreen } from './src/features/timer';
import {
  triggerSmoothLayout,
  useFadeSlideIn,
  usePressSpring,
  useSpringPop,
} from './src/shared/animations';
import { type AppNavigation, AppNavigationContext } from './src/shared/navigation';
import { TabIcon } from './src/shared/TabIcon';
import { ThemeProvider, useAppTheme } from './src/shared/ThemeProvider';
import {
  pressScaleStyle,
  radii,
  spacing,
  type ThemeColors,
  type ThemeElevation,
} from './src/shared/theme';

// Geçici sekme çubuğu: navigasyon kütüphanesi kararı (docs/adr) verilince değiştirilecek.
const tabs = [
  { key: 'timer', label: 'Odak', Screen: TimerScreen },
  { key: 'tasks', label: 'Görevler', Screen: TasksScreen },
  { key: 'habits', label: 'Alışkanlık', Screen: HabitsScreen },
  { key: 'stats', label: 'Özet', Screen: StatsScreen },
  { key: 'auth', label: 'Ayarlar', Screen: AuthScreen },
] as const;

type TabKey = (typeof tabs)[number]['key'];

const TOP_INSET =
  Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? spacing.lg) + spacing.xs : spacing.xl;

// Zamanlayıcı, eşitleme ve alışkanlık sağlayıcıları sekme değişince sıfırlanmasın diye en dışta tutulur.
export default function App() {
  return (
    <ThemeProvider>
      <SyncProvider>
        <FocusTimerProvider>
          <HabitsProvider>
            <AppTabs />
          </HabitsProvider>
        </FocusTimerProvider>
      </SyncProvider>
    </ThemeProvider>
  );
}

function AppTabs() {
  const { colors, elevation, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, elevation), [colors, elevation]);
  const [active, setActive] = useState<TabKey>('timer');
  const ActiveScreen = tabs.find((tab) => tab.key === active)?.Screen ?? TimerScreen;
  const screenAnim = useFadeSlideIn(active, 16, 220);
  const pillAnim = useSpringPop(active, 0.94);

  const selectTab = (key: TabKey) => {
    if (key === active) {
      return;
    }
    triggerSmoothLayout(200);
    setActive(key);
  };

  // Görevler ekranındaki "Odağa başla" kısayolu: Odak sekmesine geç, görevi seçili aç.
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const clearFocusRequest = useCallback(() => setFocusTaskId(null), []);
  const navigation = useMemo<AppNavigation>(
    () => ({
      focusTaskId,
      openFocus: (taskId) => {
        setFocusTaskId(taskId);
        triggerSmoothLayout(200);
        setActive('timer');
      },
      clearFocusRequest,
    }),
    [focusTaskId, clearFocusRequest],
  );

  return (
    <AppNavigationContext.Provider value={navigation}>
      <View style={styles.container}>
        <Animated.View style={[styles.screen, screenAnim]}>
          <ActiveScreen />
        </Animated.View>

        <View pointerEvents="box-none" style={styles.floatingWrap}>
          <Animated.View style={[styles.floatingPill, pillAnim]}>
            {tabs.map((tab) => (
              <TabPillButton
                key={tab.key}
                tab={tab}
                selected={tab.key === active}
                colors={colors}
                styles={styles}
                onSelect={() => selectTab(tab.key)}
              />
            ))}
          </Animated.View>
        </View>

        <StatusBar style={isDark ? 'light' : 'dark'} />
      </View>
    </AppNavigationContext.Provider>
  );
}

function TabPillButton({
  tab,
  selected,
  colors,
  styles,
  onSelect,
}: {
  tab: (typeof tabs)[number];
  selected: boolean;
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
  onSelect: () => void;
}) {
  const iconColor = selected ? colors.onPrimary : colors.onPrimaryContainer;
  const { pressStyle, pressHandlers } = usePressSpring(0.9);
  const activePop = useSpringPop(selected, 0.88);

  return (
    <Animated.View style={[pressStyle, activePop]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected }}
        onPress={onSelect}
        {...pressHandlers}
        style={[styles.tabItem, selected && styles.tabItemActive]}
      >
        <TabIcon name={tab.key} color={iconColor} />
        {selected ? <Text style={styles.tabLabelActive}>{tab.label}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

function createStyles(colors: ThemeColors, elevation: ThemeElevation) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    screen: {
      flex: 1,
      paddingTop: TOP_INSET,
    },
    floatingWrap: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
      bottom: spacing.lg,
      alignItems: 'center',
    },
    floatingPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primaryContainer,
      borderRadius: radii.pill,
      padding: 6,
      gap: 4,
      ...elevation.floating,
    },
    tabItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.sm + 4,
      paddingVertical: spacing.sm + 3,
      borderRadius: radii.pill,
      gap: 6,
    },
    tabItemActive: {
      backgroundColor: colors.primary,
      paddingHorizontal: spacing.md + 2,
    },
    tabLabelActive: {
      color: colors.onPrimary,
      fontSize: 13,
      fontWeight: '800',
    },
  });
}
