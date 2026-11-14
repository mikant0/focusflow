# Hesap modülü

- **Sorumlu:** Enes Gökalp
- **Use case:** UC-01
- **Gereksinimler:** FR-01, FR-06, FR-08 (kabul kriterleri için ilgili GitHub issue'larına ve `docs/phase2` sunumuna bakın)

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.
