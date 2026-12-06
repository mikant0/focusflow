# Yapay zekâ kullanım günlüğü (DIR)

Her yapay zekâ kullanımı **aynı gün** bu tabloya yazılır. Dönem sonunda bu kayıtlar dersin resmi
DIR beyan formuna (Week 4 kaynakları) aktarılacak.

AI katkısı: **Düşük** (fikir/öneri alındı, çıktı kullanılmadı ya da çok az kullanıldı),
**Orta** (çıktı düzenlenerek kullanıldı), **Yüksek** (çıktının büyük kısmı kullanıldı).

| # | Tarih | Kim | Görev / aşama | AI aracı | Amaç ve kullanım | AI katkısı | İnsan doğrulaması |
|---|---|---|---|---|---|---|---|
| 1 | Faz 1 | Ekip | Proje fikri araştırması | Claude | Ödev metnine uygun proje fikri önerileri | Düşük | Ekip önerileri kullanmadı, FocusFlow fikrini kendisi geliştirdi |
| 2 | Faz 2 | Ekip | Faz 1 incelemesi, Faz 2 metni, sunum ve not taslağı | OpenAI ChatGPT / Codex | Gereksinimleri düzenleme; kabul kriteri, kalite kapısı, test ve risk önerileri | Yüksek | Öneriler ekipçe kontrol edildi |
| 3 | Faz 2 | Ekip | İki taslağın birleştirilmesi ve sunum revizyonu | Claude | Faz 1 sunumu, iki ekip taslağı ve hocanın maddeleriyle birleşik sunum | Yüksek | Ekip eşikleri, atamaları ve ilerleme bilgisini onayladı |
| 4 | 2026-11-14 | Hüseyin İyibaş | Repo iskeleti ve süreç dokümanları | Claude (Claude Code) | Expo iskeleti, klasör yapısı, CI, PR şablonu, README/CONTRIBUTING, issue metinleri | Yüksek | [doldurulacak: neyi kontrol ettiniz?] |
| 5 | 2026-12-03 | Enes Gökalp | Firebase kurulumu, Emulator Suite, firestore.rules ve T08 erişim testleri (#16) | Gemini | Firebase CLI/Emulator kurulum adımları, firestore.rules kullanıcı izolasyonu/doğrulama kuralları ve T08 Jest test taslağı | Orta | Kurallar ve T08 testleri yerel Firebase Emulator Suite üzerinde çalıştırılarak doğrulandı |
| 6 | 2026-12-03 | Enes Gökalp | T08 Firestore kuralları testi için izole Node Jest yapılandırması | Gemini | `jest.rules.config.cjs`, `package.json` test izolasyonu ve `try/catch` sessiz atlama düzeltmesi | Orta | Emülatörsüz başarısızlık ve `npm run test:rules` ile gerçek emülatör geçişi doğrulandı |
| 7 | 2026-11-30 | Hüseyin İyibaş | SonarCloud CI entegrasyonu | Claude (Claude Code) | SonarCloud ayar dosyası, CI adımı, `npm ci --ignore-scripts` güvenlik düzeltmesi | Yüksek | [doldurulacak: neyi kontrol ettiniz?] |
| 8 | 2026-12-01 | Esra Alkış | Görevler ekranı (FR-02, #6) | Claude (Claude Code) | Görev ekle/düzenle/sil ve geri al, durum (Yapılacak/Yapılıyor/Yapıldı), öncelik, kategori, tarih; başlık doğrulaması (1-100), cihazda saklama (AsyncStorage), ekran ve T06 testleri | Yüksek | Kodu okudum; telefonda (Expo Go) ekleme, düzenleme, silme ve geri almayı, durum/öncelik/kategori/tarih alanlarını, boş, 100+ karakter ve geçersiz tarih uyarılarını, uygulamayı kapatıp açınca verinin kaldığını denedim; `npm run check` geçti |
| 9 | 2026-12-01 / 12-02 | İlker Tiryaki | FR-03/FR-04 odak zamanlayıcı (#7, #8), ADR-0004, review düzeltmesi | Claude | Zamanlayıcı mantığı, göreve bağlı oturum, bitiş bildirimi, ekran, T01/T02 ve oturum testleri, ADR taslağı; review'da bulunan sekme değişiminde durum kaybı için Provider ve testi | Yüksek | Kodu satır satır okudum, `npm run check` yerelde geçti, telefonda Expo Go ile başlat/duraklat/devam/iptal, arka plana alma ve bildirim denendi; düzeltmeden sonra sekme değiştirip dönme telefonda denendi |
| 10 | 2026-12-03 | Emir Biçen | FR-05 alışkanlık modülü ve T03 testleri | Claude | Seri hesabı (habitLogic.ts), ekran, hook ve birim/ekran testlerinin taslağı | Yüksek | Seri hesabını ve testleri okudum, FR-05 kabul kriterleriyle tek tek karşılaştırdım. CI'da lint, tip kontrolü ve testlerin geçtiğini doğruladım. |
| 11 | 2026-12-03 | Emir Biçen | #17: sır taraması (Gitleaks) ve T01–T12 test matrisi | Claude | CI iş akışı ve test matrisi dokümanının taslağı; PR #21 incelemesi | Yüksek | İş akışını ve test matrisini okudum; testlerin gereksinimlerle eşleşmesini Faz 2 planıyla karşılaştırdım. PR'da Gitleaks ve CI kontrollerinin yeşil olduğunu gördüm. |
| 12 | 2026-12-03 | Enes Gökalp | FR-01: Hesap modülü (kayıt, giriş, çıkış, şifre sıfırlama) ve T05 (#5) | Gemini | `authLogic`, `authService`, `useAuth`, `AuthScreen` ve birim/UI/T05 emülatör testleri | Orta | `npm run check` (%99.35 modül kapsamı) ve `npm run test:rules` (T05 + T08) yerelde çalıştırılarak doğrulandı |
| 13 | 2026-12-04 | Enes Gökalp | FR-06: Çevrimdışı eşitleme, tekilleştirme (ADR-0005) ve T09 (#13) | Gemini | `syncLogic`, `syncService`, `useSyncStatus`, `SyncStatusBanner`, ADR-0005 ve T09 20 kesinti birim/emülatör testleri | Orta | `npm run lint`, `npm run typecheck`, `npm run test:coverage` ve `npm run test:rules` (T09 emülatör) yerelde çalıştırılarak doğrulandı |
