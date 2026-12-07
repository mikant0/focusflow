# Haftalık Özet modülü

- **Sorumlu:** Hüseyin İyibaş
- **Use case:** UC-05
- **Gereksinimler:** FR-07 (kabul kriterleri için ilgili GitHub issue'larına ve `docs/phase2` sunumuna bakın)

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.

## Dosyalar

| Dosya | Ne yapar |
|---|---|
| `statsLogic.ts` | Hafta aralığı (Pazartesi 00:00, yerel saat), haftalık toplam, günlük dağılım, tamamlanan görev sayısı, süre biçimi. |
| `StatsScreen.tsx` | Oturumları zamanlayıcı sağlayıcısından, görevleri `useTasks` ile (cihazdan ya da eşitlenen hesaptan) okur; özet kartları ve günlük çubukları çizer. |

## Sınırlar

- Giriş yapılmadan oturumlar bellekte kalır; uygulama kapanınca haftalık toplam sıfırlanır. Giriş yapılınca Firestore'dan okunur.
- Görevlerde tamamlanma tarihi tutulmadığı için "tamamlanan görev" haftalık değil, toplam yapılmış görev sayısıdır.
- Alışkanlık serisi özete eklenmedi; alışkanlıklar henüz ortak bir depoda tutulmuyor.
