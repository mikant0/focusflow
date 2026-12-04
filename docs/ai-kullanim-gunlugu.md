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
| 7 | 2026-12-03 | Enes Gökalp | FR-01: Hesap modülü (kayıt, giriş, çıkış, şifre sıfırlama) ve T05 (#5) | Gemini | `authLogic`, `authService`, `useAuth`, `AuthScreen` ve birim/UI/T05 emülatör testleri | Orta | `npm run check` (%99.35 modül kapsamı) ve `npm run test:rules` (T05 + T08) yerelde çalıştırılarak doğrulandı |
| 8 | 2026-12-04 | Enes Gökalp | FR-06: Çevrimdışı eşitleme, tekilleştirme (ADR-0005) ve T09 (#13) | Gemini | `syncLogic`, `syncService`, `useSyncStatus`, `SyncStatusBanner`, ADR-0005 ve T09 20 kesinti birim/emülatör testleri | Orta | `npm run lint`, `npm run typecheck`, `npm run test:coverage` ve `npm run test:rules` (T09 emülatör) yerelde çalıştırılarak doğrulandı |
| 9 | 2026-12-04 | Enes Gökalp | FR-08: Hesap ve alt koleksiyon silme (ADR-0006) ve T12 (#15) | Gemini | `accountDeletion`, `authService`/`useAuth`/`AuthScreen` silme akışı, ADR-0006 ve T12 birim/UI/emülatör testleri | Orta | `npm run lint`, `npm run typecheck`, `npm run test:coverage` ve `npm run test:rules` (T12 emülatör) yerelde çalıştırılarak doğrulandı |
