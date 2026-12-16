# Kalite Raporu (G2–G4 kanıtları)

Bu doküman kalite kapılarının (G2 PR onayı, G3 güvenlik, G4 demo) **ölçülmüş** kanıtlarını tek yerde
toplar. Dönem raporunun "Kalite güvencesi" bölümüne doğrudan aktarılabilir.

- **Sahibi:** Emir Biçen (Kalite / Test)
- **Ölçüm tarihi:** 9 Aralık 2026 · **Ölçülen sürüm:** `main` @ `72e0109` (#46 sonrası)
- **Güncelleme:** Sprint sonunda ve demodan önce yeniden ölçülür; tablolar yeni değerlerle güncellenir.

## 1. Özet

| Kapı | Kriter | Ölçülen | Durum |
|---|---|---|---|
| G2 | Lint hatası 0 | `expo lint --max-warnings 0`: 0 hata, 0 uyarı | ✅ |
| G2 | Tüm otomatik testler geçer | 30 test dosyası, **231 / 231** test | ✅ |
| G2 | Yeni kodda kapsam ≥ %80 | SonarCloud, incelenen 13 PR: en düşük **%87,0**, ortalama %95,0 | ✅ |
| G2 | McCabe ≤ 10 | 329 fonksiyon, en yüksek **10**, ortalama 3,27 | ✅ |
| G2 | SonarCloud Quality Gate yeşil (yeni bug 0) | 13 / 13 PR "Quality Gate passed", yeni sorun 0 | ✅ |
| G2 | **En az 1 ekip arkadaşı incelemesi** | `main`'e giren 21 PR'ın **5'inde** onay var | ❌ (bkz. §4) |
| G3 | Erişim testleri (T08) geçer | `npm run test:rules` CI'da her PR'da yeşil | ✅ |
| G3 | Sır taraması temiz | Gitleaks: tüm git geçmişi, bulgu 0 | ✅ |
| G3 | Açık kritik/yüksek güvenlik bulgusu 0 | `npm audit --omit=dev`: 0 kritik, 0 yüksek, 3 orta (13 Aralık, `firebase` 13.5.0) | ✅ (bkz. §5) |
| G4 | MVP kabul testleri geçer | T01–T09, T12 ✅ · T11 4/5 ✅ · T10-B ✅ (B1 0 sn, B2 −1 sn, B3 0 sn) · NFR-06 iOS 14/14 ✅ · Android 14/14 ✅ · T10-A ✅ (19/20 ≤ 3 sn, en yavaş 3,1 sn, ort. 2,8 sn) | ✅ Geçti (sınırlamalarla) |

## 2. Testler ve kapsam (G2, NFR-05)

Komut: `npx jest --ci --coverage` (CI ile aynı ayar; emulator testleri ayrıca `npm run test:rules` ile koşar).

| Ölçü | Değer |
|---|---|
| Test dosyası / test | 30 / 231, hepsi geçti |
| Satır kapsamı | **%96,46** (1717 / 1780) |
| Dal (branch) kapsamı | %92,41 (1035 / 1120) |
| Fonksiyon kapsamı | %95,12 (585 / 615) |
| Komut (statement) kapsamı | %95,97 (1834 / 1911) |
| Kaynak kod (test hariç) | ~8.700 satır TypeScript |

Gereksinim–test eşlemesi için: [test-matrisi.md](test-matrisi.md).

## 3. Karmaşıklık (McCabe, NFR-05)

ESLint `complexity` kuralı CI'da `error, 10` olarak zorunlu. Dağılımı görmek için eşik 1'e indirilerek ölçüldü.

| McCabe | Fonksiyon sayısı | Oran |
|---|---|---|
| 1–4 | 266 | %80,9 |
| 5–7 | 48 | %14,6 |
| 8–10 | 15 | %4,6 |
| > 10 | 0 | %0 |

Sınıra en yakın fonksiyonlar (yeniden düzenleme adayları; değişiklik gerekirse önce bunlar bölünmeli):

| McCabe | Fonksiyon | Dosya |
|---|---|---|
| 10 | `isFocusSession` | `src/features/timer/sessionStorage.ts` |
| 9 | `initFirebaseAuth` | `src/shared/firebase.ts` |
| 9 | `useFocusTimer` | `src/features/timer/useFocusTimer.ts` |
| 9 | `TaskDropdown` | `src/features/timer/TimerScreen.tsx` |
| 9 | `resolveTaskState` | `src/features/tasks/useTasks.ts` |
| 9 | `TimerSettingsCard` | `src/features/auth/TimerSettingsCard.tsx` |

## 4. Süreç uyumu: PR incelemesi (G2)

`main`'e #21–#46 arasında giren 21 PR (Dependabot hariç) tek tek kontrol edildi.

| Durum | PR'lar | Sayı |
|---|---|---|
| En az 1 onayla merge edildi | #21, #22, #24, #25, #27 | 5 |
| Hiç inceleme olmadan merge edildi | #23, #26, #29, #30, #31, #32, #37, #38, #39, #40, #41, #42, #43, #44, #45, #46 | 16 |
| …bunlardan, PR'ı açan kişinin kendisi merge etti | #26, #29, #40, #41, #43, #46 | 6 |

**Değerlendirme:** Otomatik kapılar (CI, SonarCloud, Gitleaks) her PR'da çalıştı ve yeşil geçti; ancak
G2'nin insan incelemesi şartı PR'ların %76'sında karşılanmadı. Sebep, `main` dal korumasının
olmaması (#17): GitHub merge düğmesini onay olmadan da etkin bırakıyor.

**Düzeltici faaliyet:** Önleyici kontrol olan GitHub dal koruması kişisel + private repoda ücretsiz
planla kullanılamıyor (GitHub Pro / Student Pack şu an planlanmıyor). Repo public yapılır ya da Pro
alınırsa gerçek dal koruması açılmalı; o zamana kadar
**telafi edici kontrol** uygulanıyor:

1. **`İnceleme kontrolü (G2)` iş akışı** (`.github/workflows/review-guard.yml`):
   - *Onay var mı?* — her PR'da ve her inceleme gönderildiğinde çalışır; PR sahibi dışında en az bir
     `APPROVED` inceleme yoksa kırmızı olur. Merge düğmesini kilitlemez ama ihlali görünür yapar.
   - *Merge denetimi* — `main`'e her push'ta çalışır; commit onaysız bir PR'dan ya da doğrudan
     push'tan geldiyse otomatik **"G2 ihlali"** issue'su açar. Böylece ihlaller kayıt altına alınır ve
     geriye dönük inceleme takip edilir.
2. **Ekip kuralı:** Kimse kendi PR'ını merge etmez; merge eden kişi PR'ı önce onaylar (CONTRIBUTING ile aynı).
3. **Geriye dönük inceleme:** Bu kontrol devreye girmeden önce onaysız giren 16 PR'ın değişiklikleri
   Sprint 4'te kalite sorumlusu tarafından gözden geçirilecek; bulgular issue olarak açılacak.
4. **Ölçüm:** Bir sonraki ölçümde "onaylı merge oranı" bu tabloya yeniden yazılacak (hedef: %100).

**Kontrolün ilk sonuçları (9 Aralık, #47 merge edildikten sonra):**

| PR | Onay | Sonuç |
|---|---|---|
| #47 | ✅ mikant0 | Onaylı merge |
| #48 | ✅ mikant0 | Onaylı merge |
| #53 | ❌ yok | *Merge denetimi* tespit etti, otomatik **#54 "G2 ihlali: #53 onaysız merge edildi"** issue'su açıldı |

Kontrol devreye girdikten sonra 3 PR'ın 2'si onaylı merge edildi; tek ihlal otomatik olarak yakalanıp
kayda geçti. #54'ün kapanması için #53'ün geriye dönük incelenmesi gerekiyor.

## 5. Bağımlılık güvenliği (G3, R6)

**Güncelleme (13 Aralık 2026):** `firebase@13.5.0` kararlı yayınlandı ve `@grpc/grpc-js` 1.14.7 getiriyor. Yükseltme sonrası `npm audit --omit=dev`: **0 kritik, 0 yüksek, 3 orta** (`minimatch`, Expo derleme araçları). Aşağıdaki 4 yüksek bulguya ilişkin R6 risk kabulü bu tarihte sona ermiştir; kayıt tarihçe olarak bırakılmıştır.

Komut: `npm audit --omit=dev` (yalnızca uygulamanın çalışma zamanı bağımlılıkları).
#48 sonrasında kritik bulgu kalmamıştır: güncel `npm audit --omit=dev` çıktısı **0 kritik, 4 yüksek, 3 orta** bulgu göstermektedir (`cross-spawn` kritik bulgusu ile `node-forge`/`terser` bulguları giderilmiştir).

| Paket | Önem | Nereden geliyor? | Uygulamaya etkisi | Çözüm |
|---|---|---|---|---|
| `@grpc/grpc-js` ≤ 1.13.5 (+ `@firebase/firestore`, `@firebase/firestore-compat`, `firebase`) | Yüksek (4 bulgu) | `firebase@^13.4.0` (`@firebase/firestore@4.20.0`) | gRPC yolu yalnızca Node.js ortamında kullanılır; React Native/Expo'da Firestore `@firebase/webchannel-wrapper` (WebChannel) ile bağlanır | Uyumlu kararlı sürüm yok; R6 kapsamında **risk kabulü** |
| `minimatch` 7.0.0–11.0.7 (`@expo/fingerprint`, `expo`) | Orta (3 bulgu) | Expo derleme/parmak izi araçları | Telefondaki çalışma zamanı paketine girmez | Expo SDK 58 güncellemesi |

**Firebase sürüm uyumu incelemesi ve risk kabulü gerekçesi (R6 — Enes Gökalp, 9 Aralık 2026):**

1. **Kararlı uyumlu sürüm yokluğu:** Projede kurulu `firebase@^13.4.0` şu an `npm` üzerindeki en güncel kararlı (`latest`) sürümdür ve `@firebase/firestore@4.20.0` üzerinden `@grpc/grpc-js: ~1.9.0` bağımlılığını sabitlemektedir.
2. **Düşürme (`npm audit fix --force`) uyumsuzluğu:** `npm audit fix --force` `firebase@9.14.0` sürümüne kırıcı geri dönüş önermektedir. Bu sürüm React Native Auth kalıcılık API'leriyle (`initializeAuth` / `getReactNativePersistence`), mevcut modüler Firebase v13 çağrılarıyla ve `@firebase/rules-unit-testing@^6.0.0` (`peerDependencies: firebase ^13.0.0`) ile uyumsuzdur.
3. **Ön-izleme (`next`) sürüm durumu:** `@grpc/grpc-js ~1.14.7` düzeltmesi yalnızca henüz kararlı yayınlanmamış canary etikette (`firebase@13.5.0-20261208231529`) mevcuttur; Phase 4 sunumu öncesinde kararlı olmayan ön-izleme sürümüne geçmek regresyon riski taşıdığı için tercih edilmemiştir.
4. **Çalışma zamanı maruziyetinin olmaması (R6 Risk Kabulü):** iOS ve Android üzerindeki Expo / React Native çalışma zamanında `@firebase/firestore`, Node.js gRPC katmanını (`@grpc/grpc-js`) değil `@firebase/webchannel-wrapper` üzerinden HTTPS/WebChannel protokolünü kullanır. `@grpc/grpc-js` kod yolu yalnızca Node.js test/emülatör ortamında yüklenir; ek olarak bildirilen iki güvenlik duyurusu (`GHSA-m9gg-hp2v-232j` mTLS sertifika doğrulaması, `GHSA-f596-whhp-79r4` gRPC sunucu hata iletimi) gRPC sunucu yapılandırmalarını etkiler ve FocusFlow'un mobil istemci kullanımını etkilemez.
5. **İzleme planı:** Sunum sonrası `firebase@13.5.0` kararlı (`latest`) olarak yayınlandığında Expo SDK 58 uyumu doğrulanarak yükseltme yapılacaktır.

**Açık Dependabot PR'ları (9 Aralık değerlendirmesi):**

| PR | Değişiklik | Değerlendirme |
|---|---|---|
| #35 | `expo` 58.0.25 → 58.1.1 | Merge edilebilir. SDK 58 içinde kalıyor; React/React Native beklentisi değişmiyor. Tek fark `expo-notifications ~58.1.11` beklentisi: merge sonrası `npx expo install --fix` gerekli. |
| #28 | `react` 19.3.0 → 19.3.1 | Kapatılmalı. Expo SDK 58 `react 19.3.0` sabitliyor; React, SDK ile birlikte güncellenmeli. `dependabot.yml`'e `react`, `react-dom`, `react-native` için ignore önerildi. |

## 6. Otomatik kontroller (her PR)

| Kontrol | Araç | Nerede | Not |
|---|---|---|---|
| Lint + McCabe | ESLint (`complexity: 10`) | `.github/workflows/ci.yml` | `--max-warnings 0` |
| Tip kontrolü | TypeScript | `ci.yml` | |
| Birim / bileşen testleri + kapsam | Jest + lcov | `ci.yml` | Kapsam raporu artefakt olarak saklanır |
| Emulator testleri (T05, T08, T09, T12) | Firebase Emulator Suite | `ci.yml` → `npm run test:rules` | |
| Statik analiz / Quality Gate | SonarCloud | `ci.yml` | Dependabot PR'larında atlanır |
| Sır taraması | Gitleaks | `.github/workflows/secret-scan.yml` | PR, `main` push, haftalık |
| İnceleme onayı (G2) | GitHub API + `gh` | `.github/workflows/review-guard.yml` | Onaysız PR kırmızı; onaysız merge'de otomatik "G2 ihlali" issue'su |
| Bağımlılık güncellemeleri | Dependabot | `.github/dependabot.yml` | Büyük sürüm atlamaları Expo SDK uyumu için yok sayılır |

## 7. SonarCloud sonuçları (PR yorumlarından)

| PR | Konu | Quality Gate | Yeni sorun | Yeni kodda kapsam | Yeni kodda tekrar |
|---|---|---|---|---|---|
| #22 | FR-03/04 zamanlayıcı | ✅ | 0 | %97,0 | %0,0 |
| #24 | FR-02 görevler | ✅ | 0 | %98,7 | %0,0 |
| #25 | FR-05 alışkanlıklar | ✅ | 0 | %96,2 | %0,0 |
| #30 | FR-01 hesap | ✅ | 0 | %97,2 | %0,0 |
| #31 | FR-06 eşitleme | ✅ | 0 | %90,7 | %0,0 |
| #32 | FR-08 hesap silme | ✅ | 0 | %92,8 | %0,0 |
| #39 | Arayüz teması | ✅ | 0 | %95,0 | %2,7 |
| #41 | FR-07 haftalık özet | ✅ | 0 | %100,0 | %0,0 |
| #42 | FR-06 ekran bağlantısı | ✅ | 0 | %87,0 | %0,0 |
| #43 | FR-04 görev listesi | ✅ | 0 | %100,0 | %0,0 |
| #44 | FR-02 odak kısayolu | ✅ | 0 | %90,7 | %0,0 |
| #45 | FR-04 oturum saklama | ✅ | 0 | %96,5 | %0,0 |
| #46 | FR-05 cihazda saklama | ✅ | 0 | %93,6 | %0,0 |

## 8. Açık işler (G4 öncesi)

| İş | Sorumlu | Durum / kanıt |
|---|---|---|
| T10-A soğuk açılış (20 deneme) | Emir | ✅ 19/20 ≤ 3 sn, en yavaş 3,1 sn, ort. 2,8 sn (15 Aralık, Xiaomi Redmi Note 14 Pro, Android 16, Expo Go, kronometre; Hüseyin; tek tek süreler kaydedilmedi); B1/B2/B3 İlker tarafından ölçüldü ve geçti (B3 sınırlaması formda) · [t10-performans-olcumu.md](t10-performans-olcumu.md) |
| NFR-06 smoke testi | Emir | ✅ iOS 14/14 (16 Aralık, iPhone 12, iOS 26.4.2, Expo Go) ve Android 14/14 (15 Aralık, Xiaomi Redmi Note 14 Pro, Android 16, Expo Go, Hüseyin) · [nfr06-uyumluluk-smoke-testi.md](nfr06-uyumluluk-smoke-testi.md) |
| T11 kullanıcı testi bulgusu (alt menüde sekme adları) | Esra | ✅ #62 ile düzeltildi |
| G2 telafi edici kontrol (`review-guard.yml`) | Emir | ✅ #47; ilk onaysız merge (#53) #54 olarak yakalandı, #53 geriye dönük incelendi |
| `npm audit` kritik/yüksek bulgular + Dependabot `react` ignore | Emir, Hüseyin | ✅ #48 (kritik 0), #60 (yüksek 0) |
| İncelemesiz merge edilen 16 PR'ın geriye dönük incelemesi | Emir | ⏳ Yapılmadı; #47 sonrası telafi edici kontrol devrede |
