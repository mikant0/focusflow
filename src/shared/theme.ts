import type { TextStyle, ViewStyle } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeAccent = 'teal' | 'sky' | 'emerald' | 'amber' | 'violet';

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceCard: string;
  text: string;
  muted: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  errorContainer: string;
  onErrorContainer: string;
  warningContainer: string;
  onWarningContainer: string;
  infoContainer: string;
  onInfoContainer: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  border: string;
};

/**
 * Açık Mod: Grit (M3 Expressive) buz mavisi / derin turkuaz paleti
 * (#F5FBFB, #E9EEF1, #9DEFFD, #006875).
 */
export const lightColors: ThemeColors = {
  background: '#F5FBFB',
  surface: '#E9EEF1',
  surfaceContainer: '#E3E8EB',
  surfaceContainerHigh: '#CEE7EC',
  surfaceCard: '#FFFFFF',
  text: '#121D1F',
  muted: '#4B5B5E',
  primary: '#006875',
  onPrimary: '#FFFFFF',
  primaryContainer: '#9DEFFD',
  onPrimaryContainer: '#00363D',
  secondaryContainer: '#CEE7EC',
  onSecondaryContainer: '#10353D',
  tertiary: '#2D6A4F',
  tertiaryContainer: '#CBEAD9',
  onTertiaryContainer: '#0E3826',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  warningContainer: '#FEF0C7',
  onWarningContainer: '#6B4800',
  infoContainer: '#D6ECFA',
  onInfoContainer: '#093B66',
  inverseSurface: '#1E2A2C',
  inverseOnSurface: '#EFF7F8',
  inversePrimary: '#80D5D0',
  border: '#D5E1E3',
};

/**
 * Koyu Mod: Tomato AMOLED siyah / turkuaz paleti
 * (#000000, #1B2121, #00504D, #80D5D0).
 */
export const darkColors: ThemeColors = {
  background: '#000000',
  surface: '#1B2121',
  surfaceContainer: '#252B2B',
  surfaceContainerHigh: '#324A4A',
  surfaceCard: '#141919',
  text: '#F2F7F7',
  muted: '#B4CAD6',
  primary: '#80D5D0',
  onPrimary: '#002422',
  primaryContainer: '#00504D',
  onPrimaryContainer: '#BFE9FF',
  secondaryContainer: '#324762',
  onSecondaryContainer: '#DCEBFF',
  tertiary: '#80D5D0',
  tertiaryContainer: '#123B38',
  onTertiaryContainer: '#C5F2EE',
  error: '#FFB4AB',
  errorContainer: '#5C1919',
  onErrorContainer: '#FFDAD6',
  warningContainer: '#423311',
  onWarningContainer: '#FFE08A',
  infoContainer: '#1E3A54',
  onInfoContainer: '#CBE4FF',
  inverseSurface: '#E2E9E9',
  inverseOnSurface: '#121818',
  inversePrimary: '#006875',
  border: '#2B3636',
};

/** Varsayılan açık palet referansı (izole kullanımlar için). */
export const colors: ThemeColors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 28,
  pill: 9999,
} as const;

export const typography: Record<'display' | 'headline' | 'title' | 'label' | 'body', TextStyle> = {
  display: {
    fontSize: 64,
    fontWeight: '800',
    letterSpacing: -2,
    lineHeight: 72,
  },
  headline: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
    lineHeight: 34,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
};

export type ThemeElevation = Record<'card' | 'floating', ViewStyle>;

/** Açık ve koyu moda göre kart/kayan eleman gölgelerini döner. */
export function getElevation(isDark: boolean): ThemeElevation {
  return {
    card: {
      shadowColor: isDark ? '#000000' : '#00363D',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.35 : 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    floating: {
      shadowColor: isDark ? '#000000' : '#00363D',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.5 : 0.14,
      shadowRadius: 14,
      elevation: 5,
    },
  };
}

export const elevation: ThemeElevation = getElevation(false);

type AccentOverride = Pick<
  ThemeColors,
  | 'primary'
  | 'onPrimary'
  | 'primaryContainer'
  | 'onPrimaryContainer'
  | 'secondaryContainer'
  | 'onSecondaryContainer'
>;

export const THEME_ACCENT_OPTIONS: readonly { id: ThemeAccent; label: string }[] = [
  { id: 'teal', label: 'Turkuaz' },
  { id: 'sky', label: 'Gök' },
  { id: 'emerald', label: 'Zümrüt' },
  { id: 'amber', label: 'Kehribar' },
  { id: 'violet', label: 'Eflatun' },
];

const LIGHT_ACCENT_OVERRIDES: Record<Exclude<ThemeAccent, 'teal'>, AccentOverride> = {
  sky: {
    primary: '#0B63B6',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D8EEFF',
    onPrimaryContainer: '#0C3357',
    secondaryContainer: '#DFEDFA',
    onSecondaryContainer: '#123659',
  },
  emerald: {
    primary: '#147A4B',
    onPrimary: '#FFFFFF',
    primaryContainer: '#CBF4DF',
    onPrimaryContainer: '#0C3D26',
    secondaryContainer: '#DDF2E7',
    onSecondaryContainer: '#133C29',
  },
  amber: {
    primary: '#9A5B00',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FDECC8',
    onPrimaryContainer: '#4D2F00',
    secondaryContainer: '#F7EBD5',
    onSecondaryContainer: '#4A310B',
  },
  violet: {
    primary: '#6D38C7',
    onPrimary: '#FFFFFF',
    primaryContainer: '#EDE2FF',
    onPrimaryContainer: '#321A5E',
    secondaryContainer: '#EAE2F7',
    onSecondaryContainer: '#362159',
  },
};

const DARK_ACCENT_OVERRIDES: Record<Exclude<ThemeAccent, 'teal'>, AccentOverride> = {
  sky: {
    primary: '#7DC4FF',
    onPrimary: '#06243D',
    primaryContainer: '#103A5C',
    onPrimaryContainer: '#D6ECFF',
    secondaryContainer: '#1F3A52',
    onSecondaryContainer: '#D6ECFF',
  },
  emerald: {
    primary: '#6EE7B7',
    onPrimary: '#052E1C',
    primaryContainer: '#10402A',
    onPrimaryContainer: '#C8F7E0',
    secondaryContainer: '#1E3C2D',
    onSecondaryContainer: '#C8F7E0',
  },
  amber: {
    primary: '#FBBF24',
    onPrimary: '#332000',
    primaryContainer: '#4A3006',
    onPrimaryContainer: '#FFE5B4',
    secondaryContainer: '#413119',
    onSecondaryContainer: '#FFE5B4',
  },
  violet: {
    primary: '#C4B5FD',
    onPrimary: '#20103D',
    primaryContainer: '#311E54',
    onPrimaryContainer: '#E6D9FF',
    secondaryContainer: '#35264E',
    onSecondaryContainer: '#E6D9FF',
  },
};

/** Sistem, seçili tema modu ve vurgu rengine göre renk paletini çözer. */
export function resolveThemeColors(
  mode: ThemeMode,
  systemScheme: 'light' | 'dark' | null | undefined,
  accent: ThemeAccent = 'teal',
): {
  isDark: boolean;
  colors: ThemeColors;
  elevation: ThemeElevation;
} {
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const base = isDark ? darkColors : lightColors;
  const override =
    accent === 'teal'
      ? null
      : (isDark ? DARK_ACCENT_OVERRIDES : LIGHT_ACCENT_OVERRIDES)[accent];
  return {
    isDark,
    colors: override ? { ...base, ...override } : base,
    elevation: getElevation(isDark),
  };
}

/** M3 Expressive dokunsal basma tepkisi. */
export function pressScaleStyle(pressed: boolean): ViewStyle | undefined {
  return pressed ? { transform: [{ scale: 0.97 }], opacity: 0.92 } : undefined;
}
