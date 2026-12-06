# Test matrisi (T01–T12)

Faz 2 test planının izlenebilirlik tablosu: her test bir FR/NFR'ye, bir sorumluya ve repodaki bir
test dosyasına bağlıdır. G1 (gereksinim onayı) ve G4 (demo onayı) kapılarının kanıtı bu tablodur.

- **Sahibi:** Emir Biçen (Kalite / Test)
- **Güncelleme kuralı:** Bir testi ekleyen ya da durumunu değiştiren PR, bu tablodaki satırı da günceller.
- **Son güncelleme:** 3 Aralık 2026

Durum: ✅ main'de ve CI'da yeşil · 🟡 PR'da (inceleme bekliyor) · ⏳ henüz yazılmadı

## Otomatik testler

| Test | Ne doğrulanır | Gereksinim | Seviye | Teknik | Sorumlu | Test dosyası | Durum |
|---|---|---|---|---|---|---|---|
| T01 | Süre sınır değerleri: 0 · 1 · 120 · 121 dk | FR-03 | Birim | Sınır değer | İlker | `src/features/timer/timerLogic.test.ts` | 🟡 #22 |
| T02 | Zamanlayıcı durum geçişleri; arka plandan dönüşte kalan süre | FR-03 | Birim | Durum geçişi | İlker | `src/features/timer/timerLogic.test.ts` | 🟡 #22 |
| T03 | Gün sınırı ve seri: aynı gün çift işaret, atlanan gün, 23:59 / 00:00 | FR-05 | Birim | Sınır değer | Emir | `src/features/habits/habitLogic.test.ts` | 🟡 #25 |
| T04 | Haftalık toplam = oturum kayıtlarının toplamı | FR-07 | Birim | White-box | Hüseyin | — | ⏳ (#14) |
| T05 | Giriş / çıkış; çıkış sonrası özel veriye erişim | FR-01 | Entegrasyon | Black-box | Enes | [auth.emulator.test.ts](../src/features/auth/auth.emulator.test.ts), [SyncProvider.test.tsx](../src/features/auth/SyncProvider.test.tsx) | ✅ |
| T06 | Görev CRUD; başlık 0 · 1 · 100 · 101 karakter | FR-02 | Entegrasyon | Denklik sınıfı | Esra | `src/features/tasks/taskModel.test.ts`, `TasksScreen.test.tsx` | 🟡 #24 |
| T07 | Çift oturum: aynı oturum iki kez kaydedilmez | FR-04 | Entegrasyon | Black-box | İlker | `src/features/timer/sessions.test.ts` | 🟡 #22 |
| T08 | Yetkisiz erişim: A kullanıcısı B'nin kaydını okuyamaz/yazamaz | NFR-04 | Entegrasyon | Olumsuz test | Enes | `src/shared/firestore.rules.test.ts` (`npm run test:rules`, Firestore Emulator) | ✅ #26 |
| T09 | Çevrimdışı eşitleme: 20 kesinti senaryosu | FR-06, NFR-03 | Entegrasyon | Hata | Enes | [syncService.test.ts](../src/features/auth/syncService.test.ts), [sync.emulator.test.ts](../src/features/auth/sync.emulator.test.ts), [SyncProvider.test.tsx](../src/features/auth/SyncProvider.test.tsx) | ✅ |

## Ölçüm, kullanıcı ve kabul testleri

| Test | Ne doğrulanır | Gereksinim | Seviye | Teknik | Sorumlu | Kanıt | Durum |
|---|---|---|---|---|---|---|---|
| T10 | 20 soğuk açılışın ≥ 19'u ≤ 3 sn; 25 dk oturumda sapma ≤ 2 sn | NFR-01 | Sistem | Ölçüm | İlker + Emir | Cihaz ölçüm tablosu (Sprint 4) | ⏳ |
| T11 | 5 kişiden ≥ 4'ü yardımsız görev ekleyip odak başlatır, her biri ≤ 60 sn | NFR-02 | Kabul | Kullanıcı testi | Esra | Kullanıcı testi formu (Sprint 4) | ⏳ |
| T12 | Hesap silme sonrası kullanıcıya ait kayıt kalmaz; log'da kişisel veri yok | FR-08, NFR-07 | Sistem | Black-box | Enes | [accountDeletion.test.ts](../src/features/auth/accountDeletion.test.ts), [accountDeletion.emulator.test.ts](../src/features/auth/accountDeletion.emulator.test.ts) | ✅ |

## Otomatik kalite kontrolleri (her PR)

| Kontrol | Gereksinim / kapı | Araç | Eşik | Durum |
|---|---|---|---|---|
| Lint ve karmaşıklık | NFR-05 · G2 | ESLint (`complexity: 10`) | Hata 0, McCabe ≤ 10 | ✅ CI |
| Tip kontrolü | G2 | TypeScript | Hata 0 | ✅ CI |
| Birim/entegrasyon testleri ve kapsam | NFR-05 · G2 | Jest + lcov | Tümü geçer, yeni kodda kapsam ≥ %80 | ✅ CI |
| Statik analiz / Quality Gate | NFR-04, NFR-05 · G2 | SonarCloud | Yeni bug 0, yeni kodda kapsam ≥ %80 | 🟡 #21 |
| Sır taraması | R3 · G3 | Gitleaks | Bulgu 0 | 🟡 bu PR |
| Bağımlılık güvenliği | R6 · G3 | Dependabot, `npm audit` | Kritik/yüksek bulgu 0 | ✅ Dependabot |
| Uyumluluk smoke testi | NFR-06 | Android 10+ ve iOS 15+ cihaz | Uygulama açılır, ana akışlar çalışır | ⏳ Sprint 4 |

## Eksikler ve takip

- T05, T09 ve T12 otomatik birim, entegrasyon ve emülatör testleriyle doğrulanıp ✅ olarak güncellendi; T04 için çalışma sürüyor.
- T08 #26 ile main'e girdi; CI'daki `npm run test:rules` adımında her PR'da koşuyor.
- `main` dal koruması (PR zorunlu, ≥ 1 onay, CI yeşil) repo ayarı olarak bekliyor (#17).
