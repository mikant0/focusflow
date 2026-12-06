import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Material 3 Expressive renk paleti (FocusFlow sıcak toprak / terracotta tonları).
 * Eski alan adları (`background`, `surface`, `text`, `muted`, `primary`, `border`)
 * mevcut bileşen ve testlerle uyumluluk için korunur.
 */
export const colors = {
  background: '#FDFBF7',
  surface: '#F6F0E8',
  surfaceContainer: '#EFE7DC',
  surfaceContainerHigh: '#E7DDD0',
  surfaceCard: '#FFFFFF',
  text: '#1E1A17',
  muted: '#61574F',
  primary: '#E8590C',
  onPrimary: '#FFFFFF',
  primaryContainer: '#FFE0CE',
  onPrimaryContainer: '#5A1B00',
  secondaryContainer: '#F3E1D3',
  onSecondaryContainer: '#2B1D13',
  tertiary: '#266B4F',
  tertiaryContainer: '#CCF2DD',
  onTertiaryContainer: '#093825',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  warningContainer: '#FEF0C7',
  onWarningContainer: '#7A4500',
  infoContainer: '#DCEBFF',
  onInfoContainer: '#0B3B75',
  inverseSurface: '#332E2A',
  inverseOnSurface: '#FAF3EB',
  inversePrimary: '#FFB592',
  border: '#DFD4C8',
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
    shadowColor: '#2B1D13',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  floating: {
    shadowColor: '#2B1D13',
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
