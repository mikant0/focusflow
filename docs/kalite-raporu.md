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
| G3 | Açık kritik/yüksek güvenlik bulgusu 0 | `npm audit`: 1 kritik, 4 yüksek (uygulama paketinde) | ⚠️ (bkz. §5) |
| G4 | MVP kabul testleri geçer | T01–T09, T12 ✅ · T10, T11, NFR-06 bekliyor | 🟡 Sprint 4 |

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

## 5. Bağımlılık güvenliği (G3, R6)

Komut: `npm audit --omit=dev` (yalnızca uygulamanın çalışma zamanı bağımlılıkları).

| Paket | Önem | Nereden geliyor? | Uygulamaya etkisi | Çözüm |
|---|---|---|---|---|
| `cross-spawn` 7.0.x | Kritik | `expo-notifications` ve `@expo/cli` (geliştirme/derleme araçları) | Yalnızca Windows'ta komut çalıştırırken; telefondaki uygulama paketine girmez | `npm audit fix` (kırıcı değil) |
| `node-forge` ≤ 1.4.3 | Yüksek | `@expo/cli` (kod imzalama sertifikaları) | Derleme aracı; uygulama paketine girmez | `npm audit fix` (kırıcı değil) |
| `@grpc/grpc-js` ≤ 1.13.5 (+ `@firebase/firestore`, `firebase`) | Yüksek | `firebase` | grpc yolu yalnızca Node.js ortamında kullanılır; React Native'de Firestore WebChannel ile bağlanır | Firebase'in düzeltilmiş sürümü (kırıcı sürüm atlaması) |
| `minimatch`, `@expo/fingerprint`, `terser` | Orta / düşük | Expo derleme araçları | Uygulama paketine girmez | `npm audit fix` ya da Expo güncellemesi |

**Değerlendirme:** Gerçek çalışma zamanı riski düşük, ancak G3'ün "kritik/yüksek bulgu 0" kriteri
biçimsel olarak karşılanmıyor. `npm audit fix` (yalnızca kilit dosyası, kırıcı olmayan) denendi:
kritik bulgu 0'a, toplam bulgu 10'dan 7'ye iniyor; kalan 4 yüksek bulgunun tamamı `firebase → @grpc/grpc-js` zinciri.
Önerilen adımlar: (1) kilit dosyasını `npm audit fix` ile güncelleyen ayrı bir PR, (2) Firebase
için Dependabot'un sürüm önerisi geldiğinde Expo SDK uyumu kontrol edilerek güncelleme, (3) kalan
bulgu için bu tablodaki gerekçeyle risk kabulü (R6).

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

| İş | Sorumlu | Kanıt dokümanı |
|---|---|---|
| T10 performans ölçümü (iPhone) | Emir | [t10-performans-olcumu.md](t10-performans-olcumu.md) |
| T11 kullanıcı testi | Esra | [t11-kullanici-testi.md](t11-kullanici-testi.md) |
| NFR-06 smoke testi: bu tur yalnızca iOS; Android kapsam dışı, sonuç en fazla "kısmen geçti" | Emir | [nfr06-uyumluluk-smoke-testi.md](nfr06-uyumluluk-smoke-testi.md) |
| G2 telafi edici kontrol (`review-guard.yml`) | Emir | bu PR |
| `npm audit fix` kilit dosyası güncellemesi + Dependabot `react` ignore (#35 merge edildikten sonra) | Emir | ayrı PR |
| İncelemesiz merge edilen 16 PR'ın geriye dönük incelemesi | Emir | issue |
