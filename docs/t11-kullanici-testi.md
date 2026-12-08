# T11 Kullanıcı Testi Formu

| | |
|---|---|
| **Test** | T11: Kabul / kullanıcı testi |
| **Gereksinim** | NFR-02 (kullanılabilirlik), FR-02 (görevler), FR-03 (odak) |
| **Başarı ölçütü** | 5 katılımcıdan **en az 4'ü**, **yardım almadan** görev ekleyip odak başlatır ve **her biri ≤ 60 sn** sürer |
| **Yürüten** | Esra Alkış |
| **Tarih / yer** | ____ / ____ |
| **Uygulama sürümü** | main, commit `_______` (Expo Go, telefon: ________) |

## 1. Hazırlık (her katılımcıdan önce)

- [ ] Uygulama **giriş yapılmadan** (yerel kullanım) açık. Önceki katılımcının görevleri silindi.
- [ ] Uygulama açılış ekranında (**Odak** sekmesi) duruyor, hiçbir menü açık değil.
- [ ] Zamanlayıcı çalışmıyor (boşta).
- [ ] Telefonun ekranı açık, kronometre (ikinci telefon ya da saat) sıfırda.
- [ ] Katılımcı projeyi daha önce kullanmamış biri.

## 2. Katılımcıya okunacak yönerge

> "Bu bir uygulama testi, sizi değil uygulamayı test ediyoruz. Yanlış yapmanız diye bir şey yok.
> Sizden istediğim: **'Ödev oku' adında yeni bir görev ekleyin ve bu görev için bir odak oturumu başlatın.**
> Bitti dediğinizde ya da 60 saniye dolduğunda duracağız. Mümkünse ne düşündüğünüzü sesli söyleyin.
> Takılırsanız bana sorabilirsiniz ama önce kendiniz denemenizi rica ediyorum."

Yönergeyi okuduktan sonra ekranı ya da düğmeleri **göstermeyin**, ipucu vermeyin.

## 3. Ölçüm kuralları

- **Başlangıç:** Katılımcı telefona ilk dokunduğu an kronometre başlar.
- **Bitiş:** Odak sayacı geri saymaya başladığı an (ekranda "Odak: Ödev oku" görünür) kronometre durur.
- **Yardımsız:** Test boyunca yürütücü hiçbir ipucu vermediyse "Evet". Herhangi bir yönlendirme
  ("Görevler sekmesine bak", "şu düğme" vb.) verildiyse "Hayır" ve not düşülür.
- **Başarılı:** Yardımsız = Evet **ve** süre ≤ 60 sn **ve** odak doğru görevle (Ödev oku) başladı.
- 60 sn dolunca görev bitmemişse süre "> 60" yazılır, katılımcının bitirmesine izin verilebilir ama sonuç **Başarısız** sayılır.

> Kişisel veri toplanmaz: katılımcılar yalnızca K1–K5 diye kodlanır. Ad, telefon numarası, fotoğraf kaydedilmez.

## 4. Sonuç tablosu

| Katılımcı | Daha önce benzer uygulama kullandı mı? (E/H) | Süre (sn) | Yardımsız mı? (E/H) | Doğru görevle başladı mı? (E/H) | Kolaylık (1 çok zor – 5 çok kolay) | Başarılı mı? (E/H) |
|---|---|---|---|---|---|---|
| K1 | | | | | | |
| K2 | | | | | | |
| K3 | | | | | | |
| K4 | | | | | | |
| K5 | | | | | | |

## 5. Gözlem notları

Her katılımcı için: nerede durakladı, hangi ekrana gitti, hangi düğmeyi aradı, ne söyledi?

| Katılımcı | İzlediği yol (ör. Odak → Görevler → Ekle → Odağa başla → Başlat) | Takıldığı yer / yorumu |
|---|---|---|
| K1 | | |
| K2 | | |
| K3 | | |
| K4 | | |
| K5 | | |

## 6. Değerlendirme

| | Değer |
|---|---|
| Başarılı katılımcı sayısı | ___ / 5 |
| Ortalama süre | ___ sn |
| En uzun süre | ___ sn |
| Yardım gereken katılımcı sayısı | ___ |
| **T11 sonucu** (≥ 4 başarılı ise ✅, değilse ❌) | |

**Bulunan sorunlar ve önerilen düzeltmeler:**

1. ______________________________________
2. ______________________________________

Test sonrası `docs/test-matrisi.md` içindeki T11 satırı bu sonuca göre güncellenir.
