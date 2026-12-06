# Hesap modülü

- **Sorumlu:** Enes Gökalp
- **Use case:** UC-01
- **Gereksinimler:** FR-01, FR-06, FR-08 (kabul kriterleri için ilgili GitHub issue'larına ve `docs/phase2` sunumuna bakın)

## Dosyalar (FR-01)

- `authLogic.ts` / `authLogic.test.ts`: E-posta biçimi ve en az 8 karakter parola doğrulaması, Firebase Auth hata kodlarının Türkçe mesajlara dönüştürülmesi, gizli alanlardan arındırılmış kullanıcı eşleme (`NFR-07`).
- `authService.ts` / `authService.test.ts`: Firebase Auth işlemleri (giriş, kayıt + doğrulama e-postası `R2`, şifre sıfırlama e-postası, çıkış).
- `useAuth.ts`: Oturum durumunu ve FR-01 akışlarını yöneten React kancası.
- `AuthScreen.tsx` / `AuthScreen.test.tsx`: Kayıt, giriş, şifre sıfırlama ve oturum açıkken doğrulama/çıkış arayüzü.
- `auth.emulator.test.ts` (**T05**): Firebase Auth + Firestore Emulator üzerinde kayıt/giriş/çıkış ve çıkış sonrası özel veriye erişimin reddedildiğini doğrulayan entegrasyon testi (`npm run test:rules`).

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.
- Parola ve oturum jetonları loglanmaz (`NFR-07`).
