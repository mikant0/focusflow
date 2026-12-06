import {
  colors,
  darkColors,
  elevation,
  getElevation,
  lightColors,
  pressScaleStyle,
  radii,
  resolveThemeColors,
  typography,
} from './theme';

describe('theme (Grit Light & Tomato Dark M3 Expressive)', () => {
  it('açık ve koyu mod renk kodlarını sağlar', () => {
    expect(colors).toEqual(lightColors);
    expect(lightColors.background).toBe('#F5FBFB');
    expect(lightColors.primaryContainer).toBe('#9DEFFD');
    expect(lightColors.primary).toBe('#006875');

    expect(darkColors.background).toBe('#000000');
    expect(darkColors.primaryContainer).toBe('#00504D');
    expect(darkColors.primary).toBe('#80D5D0');

    expect(radii.pill).toBe(9999);
    expect(typography.headline.fontWeight).toBe('800');
    expect(elevation.card.elevation).toBe(2);
    expect(getElevation(true).card.shadowOpacity).toBe(0.35);
  });

  it('resolveThemeColors sistem, açık ve koyu modu ile vurgu rengini doğru çözer', () => {
    expect(resolveThemeColors('system', 'light').isDark).toBe(false);
    expect(resolveThemeColors('system', 'dark').isDark).toBe(true);
    expect(resolveThemeColors('system', null).colors).toEqual(lightColors);
    expect(resolveThemeColors('dark', 'light').colors).toEqual(darkColors);
    expect(resolveThemeColors('light', 'dark').colors).toEqual(lightColors);
    expect(resolveThemeColors('light', 'light', 'amber').colors.primary).toBe('#9A5B00');
    expect(resolveThemeColors('dark', 'dark', 'violet').colors.primary).toBe('#C4B5FD');
  });

  it('pressScaleStyle basılı durumda ölçek ve saydamlık döner', () => {
    expect(pressScaleStyle(false)).toBeUndefined();
    expect(pressScaleStyle(true)).toEqual({ transform: [{ scale: 0.97 }], opacity: 0.92 });
  });
});
