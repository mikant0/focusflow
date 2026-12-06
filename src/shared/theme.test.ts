import { colors, elevation, pressScaleStyle, radii, typography } from './theme';

describe('theme (M3 Expressive Pastel)', () => {
  it('M3 Expressive pastel palet, şekil, tipografi ve gölge tokenlarını sağlar', () => {
    expect(colors.primary).toBe('#7E6BC4');
    expect(colors.primaryContainer).toBe('#EAE2FF');
    expect(colors.background).toBe('#FAF7FD');
    expect(radii.pill).toBe(9999);
    expect(typography.headline.fontWeight).toBe('800');
    expect(elevation.card.elevation).toBe(2);
  });

  it('pressScaleStyle basılı durumda ölçek ve saydamlık döner', () => {
    expect(pressScaleStyle(false)).toBeUndefined();
    expect(pressScaleStyle(true)).toEqual({ transform: [{ scale: 0.97 }], opacity: 0.92 });
  });
});
