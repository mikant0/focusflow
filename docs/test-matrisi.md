# Test matrisi (T01–T12)

Faz 2 test planının izlenebilirlik tablosu: her test bir FR/NFR'ye, bir sorumluya ve repodaki bir
test dosyasına bağlıdır. G1 (gereksinim onayı) ve G4 (demo onayı) kapılarının kanıtı bu tablodur.

- **Sahibi:** Emir Biçen (Kalite / Test)
- **Güncelleme kuralı:** Bir testi ekleyen ya da durumunu değiştiren PR, bu tablodaki satırı da günceller.
- **Son güncelleme:** 16 Aralık 2026

Durum: ✅ main'de ve CI'da yeşil · 🟡 PR'da (inceleme bekliyor) · ⏳ henüz yazılmadı

## Otomatik testler

| Test | Ne doğrulanır | Gereksinim | Seviye | Teknik | Sorumlu | Test dosyası | Durum |
|---|---|---|---|---|---|---|---|
| T01 | Süre sınır değerleri: 0 · 1 · 120 · 121 dk | FR-03 | Birim | Sınır değer | İlker | `src/features/timer/timerLogic.test.ts` | ✅ #22 |
| T02 | Zamanlayıcı durum geçişleri; arka plandan dönüşte kalan süre | FR-03 | Birim | Durum geçişi | İlker | `src/features/timer/timerLogic.test.ts` | ✅ #22 |
| T03 | Gün sınırı ve seri: aynı gün çift işaret, atlanan gün, 23:59 / 00:00 | FR-05 | Birim | Sınır değer | Emir | `src/features/habits/habitLogic.test.ts` | ✅ #25 |
| T04 | Haftalık toplam = oturum kayıtlarının toplamı | FR-07 | Birim | White-box | Hüseyin | `src/features/stats/statsLogic.test.ts` | ✅ #41 |
| T05 | Giriş / çıkış; çıkış sonrası özel veriye erişim | FR-01 | Entegrasyon | Black-box | Enes | `src/features/auth/auth.emulator.test.ts` (`npm run test:rules`, Auth + Firestore Emulator), `authLogic.test.ts`, `authService.test.ts`, `AuthScreen.test.tsx`, `SyncProvider.test.tsx` | ✅ #30 |
| T06 | Görev CRUD; başlık 0 · 1 · 100 · 101 karakter | FR-02 | Entegrasyon | Denklik sınıfı | Esra | `src/features/tasks/taskModel.test.ts`, `TasksScreen.test.tsx` | ✅ #24 |
| T07 | Çift oturum: aynı oturum iki kez kaydedilmez | FR-04 | Entegrasyon | Black-box | İlker | `src/features/timer/sessions.test.ts` | ✅ #22 |
| T08 | Yetkisiz erişim: A kullanıcısı B'nin kaydını okuyamaz/yazamaz | NFR-04 | Entegrasyon | Olumsuz test | Enes | `src/shared/firestore.rules.test.ts` (`npm run test:rules`, Firestore Emulator) | ✅ #26 |
| T09 | Çevrimdışı eşitleme: 20 kesinti senaryosu | FR-06, NFR-03 | Entegrasyon | Hata | Enes | `src/features/auth/syncService.test.ts`, `src/features/auth/sync.emulator.test.ts` (`npm run test:rules`, Auth + Firestore Emulator), `syncLogic.test.ts`, `SyncProvider.test.tsx` | ✅ #31 |

## Ölçüm, kullanıcı ve kabul testleri

| Test | Ne doğrulanır | Gereksinim | Seviye | Teknik | Sorumlu | Kanıt | Durum |
|---|---|---|---|---|---|---|---|
| T10 | 20 soğuk açılışın ≥ 19'u ≤ 3 sn; 25 dk oturumda sapma ≤ 2 sn | NFR-01 | Sistem | Ölçüm | Emir (ölçüm: İlker) | [t10-performans-olcumu.md](t10-performans-olcumu.md): **B ✅** B1 0 sn · B2 −1 sn · B3 0 sn (iPhone, Expo Go) · **A ✅** 19/20 ≤ 3 sn, en yavaş 3,1 sn, ort. 2,8 sn (Android 16, Expo Go, kronometre; Hüseyin) | ✅ geçti |
| T11 | 5 kişiden ≥ 4'ü yardımsız görev ekleyip odak başlatır, her biri ≤ 60 sn | NFR-02 | Kabul | Kullanıcı testi | Esra | [Kullanıcı testi formu](t11-kullanici-testi.md) (2026-12-09, iPhone 15, 5 katılımcı) | ✅ 4/5 |
| T12 | Hesap silme sonrası kullanıcıya ait kayıt kalmaz; log'da kişisel veri yok | FR-08, NFR-07 | Sistem | Black-box | Enes | `src/features/auth/accountDeletion.emulator.test.ts` (`npm run test:rules`, Auth + Firestore Emulator), `accountDeletion.test.ts`, `authService.test.ts`, `AuthScreen.test.tsx` | ✅ #32 |

## Otomatik kalite kontrolleri (her PR)

| Kontrol | Gereksinim / kapı | Araç | Eşik | Durum |
|---|---|---|---|---|
| Lint ve karmaşıklık | NFR-05 · G2 | ESLint (`complexity: 10`) | Hata 0, McCabe ≤ 10 | ✅ CI |
| Tip kontrolü | G2 | TypeScript | Hata 0 | ✅ CI |
| Birim/entegrasyon testleri ve kapsam | NFR-05 · G2 | Jest + lcov | Tümü geçer, yeni kodda kapsam ≥ %80 | ✅ CI |
| Statik analiz / Quality Gate | NFR-04, NFR-05 · G2 | SonarCloud | Yeni bug 0, yeni kodda kapsam ≥ %80 | ✅ #21 |
| Sır taraması | R3 · G3 | Gitleaks | Bulgu 0 | ✅ #27 |
| İnceleme onayı | G2 | `review-guard.yml` | Her PR'da ≥ 1 ekip arkadaşı onayı | ✅ #47 (onaysız merge #53 → #54 olarak yakalandı) |
| Bağımlılık güvenliği | R6 · G3 | Dependabot, `npm audit` | Kritik/yüksek bulgu 0 | ✅ 0 kritik, 0 yüksek (`firebase` 13.5.0; [kalite-raporu.md §5](kalite-raporu.md#5-bağımlılık-güvenliği-g3-r6)) |
| Uyumluluk smoke testi | NFR-06 | Android 10+ ve iOS 15+ cihaz | 14 maddelik kontrol listesi geçer ([nfr06-uyumluluk-smoke-testi.md](nfr06-uyumluluk-smoke-testi.md)); iPhone 12 · iOS 26.4.2 · Expo Go: **14/14 G**; Xiaomi Redmi Note 14 Pro (Android): **14/14 G**; engelleyici hata 0 | ✅ geçti (iki platform) |

## Eksikler ve takip

- T10: B1, B2, B3 ölçüldü ve geçti (sapma 0 / −1 / 0 sn, hedef ±2 sn). B3'te devam anı sayaçtan hesaplandığı için duraklatma sonrası doğruluk bağımsız kanıtlanmadı (formda sınırlama). A (soğuk açılış) 15 Aralık'ta Xiaomi Redmi Note 14 Pro'da ölçüldü: 19/20 ≤ 3 sn, en yavaş 3,1 sn, ortalama 2,8 sn (Android 16, Expo Go, kronometre ±0,2 sn; eşiğe yakın, tek tek süreler kaydedilmedi).
- NFR-06: 14 maddelik smoke testi 16 Aralık'ta iPhone 12'de (iOS 26.4.2, Expo Go, `main` @ `6ba58c9`) uygulandı, 14/14 geçti. Android testi 15 Aralık'ta Xiaomi Redmi Note 14 Pro'da (Hüseyin) yapıldı, 14/14 geçti; Android 16, Expo Go. Release derlemesi ve iOS 15 alt sınırı denenmedi.
- T11 kullanıcı testi yapıldı (4/5 başarılı, ölçüt ≥ 4/5). Bulgu (Görevler sekmesi alt menüde adsız simge olduğu için zor bulunuyor) #62 ile düzeltildi: alt menüde artık tüm sekme adları görünüyor.
- T05 (#30), T08 (#26), T09 (#31) ve T12 (#32) CI'daki `npm run test:rules` adımında Auth + Firestore Emulator üzerinde koşuyor.
- `main` dal koruması (PR zorunlu, ≥ 1 onay, CI yeşil) repo ayarı olarak bekliyor (#17).
- Ölçülmüş kalite kanıtları (kapsam, McCabe, SonarCloud, inceleme uyumu, `npm audit`): [kalite-raporu.md](kalite-raporu.md).
