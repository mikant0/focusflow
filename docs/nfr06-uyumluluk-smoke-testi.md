# NFR-06 Uyumluluk Smoke Testi

| | |
|---|---|
| **Gereksinim** | NFR-06 (uyumluluk / esneklik): tek kod tabanından Android 10+ ve iOS 15+ üzerinde çalışır |
| **Başarı ölçütü** | İki cihazda da uygulama açılır ve aşağıdaki ana akışların **tamamı** geçer; engelleyici hata 0 |
| **Yürüten** | Emir Biçen |
| **Tarih** | ____ |
| **Uygulama sürümü** | main, commit `_______` · ☐ Release derlemesi ☐ Expo Go |
| **Bu turun kapsamı** | **Yalnızca iOS** (Emir'in iPhone'u). Android cihaz bu turda test edilmiyor; ekip kararıyla kapsam dışı bırakıldı. |

> **Kapsam sınırlaması:** NFR-06 ölçütü iki platformu birden istiyor. Bu tur yalnızca iOS'u kanıtlar;
> sonuç bu yüzden en fazla **"Kısmen geçti (iOS)"** olarak işaretlenir. Tek kod tabanı (React Native/Expo)
> ve platforma özgü kod olmaması Android'de farklı sonuç beklenmemesinin gerekçesidir, ama bu bir
> **varsayımdır**, kanıt değildir. Bir Android cihaz bulunursa aynı liste Android sütunuyla tekrarlanır.

## Cihazlar

| | Cihaz 1 (Android) | Cihaz 2 (iOS) |
|---|---|---|
| Model | — | |
| İşletim sistemi sürümü (≥ Android 10 / ≥ iOS 15) | | |
| Ekran boyutu / çözünürlük | | |
| Tema (açık / koyu) | | |
| Sahibi | — (bu turda yok) | Emir |

## Kontrol listesi

Her satırı iPhone'da dene; Android sütunu bu turda **—** kalır. **G** = geçti, **K** = kaldı (nota hata ve ekran görüntüsü adı yazılır), **—** = uygulanamadı / kapsam dışı.

| # | Akış | Gereksinim | Beklenen | Android | iOS | Not |
|---|---|---|---|---|---|---|
| S01 | Uygulama ilk kez açılır | NFR-06 | Çökmeden Odak ekranı açılır; yazılar taşmıyor, alt sekme çubuğu tam görünür | | | |
| S02 | Kayıt ol / giriş yap / çıkış yap (Ayarlar) | FR-01 | Hatalı şifrede anlaşılır uyarı; çıkış sonrası özel veri görünmez | | | |
| S03 | Görev ekle, düzenle, sil, geri al | FR-02 | Başlık 101 karakterde reddedilir; uygulama kapatılıp açılınca görevler durur | | | |
| S04 | Görevden "Odağa başla" | FR-02, FR-04 | Odak ekranı seçili görevle açılır | | | |
| S05 | Odak: başlat → duraklat → devam → iptal | FR-03 | Süre 0 ve 121 dk reddedilir; iptal edilen oturum kaydedilmez | | | |
| S06 | Arka plandan dönüş | FR-03 | 1 dk arka planda bekle; dönünce kalan süre doğru | | | |
| S07 | Bitiş bildirimi | FR-03 | 1 dk'lık oturum bitince bildirim gelir (izin istendiğinde "İzin ver") | | | |
| S08 | Tamamlanan oturum göreve eklenir | FR-04 | Görevin toplam odak süresi artar, oturum bir kez sayılır | | | |
| S09 | Alışkanlık ekle ve işaretle | FR-05 | Seri 1 olur; aynı gün ikinci işaret seriyi artırmaz | | | |
| S10 | Haftalık özet | FR-07 | Toplam odak süresi, yapılan oturumların toplamıyla aynı | | | |
| S11 | Çevrimdışı kayıt ve eşitleme | FR-06 | Uçak modunda görev ekle → hemen görünür; ağ gelince eşitlenir, çift kayıt yok | | | |
| S12 | Açık / koyu tema | NFR-06 | Sistem temasını değiştir; metinler okunur, kontrast sorunu yok | | | |
| S13 | Yatay/dikey ve küçük ekran | NFR-06 | Uygulama dikey kilitli; klavye açılınca giriş alanları kapanmıyor | | | |
| S14 | Hesabı sil | FR-08 | Silme sonrası tekrar girişte eski veri yok | | | |

## Sonuç

| | Android | iOS |
|---|---|---|
| Geçen / toplam | — (kapsam dışı) | __ / 14 |
| Engelleyici hata | | |

- [ ] Kalan her **K** için issue açıldı: #____
- [ ] Ekran görüntüleri ekip klasöründe (`NFR06-<cihaz>-S<no>.png`); kişisel bildirim ya da e-posta görünmüyor.
- [ ] Sonuç `docs/test-matrisi.md` "Uyumluluk smoke testi" satırına işlendi.

**NFR-06 sonucu:** ☐ Geçti (iki platform) ☐ Kısmen geçti (yalnızca iOS) ☐ Kaldı ☒ **Bu dönemde uygulanamadı**

**Durum (15 Aralık):** Kontrol listesi cihaz/süre kalmadığı için uygulanamadı; tablodaki hücreler bilerek boş bırakıldı.

**Kısmi gözlem (kontrol listesinin yerine geçmez):** İlker Tiryaki iPhone'da (Expo Go, giriş yapılmadan, `main` @ `d0bb8a4`) şu akışı sorunsuz denedi: görev seç → odak başlat → duraklat/devam → bitiş bildirimi → uygulamayı kapatıp açınca oturumlar ve görevin toplam odak süresi korunuyor. Bu, S04, S05 (iptal hariç), S07 ve S08 maddelerine dair gayriresmî bir işarettir; maddeler tek tek, kayıtla denenmediği için G olarak işaretlenmedi.
