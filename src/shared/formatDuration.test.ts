import { formatDuration } from './formatDuration';

// Örnek birim testi: kendi modülünüzde aynı düzeni izleyin.
describe('formatDuration', () => {
  it('25 dakikayı 25:00 olarak yazar', () => {
    expect(formatDuration(1500)).toBe('25:00');
  });

  it('tek haneli değerleri sıfırla doldurur', () => {
    expect(formatDuration(65)).toBe('01:05');
  });

  it('120 dakikayı (üst sınır) doğru yazar', () => {
    expect(formatDuration(120 * 60)).toBe('120:00');
  });

  it('negatif ve geçersiz değerleri 00:00 kabul eder', () => {
    expect(formatDuration(-5)).toBe('00:00');
    expect(formatDuration(Number.NaN)).toBe('00:00');
  });

  it('küsuratı aşağı yuvarlar', () => {
    expect(formatDuration(59.9)).toBe('00:59');
  });
});
