# ADR-0001: Mobil çatı ve statik analiz aracı

- **Durum:** Kabul edildi (Faz 2, 12 Kasım 2026)
- **Karar verenler:** Tüm ekip

## Bağlam

Faz 1'de mobil çatı "React Native veya Flutter", analiz aracı "SonarCloud ve SonarQube" olarak açık bırakılmıştı.

## Seçenekler

| Seçenek | Artı | Eksi |
|---|---|---|
| React Native (Expo) | Jest ve ESLint planıyla doğrudan uyumlu; Expo Go ile kurulum kolay | Arka plan zamanlayıcısı için dikkat gerekir |
| Flutter | Tek kod tabanı, iyi performans | Jest/ESLint planıyla uyumsuz (Dart araçları gerekir) |

## Karar

- Mobil çatı: **React Native (Expo)**, dil TypeScript.
- Statik analiz: yalnızca **SonarCloud** (tek araç, tek rapor). SonarQube çıkarıldı.

## Sonuçlar

- Birim testleri Jest ile, lint ESLint ile yazılır; CI ikisini de her PR'da çalıştırır.
- İş mantığı arayüzden ayrık saf fonksiyonlarda tutulur (birim testi ve McCabe ölçümü için).
