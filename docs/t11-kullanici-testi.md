# T11 Kullanıcı Testi Formu

| | |
|---|---|
| **Test** | T11: Kabul / kullanıcı testi |
| **Gereksinim** | NFR-02 (kullanılabilirlik), FR-02 (görevler), FR-03 (odak) |
| **Başarı ölçütü** | 5 katılımcıdan **en az 4'ü**, **yardım almadan** görev ekleyip odak başlatır ve **her biri ≤ 60 sn** sürer |
| **Yürüten** | Esra Alkış |
| **Tarih** | 2026-12-09 |
| **Uygulama sürümü** | main, commit `5da1fd6` (Expo Go, iPhone 15, giriş yapılmadan yerel kullanım) |

## 1. Hazırlık (her katılımcıdan önce)

- [x] Uygulama **giriş yapılmadan** (yerel kullanım) açık. Önceki katılımcının görevleri silindi.
- [x] Uygulama açılış ekranında (**Odak** sekmesi) duruyor, hiçbir menü açık değil.
- [x] Zamanlayıcı çalışmıyor (boşta).
- [x] Telefonun ekranı açık, kronometre (ikinci telefon ya da saat) sıfırda.
- [x] Katılımcı projeyi daha önce kullanmamış biri.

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
| K1 | H | 27 | E | E | 5 | **E** |
| K2 | H | 60 | **H** | **H** | 2 | **H** |
| K3 | E | 40 | E | E | 4 | **E** |
| K4 | E | 53 | E | E | 4 | **E** |
| K5 | H | 19 | E | E | 5 | **E** |

## 5. Gözlem notları

Her katılımcı için: nerede durakladı, hangi ekrana gitti, hangi düğmeyi aradı, ne söyledi?

| Katılımcı | İzlediği yol (ör. Odak → Görevler → Ekle → Odağa başla → Başlat) | Takıldığı yer / yorumu |
|---|---|---|
| K1 | Odak → Görevler → başlık yazdı → Ekle → Odağa başla → Başlat | Kategori alanının ne olduğunu anlamakta birkaç saniye zorlandı |
| K2 | Odak → Görevler sekmesini bulamadı (yardımla ulaştı) | Alt menüde sekme adları yazmadığı için Görevler'i bulmakta zorlandı; yönlendirme gerekti, odak doğru görevle başlatılamadı |
| K3 | Odak → Görevler → başlık yazdı → Ekle → Odağa başla → Başlat | Takılmadı |
| K4 | Odak → Görevler → başlık yazdı → Ekle → Odağa başla → Başlat | Uygulama Odak ekranında açıldığı için Görevler sekmesini bulmakta zorlandı, sonra kendisi buldu |
| K5 | Odak → Görevler → başlık yazdı → Ekle → Odağa başla → Başlat | Takılmadı: "gayet anlaşılır" |

## 6. Değerlendirme

| | Değer |
|---|---|
| Başarılı katılımcı sayısı | **4 / 5** |
| Ortalama süre | 39,8 sn (27, 60, 40, 53, 19) |
| En uzun süre | 60 sn (K2, yardımlı) · başarılılar arasında 53 sn (K4) |
| Yardım gereken katılımcı sayısı | 1 (K2) |
| Ortalama kolaylık puanı | 4,0 / 5 |
| **T11 sonucu** (≥ 4 başarılı ise ✅, değilse ❌) | **✅ Geçti (4/5)** |

**Bulunan sorunlar ve önerilen düzeltmeler:**

1. **Görevler sekmesi zor bulunuyor (K2 başarısız, K4 duraksadı).** Alttaki menüde yalnızca seçili sekmenin adı
   yazıyor, diğerleri sadece simge. Uygulama Odak ekranında açıldığı için kullanıcı önce görev ekleyecek yeri arıyor.
   *Öneri:* Alt menüde tüm sekmelerin adını göstermek ya da Odak ekranında görev yokken "Görev ekle" düğmesiyle
   Görevler sekmesine yönlendirmek. (`App.tsx` / `TimerScreen.tsx`, ekiple karar verilecek.)
2. **Kategori alanı ilk bakışta anlaşılmıyor (K1).** *Öneri:* Yer tutucu metne örnek eklemek
   (ör. "Kategori, ör. Okul (isteğe bağlı)").

Daha önce benzer uygulama kullanmamış 3 katılımcıdan 2'si (K1, K5) en hızlı sürelerle başardı; başarısız olan
tek katılımcı (K2) da benzer uygulama kullanmamıştı ve sorun sekme bulma adımındaydı, görev ekleme ve
"Odağa başla" adımlarında takılan olmadı.

Test sonrası `docs/test-matrisi.md` içindeki T11 satırı bu sonuca göre güncellendi.
