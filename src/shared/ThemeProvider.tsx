import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import {
  elevation,
  lightColors,
  resolveThemeColors,
  type ThemeAccent,
  type ThemeColors,
  type ThemeElevation,
  type ThemeMode,
} from './theme';

export type AppThemeContextValue = {
  mode: ThemeMode;
  accent: ThemeAccent;
  isDark: boolean;
  colors: ThemeColors;
  elevation: ThemeElevation;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: ThemeAccent) => void;
};

const DEFAULT_THEME: AppThemeContextValue = {
  mode: 'system',
  accent: 'teal',
  isDark: false,
  colors: lightColors,
  elevation,
  setMode: () => undefined,
  setAccent: () => undefined,
};

const AppThemeContext = createContext<AppThemeContextValue>(DEFAULT_THEME);

/** Sistem açık/koyu modunu dinler ve tema modu ile vurgu rengini yönetir. */
export function ThemeProvider({
  children,
  initialMode = 'system',
  initialAccent = 'teal',
}: {
  children: ReactNode;
  initialMode?: ThemeMode;
  initialAccent?: ThemeAccent;
}) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [accent, setAccent] = useState<ThemeAccent>(initialAccent);

  const value = useMemo<AppThemeContextValue>(() => {
    const resolved = resolveThemeColors(mode, systemScheme, accent);
    return {
      mode,
      accent,
      isDark: resolved.isDark,
      colors: resolved.colors,
      elevation: resolved.elevation,
      setMode,
      setAccent,
    };
  }, [mode, accent, systemScheme]);

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

/** Aktif tema renklerini, gölgelerini, modunu ve vurgu rengini döner. */
export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
