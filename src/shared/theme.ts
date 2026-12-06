import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Material 3 Expressive Pastel renk paleti (lavanta, şeftali ve adaçayı tonları).
 * Eski alan adları (`background`, `surface`, `text`, `muted`, `primary`, `border`)
 * mevcut bileşen ve testlerle uyumluluk için korunur.
 */
export const colors = {
  background: '#FAF7FD',
  surface: '#F2ECF9',
  surfaceContainer: '#E8DFF4',
  surfaceContainerHigh: '#DED2EE',
  surfaceCard: '#FFFFFF',
  text: '#231E2E',
  muted: '#675F78',
  primary: '#7E6BC4',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EAE2FF',
  onPrimaryContainer: '#332366',
  secondaryContainer: '#FCE2D8',
  onSecondaryContainer: '#592A1C',
  tertiary: '#4E947A',
  tertiaryContainer: '#D5F4E6',
  onTertiaryContainer: '#144432',
  error: '#C4575F',
  errorContainer: '#FFE1E3',
  onErrorContainer: '#5C1920',
  warningContainer: '#FFF0CA',
  onWarningContainer: '#664700',
  infoContainer: '#DCEBFF',
  onInfoContainer: '#193E6E',
  inverseSurface: '#342E42',
  inverseOnSurface: '#F6F2FB',
  inversePrimary: '#CCC0FF',
  border: '#E2D9EE',
} as const;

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

export const elevation: Record<'card' | 'floating', ViewStyle> = {
  card: {
    shadowColor: '#332366',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  floating: {
    shadowColor: '#332366',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 5,
  },
};

/** M3 Expressive dokunsal basma tepkisi. */
export function pressScaleStyle(pressed: boolean): ViewStyle | undefined {
  return pressed ? { transform: [{ scale: 0.97 }], opacity: 0.92 } : undefined;
}
