import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Material 3 Expressive renk paleti — Grit (shub39/Grit) koyu kehribar / Gruvbox teması.
 * Renk kodları Grit ekran görüntülerinden (#1B1107, #281E11, #5A4319, #FFB94F, #F4DFCB, #83A598) alınmıştır.
 */
export const colors = {
  background: '#1B1107',
  surface: '#281E11',
  surfaceContainer: '#3F3325',
  surfaceContainerHigh: '#4E3A17',
  surfaceCard: '#241A0D',
  text: '#F4DFCB',
  muted: '#DAC3AC',
  primary: '#FFB94F',
  onPrimary: '#1B1107',
  primaryContainer: '#5A4319',
  onPrimaryContainer: '#FFDEAC',
  secondaryContainer: '#4E3A17',
  onSecondaryContainer: '#FFDF95',
  tertiary: '#83A598',
  tertiaryContainer: '#243B35',
  onTertiaryContainer: '#C8E6DC',
  error: '#FF897D',
  errorContainer: '#5C1E1B',
  onErrorContainer: '#FFDAD6',
  warningContainer: '#4A3710',
  onWarningContainer: '#FFDF95',
  infoContainer: '#004D65',
  onInfoContainer: '#BFE9FF',
  inverseSurface: '#F4DFCB',
  inverseOnSurface: '#1B1107',
  inversePrimary: '#8C5400',
  border: '#4A3A28',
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 2,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 5,
  },
};

/** M3 Expressive dokunsal basma tepkisi. */
export function pressScaleStyle(pressed: boolean): ViewStyle | undefined {
  return pressed ? { transform: [{ scale: 0.97 }], opacity: 0.92 } : undefined;
}
