# Odak modülü

- **Sorumlu:** İlker Tiryaki
- **Use case:** UC-02
- **Gereksinimler:** FR-03, FR-04 (kabul kriterleri için ilgili GitHub issue'larına ve `docs/phase2` sunumuna bakın)

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.

## Dosyalar

| Dosya | Ne yapar |
|---|---|
| `timerLogic.ts` | Süre doğrulaması (1–120 dk), durum geçişleri (başlat, duraklat, devam, iptal, bitiş), kalan süre. Bitiş zamanı saklanır ([ADR-0004](../../../docs/adr/0004-arka-planda-zamanlayici.md)). |
| `sessions.ts` | Oturum kimliği, biten odak oturumunu göreve bağlı kayda çevirme, aynı oturumu bir kez ekleme, görev başına toplam süre (FR-04). |
| `notifications.ts` | Bitiş anına yerel bildirim planlama/iptal (`expo-notifications`). |
| `useFocusTimer.ts` | Mantığı ekrana bağlayan hook: saat güncellemesi, arka plandan dönüş, bildirim. |
| `FocusTimerProvider.tsx` | Zamanlayıcı durumunu ekrandan bağımsız tutar; `App.tsx` en dışta sarmalar. Sekme değişince TimerScreen kapansa da oturum ve sayaç korunur. |
| `TimerScreen.tsx` | Ekran: görev seçimi (`useTasks` ile gerçek görev listesi), süre girişi, sayaç ve düğmeler. |
| `sessionStorage.ts` | Giriş yokken tamamlanan oturumları cihazda (AsyncStorage, `focusflow/sessions/v1`) saklar; bozuk/tekrarlı kayıtları ayıklar. |

## Testler

- **T01** süre sınır değerleri 0 · 1 · 120 · 121 dk → `timerLogic.test.ts`
- **T02** durum geçişleri ve arka plandan dönüşte kalan süre → `timerLogic.test.ts`, `TimerScreen.test.tsx`
- **FR-04** göreve bağlama, iptalin eklenmemesi, aynı oturumun bir kez eklenmesi → `sessions.test.ts`
- Sekme değişince (ekran kapanıp açılınca) sayaç ve oturumların korunması → `TimerScreen.test.tsx`

## Oturumların saklanması

- **Giriş yokken:** tamamlanan oturumlar cihazda (AsyncStorage) saklanır; uygulama kapanıp açılınca geri yüklenir.
- **Giriş yapılınca:** oturumlar `users/{uid}/sessions/{sessionId}` olarak eşitlenir. Cihazda kalmış oturumlar hesaba bir kez aktarılır ve cihazdan silinir.
- **Çıkış yapılınca:** hesabın oturumları cihazda tutulmaz.

## Sonraki adımlar

- Çalışan (henüz bitmemiş) oturum uygulama tamamen kapatılınca kaybolur; yalnızca tamamlanan oturumlar saklanır. Gerekirse `endsAt` ile çalışan oturum da saklanabilir.
- Görevler ekranındaki "Odağa başla" kısayolu (#44) birleşince zamanlayıcı seçili görevle açılacak.
- Gerçek cihazda 25 dk oturum sapma ölçümü (NFR-01, T10) yapılacak.

## Isınma (#1)

- İlker Tiryaki ortamı kurdu, `npm run check` yerelde geçti (2026-12-01).
