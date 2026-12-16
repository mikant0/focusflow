# NFR-06 Uyumluluk Smoke Testi

| | |
|---|---|
| **Gereksinim** | NFR-06 (uyumluluk / esneklik): tek kod tabanından Android 10+ ve iOS 15+ üzerinde çalışır |
| **Başarı ölçütü** | İki cihazda da uygulama açılır ve aşağıdaki ana akışların **tamamı** geçer; engelleyici hata 0 |
| **Yürüten** | iOS: Emir Biçen · Android: Hüseyin İyibaş |
| **Tarih** | iOS: 16 Aralık 2026 · Android: 15 Aralık 2026 |
| **Uygulama sürümü** | iOS: main, commit `6ba58c9` (#62 sonrası) · Expo Go · Android: commit yürütenin bildirimine dahil değil (15 Aralık'ta `main` `d0bb8a4` idi); çalıştırma biçimi bildirilmedi · ☐ Release derlemesi |
| **Bu turun kapsamı** | **iOS** (Emir'in iPhone 12'si) ve **Android** (Hüseyin'in Xiaomi Redmi Note 14 Pro'su) |

> **Kapsam notu:** İki platform da denendi (iOS 16 Aralık, Android 15 Aralık). Android testi, iOS testinden
> önceki bir sürümde yapıldı; sonuçlar yürütenin gözlemine dayanır, ekran görüntüsü ve Android sürüm numarası
> bildirilmedi (aşağıdaki sınırlamalara bakın).

## Cihazlar

| | Cihaz 1 (Android) | Cihaz 2 (iOS) |
|---|---|---|
| Model | Xiaomi Redmi Note 14 Pro | iPhone 12 |
| İşletim sistemi sürümü (≥ Android 10 / ≥ iOS 15) | bildirilmedi | iOS 26.4.2 |
| Ekran boyutu / çözünürlük | bildirilmedi | 6,1" · 2532 × 1170 |
| Tema (açık / koyu) | bildirilmedi | Koyu (S12'de açık tema da denendi) |
| Sahibi | Hüseyin | Emir |

**Ortam:** Expo Go, geliştirme sunucusu Emir'in Mac'inde (`npx expo start`); Mac telefonun kişisel erişim
noktasına bağlı. Uygulama gerçek Firebase projesine (`focusflow-7fe5f`) bağlandı; giriş için gerçek olmayan
bir test hesabı açıldı ve S14'te silindi.

## Kontrol listesi

Her satır iPhone'da ve Android cihazda denendi. **G** = geçti, **K** = kaldı, **—** = uygulanamadı / kapsam dışı. Android sütunu yürütenin (Hüseyin) bildirimidir: 14/14 G; madde bazlı not bildirilmedi.

| # | Akış | Gereksinim | Beklenen | Android | iOS | Not |
|---|---|---|---|---|---|---|
| S01 | Uygulama ilk kez açılır | NFR-06 | Çökmeden Odak ekranı açılır; yazılar taşmıyor, alt sekme çubuğu tam görünür | G | G | |
| S02 | Kayıt ol / giriş yap / çıkış yap (Ayarlar) | FR-01 | Hatalı şifrede anlaşılır uyarı; çıkış sonrası özel veri görünmez | G | G | İlk denemede "beklenmeyen hata": yerelde `.env` yoktu, uygulama demo API anahtarıyla bağlanmaya çalıştı (ortam sorunu, uygulama hatası değil). `.env` oluşturulunca kayıt, hatalı şifre uyarısı, giriş ve çıkış beklendiği gibi |
| S03 | Görev ekle, düzenle, sil, geri al | FR-02 | Başlık 101 karakterde reddedilir; uygulama kapatılıp açılınca görevler durur | G | G | |
| S04 | Görevden "Odağa başla" | FR-02, FR-04 | Odak ekranı seçili görevle açılır | G | G | |
| S05 | Odak: başlat → duraklat → devam → iptal | FR-03 | Süre 0 ve 121 dk reddedilir; iptal edilen oturum kaydedilmez | G | G | Süre Ayarlar → Zamanlayıcı'dan girildi: 0 ve 121 hata mesajı verdi, 1 kabul edildi (Odak ekranı 1:00) |
| S06 | Arka plandan dönüş | FR-03 | 1 dk arka planda bekle; dönünce kalan süre doğru | G | G | 1 dk'lık oturum arka planda tamamlandı |
| S07 | Bitiş bildirimi | FR-03 | 1 dk'lık oturum bitince bildirim gelir (izin istendiğinde "İzin ver") | G | G | |
| S08 | Tamamlanan oturum göreve eklenir | FR-04 | Görevin toplam odak süresi artar, oturum bir kez sayılır | G | G | |
| S09 | Alışkanlık ekle ve işaretle | FR-05 | Seri 1 olur; aynı gün ikinci işaret seriyi artırmaz | G | G | Aynı gün ikinci işaret mümkün değil; bugünkü işaret kaldırılabiliyor (tasarım gereği) |
| S10 | Haftalık özet | FR-07 | Toplam odak süresi, yapılan oturumların toplamıyla aynı | G | G | |
| S11 | Çevrimdışı kayıt ve eşitleme | FR-06 | Uçak modunda görev ekle → hemen görünür; ağ gelince eşitlenir, çift kayıt yok | G | G | Çıkış yapıp tekrar girince görev duruyor |
| S12 | Açık / koyu tema | NFR-06 | Sistem temasını değiştir; metinler okunur, kontrast sorunu yok | G | G | Koyu → açık, iki temada da tüm ekranlar okunur |
| S13 | Yatay/dikey ve küçük ekran | NFR-06 | Uygulama dikey kilitli; klavye açılınca giriş alanları kapanmıyor | G | G | Yön kilidi kapalıyken uygulama dikey kaldı |
| S14 | Hesabı sil | FR-08 | Silme sonrası tekrar girişte eski veri yok | G | G | |

## Sonuç

| | Android | iOS |
|---|---|---|
| Geçen / toplam | **14 / 14** | **14 / 14** |
| Engelleyici hata | 0 (yürütenin bildirimi) | 0 |

- [x] Kalan her **K** için issue açıldı: K yok
- [ ] Ekran görüntüleri ekip klasöründe (`NFR06-<cihaz>-S<no>.png`): bu turda ekran görüntüsü alınmadı
- [x] Sonuç `docs/test-matrisi.md` "Uyumluluk smoke testi" satırına işlendi.

**NFR-06 sonucu:** ☒ **Geçti (iki platform: iOS 14/14, Android 14/14)** ☐ Kısmen geçti ☐ Kaldı ☐ Bu dönemde uygulanamadı

**Sınırlamalar:** Test Expo Go ile yapıldı (Android için çalıştırma biçimi bildirilmedi), release derlemesiyle
değil. Her platformda tek cihaz; Android sürüm numarası bildirilmediği için ≥ Android 10 alt sınırı bu kayıttan
doğrulanamıyor; iOS 15 alt sınırı da denenmedi. Android testi, `#62` öncesi bir sürümde (15 Aralık) yapıldı. Ekran
görüntüsü yok; sonuçlar yürütenlerin gözlemine dayanıyor.

**Önceki kayıt (15 Aralık):** Kontrol listesi o tarihte uygulanamamış, İlker Tiryaki'nin iPhone'da S04, S05
(iptal hariç), S07 ve S08'e dair gayriresmî gözlemi kayda alınmıştı. Bu tur o maddeleri de kapsıyor.
