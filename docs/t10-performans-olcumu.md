# T10 Performans Ölçümü Formu

| | |
|---|---|
| **Test** | T10: Sistem testi / ölçüm |
| **Gereksinim** | NFR-01 (performans verimliliği) |
| **Başarı ölçütü** | (A) 20 soğuk açılışın **en az 19'u ≤ 3 sn** · (B) 25 dk odak oturumunda **sapma ≤ 2 sn** |
| **Yürüten** | Emir Biçen (B2 senaryosu: İlker Tiryaki) |
| **Tarih / yer** | ____ / ____ |
| **Uygulama sürümü** | main, commit `_______` |
| **Cihaz** | iPhone (Emir) · Model: ________ · iOS sürümü: ________ · Pil: %____ |
| **Çalıştırma biçimi** | ☐ Release derlemesi (`npx expo run:ios --configuration Release --device`) ☐ Expo Go |

> **Neden release derlemesi?** Expo Go ve geliştirme sunucusu (Metro) açılışa paket indirme ve
> geliştirici araçlarının yükünü ekler; ölçülen süre gerçek uygulamanınkinden uzun çıkar. Release
> derlemesi alınamazsa ölçüm Expo Go ile yapılır, bu durum sonuç bölümüne **sınırlama** olarak yazılır.

## A. Soğuk açılış (20 deneme)

### Hazırlık

- [ ] Telefon şarjda ya da pil ≥ %50, Düşük Güç Modu **kapalı**.
- [ ] Arka planda başka uygulama yok (son uygulamalar listesi temizlendi).
- [ ] Uygulamada **giriş yapılmamış** (yerel kullanım); ağ bağlantısı açık.
- [ ] iOS Ekran Kaydı (Denetim Merkezi) açılmaya hazır ya da ikinci bir cihazla yavaş çekim video alınıyor. Kare hızı videonun bilgilerinden okunur (genelde 60 fps).

### Soğuk açılış nasıl yapılır?

1. Uygulamayı tamamen kapat: uygulama değiştiricide uygulama kartını yukarı kaydır.
2. 5 sn bekle.
3. Ekran kaydı açıkken ana ekrandaki **uygulama simgesine dokun**.
4. **Odak** ekranı tamamen göründüğünde (görev seçimi ve "Başlat" düğmesi dokunulabilir) kaydı durdur.

### Ölçüm kuralı

- **Başlangıç:** Simgeye dokunma anı (videoda dokunma efektinin göründüğü ilk kare).
- **Bitiş:** Odak ekranının tamamen çizildiği ilk kare (açılış ekranı/animasyon bitti, içerik görünüyor).
- **Süre** = (bitiş karesi − başlangıç karesi) / fps. Örnek: 60 fps'te 150 kare → 2,50 sn.
- Kronometre ile ölçülürse ±0,2 sn hata payı not edilir; video yöntemi tercih edilir.

### Sonuç tablosu

| # | Süre (sn) | ≤ 3 sn? | Not | # | Süre (sn) | ≤ 3 sn? | Not |
|---|---|---|---|---|---|---|---|
| 1 | | | | 11 | | | |
| 2 | | | | 12 | | | |
| 3 | | | | 13 | | | |
| 4 | | | | 14 | | | |
| 5 | | | | 15 | | | |
| 6 | | | | 16 | | | |
| 7 | | | | 17 | | | |
| 8 | | | | 18 | | | |
| 9 | | | | 19 | | | |
| 10 | | | | 20 | | | |

**Özet:** ≤ 3 sn olan deneme sayısı: ____ / 20 · Ortalama: ____ sn · En yavaş: ____ sn · Medyan: ____ sn

**Sonuç (A):** ☐ Geçti (≥ 19/20) ☐ Kaldı

## B. 25 dakikalık oturumda zamanlayıcı sapması

Zamanlayıcı kalan süreyi değil bitiş zamanını (`endsAt`) saklar (ADR-0004). Bu test, uygulama ön
planda kaldığında **ve** arka plana atıldığında bitişin gerçek saate göre kaç saniye kaydığını ölçer.

### Referans saat

Telefonun saati otomatik (ağdan) ayarlı olmalı. Referans olarak ikinci bir cihazda saniye gösteren
bir saat (ör. time.is) ya da kronometre kullanılır.

### Senaryolar

| Senaryo | Nasıl yapılır? |
|---|---|
| B1 · Ön planda | 25 dk odak başlat, ekran açık kalsın (otomatik kilit kapalı). |
| B2 · Arka planda | 25 dk odak başlat, 1. dakikada ana ekrana dön, ekranı kilitle, 20. dakikada geri aç. |
| B3 · Duraklat/devam | 25 dk odak başlat, 5. dakikada 2 dk duraklat, sonra devam et (beklenen toplam: 27 dk). |

### Ölçüm kuralı

- **Başlangıç:** "Başlat"a dokunulduğu an, referans saatte kaydedilir (`T0`).
- **Bitiş:** Uygulamada sayaç 00:00'a geldiği **ya da** bitiş bildirimi geldiği an (`T1`). Hangisi kullanıldıysa not edilir.
- **Beklenen bitiş** = `T0 + 25:00` (B3'te `T0 + 27:00`).
- **Sapma** = `T1 − beklenen bitiş` (saniye, işaretli: + geç, − erken).

### Sonuç tablosu

| Senaryo | T0 (ss:dd:sn) | Beklenen bitiş | T1 (gerçek bitiş) | Bitiş nasıl görüldü? (sayaç / bildirim) | Sapma (sn) | ≤ 2 sn? |
|---|---|---|---|---|---|---|
| B1 | | | | | | |
| B2 | 22:09:25 | 22:34:25 | 22:34:24 | Sayaç 00:00 (bitiş bildirimi de geldi) | **−1** | ✅ |
| B3 | | | | | | |

**B2 notu (9 Aralık, İlker Tiryaki):** İlker'in iPhone'u, Expo Go, giriş yapılmadan, `main`. Telefon 1. dakikada
kilitlendi; ara kontrol planlanan 20. dakika yerine 22. dakikada (22:31:28) yapıldı, o anda kalan süre 2:56
(beklenen 2:57, ölçüm/okuma payı içinde). Bitiş bildirimi geldi; uygulama kapatılıp açılınca oturumlar
korunuyordu (önceki günün oturumu dahil). Eksik bilgi: commit kodu, telefon modeli ve iOS sürümü İlker'den istendi.

**Sonuç (B):** ☐ Geçti (üç senaryoda da \|sapma\| ≤ 2 sn) ☐ Kaldı · **Ara durum (9 Aralık):** B2 geçti; B1 ve B3 10 Aralık'ta ölçülecek.

## Genel sonuç ve kanıt

- [ ] Ekran kayıtları ekip klasörüne yüklendi (dosya adları: `T10-A-01.mp4` … `T10-B3.mp4`). Kayıtlarda kişisel bildirim/mesaj görünmüyor.
- [ ] Sonuçlar `docs/test-matrisi.md` T10 satırına işlendi.
- [ ] Kalan bir sınırlama ya da hata varsa issue açıldı: #____

**T10 sonucu:** ☐ Geçti (A ve B) ☐ Kaldı · **Ara durum (9 Aralık):** kısmi, yalnızca B2 ölçüldü · **Sınırlamalar:** Expo Go ile ölçüm (B2)
