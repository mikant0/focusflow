# Yayın (deploy) süreci

FocusFlow'un web sürümü **Firebase Hosting** üzerinde yayınlanır (proje: `focusflow-7fe5f`).
Mobil sürüm Expo Go ile çalışır; release derlemesi (APK/IPA) bu dönemde üretilmedi (bkz. kalite raporu, sınırlamalar).

## Adımlar

1. `.env` dosyasında Firebase web ayarları dolu olmalı (`.env.example` şablonuna bakın). Bu değerler derleme sırasında pakete gömülür; Firebase web anahtarları herkese açık tasarlanmıştır, güvenlik `firestore.rules` ile sağlanır.
2. Bağımlılıkları kurun: `npm ci`
3. Kalite kontrolü: `npm run check` (lint + tip + testler). Geçmeden yayınlamayın (G2).
4. Web derlemesi: `npm run build:web` → `dist/` klasörü oluşur.
5. Giriş yapın (bir kez): `npx firebase-tools login`
6. Yayınlayın: `npx firebase-tools deploy --only hosting`
7. Güvenlik kuralları değiştiyse: `npx firebase-tools deploy --only firestore:rules`

## Doğrulama (yayın sonrası)

- Adres açılıyor mu: `https://focusflow-7fe5f.web.app`
- Giriş yap, görev ekle, odak başlat, sekmeyi kapat-aç: veri duruyor mu (FR-01, FR-02, FR-03, FR-06).
- Tarayıcı konsolunda hata yok.

## Geri alma

Firebase konsolu → Hosting → Sürüm geçmişi → önceki sürümde "Geri al". Kod tarafında ilgili PR geri alınır ve adımlar yeniden çalıştırılır.

## Sınırlamalar

- Yayın elle yapılır (CI'dan otomatik değil); gizli anahtar gerekmeden CI'da deploy için servis hesabı gerekir, bu dönem kapsamı dışında bırakıldı.
- Test edilen platformlar telefon (Expo Go); web sürümü demo ve yayın amaçlıdır, NFR-06 smoke testi web için yapılmadı.
