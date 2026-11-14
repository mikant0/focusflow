# Katkı rehberi

Bu repoda `main` dalına doğrudan kod gönderilmez. Her değişiklik bir pull request (PR) ile gelir.

## Adım adım

1. **İşini seç.** GitHub'da *Issues* sekmesinde sana atanmış issue'yu aç. Kabul kriterleri orada yazıyor.
2. **Güncel `main`'i al ve branch aç.**
   ```bash
   git checkout main
   git pull
   git checkout -b feature/fr-03-zamanlayici
   ```
   Branch adı: `feature/fr-XX-kisa-aciklama`, hata için `fix/...`, doküman için `docs/...`.
3. **Kodla.** Kendi modül klasöründe (`src/features/<modül>`) çalış.
   - Ekran dosyaları (`*.tsx`) yalnızca arayüzü çizer.
   - Hesaplama, doğrulama, durum geçişi gibi mantık ayrı `*.ts` dosyalarında saf fonksiyon olarak yazılır.
   - Her mantık dosyasının yanına `*.test.ts` eklenir. Örnek: `src/shared/formatDuration.ts` ve testi.
4. **Yerelde kontrol et.**
   ```bash
   npm run check
   ```
   Lint hatası 0, tip hatası 0 ve tüm testler yeşil olmalı.
5. **Commit et ve gönder.**
   ```bash
   git add .
   git commit -m "FR-03: süre doğrulaması eklendi"
   git push -u origin feature/fr-03-zamanlayici
   ```
6. **PR aç.** Şablondaki kutuları doldur, açıklamaya `Closes #<issue numarası>` yaz.
7. **İnceleme.** En az bir ekip arkadaşı PR'ı inceleyip onaylar. CI yeşil olmadan merge edilmez.
8. **Merge.** *Squash and merge* kullan, sonra branch'i sil.

## Definition of Done

Bir iş şu dördü tamamsa bitmiş sayılır: kod yazıldı, incelendi, testi geçti, dokümante edildi.

## Kalite kapıları (Faz 2 planından)

| Kapı | Ne zaman | Kriter |
|---|---|---|
| G1 Gereksinim onayı | Sprint başı | Her MVP gereksiniminin ID'si, kabul kriteri, sorumlusu ve testi var |
| G2 PR onayı | Her PR | Lint hatası 0, testler geçer, yeni kod kapsamı ≥ %80, McCabe ≤ 10, en az 1 inceleme |
| G3 Güvenlik onayı | Her PR + sprint sonu | Erişim testleri geçer, kritik/yüksek bulgu 0, sır taraması temiz |
| G4 Demo onayı | Sprint sonu | MVP kabul testleri ve NFR hedefleri geçer, engelleyici hata 0 |

## Kod incelemesinde neye bakılır?

- Değişiklik issue'daki kabul kriterlerini karşılıyor mu?
- Mantık için test var mı, sınır değerler denenmiş mi?
- Fonksiyonlar kısa ve anlaşılır mı (McCabe ≤ 10)?
- Gizli anahtar, token ya da kişisel veri kodda veya logda var mı?
- Başkasının modülüne gereksiz dokunulmuş mu?

## Güvenlik kuralları

- Firebase anahtarları ve servis hesabı dosyaları **repoya konmaz**. Yerelde `.env` dosyasında tutulur (`.gitignore`'da).
- Parola, token ve kişisel içerik `console.log` ile yazdırılmaz.
- Testlerde gerçek kullanıcı verisi değil, Firebase Emulator ve sahte veri kullanılır.

## Yapay zekâ kullanımı (DIR)

Yapay zekâ araçlarını kullanmak serbest, ama her kullanım beyan edilir:

1. PR şablonundaki "Yapay zekâ kullanımı" bölümünü doldur.
2. Aynı gün [docs/ai-kullanim-gunlugu.md](docs/ai-kullanim-gunlugu.md) tablosuna bir satır ekle.

Yapay zekânın ürettiği kod da diğer kodlar gibi insan incelemesinden ve CI'dan geçer; sorumluluğu PR'ı açan kişidedir.
