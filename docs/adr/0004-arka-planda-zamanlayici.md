# ADR-0004: Arka planda zamanlayıcı (zaman damgası yaklaşımı)

- **Durum:** Kabul edildi (1 Aralık 2026)
- **Karar veren:** İlker Tiryaki
- **İlgili:** FR-03, FR-04, NFR-01, risk P1 (arka planda zamanlayıcı sapması), issue #7

## Bağlam

Mobil işletim sistemleri, uygulama arka plana geçince JavaScript zamanlayıcılarını (`setInterval`)
yavaşlatır ya da tamamen durdurur. Kalan süreyi her saniye bir azaltarak tutan bir sayaç,
kullanıcı başka bir uygulamaya geçip döndüğünde geride kalır. NFR-01 hedefi: 25 dk oturumda sapma ≤ 2 sn.

## Seçenekler

| Seçenek | Artı | Eksi |
|---|---|---|
| Sayaç: kalan süreyi her tick'te azalt | Basit | Arka planda tick gelmez, süre kayar (P1 riski gerçekleşir) |
| Arka plan görevi (background task) ile sayacı canlı tut | Sayaç arka planda da işler | Ek native modül, platform kısıtları, Expo Go'da sınırlı; pil tüketimi |
| **Zaman damgası: bitiş zamanını (endsAt) sakla, kalan = endsAt − şimdi** | Arka planda hiçbir şey çalışmasa da dönüşte süre doğru; saf fonksiyon, kolay test | Duraklatmada kalan süreyi ayrıca saklamak gerekir |

## Karar

- Çalışan oturumda yalnızca **bitiş zamanı (`endsAt`)** saklanır. Kalan süre her ekran güncellemesinde
  `endsAt − Date.now()` olarak hesaplanır.
- **Duraklat:** `remainingMs = endsAt − şimdi` saklanır, `endsAt` atılır.
  **Devam:** yeni `endsAt = şimdi + remainingMs`.
- Uygulama ön plana dönünce (`AppState` → `active`) süre hemen yeniden hesaplanır. Süre arka planda
  dolduysa oturum bitmiş sayılır ve bitiş anı olarak `endsAt` kaydedilir (dönüş anı değil).
- Bitiş bildirimi, oturum başlarken `endsAt` anına **yerel bildirim** olarak planlanır
  (`expo-notifications`). Duraklat ve iptal planlanmış bildirimi siler. Böylece uygulama kapalıyken de
  kullanıcı bilgilendirilir.
- Mantık `src/features/timer/timerLogic.ts` içinde saf fonksiyonlardır (zaman `now` parametresiyle verilir).

## Sonuçlar

- T02 testi arka planı, saati ileri alıp ara tick vermeden simüle eder; sapma 0 ms.
- Cihaz saatinin elle değiştirilmesi süreyi etkiler; kabul edilebilir bir sınırlama olarak not edildi.
- Android 12+ cihazlarda kesin alarm izni yoksa bildirim birkaç saniye gecikebilir; ekrandaki süre
  bundan etkilenmez.
- NFR-01'in cihaz ölçümü (T10) gerçek cihazda ayrıca yapılacak.
