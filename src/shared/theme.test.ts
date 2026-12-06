import { colors, elevation, pressScaleStyle, radii, typography } from './theme';

describe('theme (Grit M3 Expressive)', () => {
  it('Grit koyu kehribar M3 Expressive palet, şekil, tipografi ve gölge tokenlarını sağlar', () => {
    expect(colors.background).toBe('#1B1107');
    expect(colors.surface).toBe('#281E11');
    expect(colors.primary).toBe('#FFB94F');
    expect(colors.primaryContainer).toBe('#5A4319');
    expect(colors.text).toBe('#F4DFCB');
    expect(radii.pill).toBe(9999);
    expect(typography.headline.fontWeight).toBe('800');
    expect(elevation.card.elevation).toBe(2);
  });

  it('pressScaleStyle basılı durumda ölçek ve saydamlık döner', () => {
    expect(pressScaleStyle(false)).toBeUndefined();
    expect(pressScaleStyle(true)).toEqual({ transform: [{ scale: 0.97 }], opacity: 0.92 });
  });
});
