# Odak modülü

- **Sorumlu:** İlker Tiryaki
- **Use case:** UC-02
- **Gereksinimler:** FR-03, FR-04 (kabul kriterleri için ilgili GitHub issue'larına ve `docs/phase2` sunumuna bakın)

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.

## Isınma (#1)

- İlker Tiryaki ortamı kurdu, `npm run check` yerelde geçti (2026-12-01).
