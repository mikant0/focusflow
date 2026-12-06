import { colors, elevation, pressScaleStyle, radii, typography } from './theme';

describe('theme (M3 Expressive)', () => {
  it('M3 Expressive palet, şekil, tipografi ve gölge tokenlarını sağlar', () => {
    expect(colors.primary).toBe('#E8590C');
    expect(colors.primaryContainer).toBe('#FFE0CE');
    expect(radii.pill).toBe(9999);
    expect(typography.headline.fontWeight).toBe('800');
    expect(elevation.card.elevation).toBe(2);
  });

  it('pressScaleStyle basılı durumda ölçek ve saydamlık döner', () => {
    expect(pressScaleStyle(false)).toBeUndefined();
    expect(pressScaleStyle(true)).toEqual({ transform: [{ scale: 0.97 }], opacity: 0.92 });
  });
});
