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
| 6 | 2026-12-01 / 12-02 | İlker Tiryaki | FR-03/FR-04 odak zamanlayıcı (#7, #8), ADR-0004, review düzeltmesi | Claude | Zamanlayıcı mantığı, göreve bağlı oturum, bitiş bildirimi, ekran, T01/T02 ve oturum testleri, ADR taslağı; review'da bulunan sekme değişiminde durum kaybı için Provider ve testi | Yüksek | Kodu satır satır okudum, `npm run check` yerelde geçti, telefonda Expo Go ile başlat/duraklat/devam/iptal, arka plana alma ve bildirim denendi; düzeltmeden sonra sekme değiştirip dönme telefonda denendi |
