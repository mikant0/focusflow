# FocusFlow

Odak zamanlayıcı, görev yönetimi ve alışkanlık takibini tek uygulamada birleştiren mobil uygulama.
SWE401 Software Quality Standards dersi grup projesi (2026-2027 Güz).

- **Teknoloji:** React Native (Expo SDK 58), TypeScript, Firebase (Auth + Firestore)
- **Kalite araçları:** ESLint, Jest, GitHub Actions, SonarCloud, Dependabot
- **Faz 2 sunumu:** [docs/phase2](docs/phase2)

## Kurulum

Gerekenler: [Node.js 22+](https://nodejs.org), Git ve telefonda **Expo Go** uygulaması (ya da Android emülatörü).

```bash
git clone https://github.com/mikant0/focusflow.git
cd focusflow
npm install
npx expo start
```

Terminalde çıkan QR kodu Expo Go ile okutun. Tarayıcıda görmek için `w` tuşuna basın
(ilk seferde `npx expo install react-dom react-native-web` gerekir).

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npx expo start` | Geliştirme sunucusunu başlatır |
| `npm run lint` | ESLint (McCabe ≤ 10 kuralı dahil) |
| `npm run typecheck` | TypeScript tip kontrolü |
| `npm test` | Jest testleri |
| `npm run test:coverage` | Testler + kapsam raporu (`coverage/`) |
| `npm run check` | Lint + tip kontrolü + testler: **PR açmadan önce bunu çalıştırın** |

Yeni paket eklerken `npm install` yerine `npx expo install <paket>` kullanın; SDK ile uyumlu sürümü seçer.

## Klasör yapısı ve sorumlular

```
App.tsx                  Geçici sekme çubuğu (ortak dosya)
src/
  features/
    auth/                Enes Gökalp     UC-01 · FR-01, FR-06, FR-08
    tasks/               Esra Alkış      UC-03 · FR-02
    timer/               İlker Tiryaki   UC-02 · FR-03, FR-04
    habits/              Emir Biçen      UC-04 · FR-05
    stats/               Hüseyin İyibaş  UC-05 · FR-07
  shared/                Ortak tema, bileşenler, yardımcı fonksiyonlar
docs/
  adr/                   Mimari karar kayıtları
  phase2/                Faz 2 sunumu
  ai-kullanim-gunlugu.md Yapay zekâ kullanım kaydı (DIR)
.github/                 CI, PR şablonu, Dependabot
```

Herkes kendi modül klasöründe çalışır. Ortak dosyalara (`App.tsx`, `src/shared`, `package.json`)
dokunan değişiklikleri PR açıklamasında belirtin.

## Nasıl katkı verilir?

Kısaca: issue'nu al → branch aç → kodla + test yaz → `npm run check` → PR aç → bir arkadaşın incelesin → merge.
Ayrıntılar için [CONTRIBUTING.md](CONTRIBUTING.md).

## Ekip

| Üye | Rol |
|---|---|
| Hüseyin İyibaş | Proje yöneticisi, Scrum Master, dokümantasyon |
| Esra Alkış | UI/UX + Frontend |
| İlker Tiryaki | Frontend (zamanlayıcı, görevler) |
| Enes Gökalp | Backend (Firebase, kimlik doğrulama, veri modeli) |
| Emir Biçen | Kalite / Test (CI, SonarCloud, test planı) |
