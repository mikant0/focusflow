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

## Dosyalar (FR-06)

- `syncLogic.ts` / `syncLogic.test.ts`: Çevrimdışı outbox kuyruğu, benzersiz işlem kimliği (`opId`) ile tekilleştirme, iyimser yerel görünüm (`applyPendingWrites`) ve eşitleme durumu özetleri.
- `syncService.ts` / `syncService.test.ts`: Kalıcı outbox deposu, Firestore idempotent taşıma katmanı ve 20 kesinti/yeniden deneme senaryosu (**T09**).
- `useSyncStatus.ts` / `SyncStatusBanner.tsx` / `SyncStatusBanner.test.tsx`: Eşitleme durumu göstergesi ve yeniden deneme arayüzü.
- `sync.emulator.test.ts` (**T09**): Firebase Auth + Firestore Emulator üzerinde 20 hata enjeksiyonlu kesinti sonrası kayıp/çift kayıt olmadığını doğrulayan entegrasyon testi (`npm run test:rules`).

## Dosyalar (FR-08)

- `accountDeletion.ts` / `accountDeletion.test.ts`: Firestore alt koleksiyonlarını (`habits/checks`, `habits`, `tasks`, `sessions`, `users/{uid}`) aşağıdan yukarıya toplu silen akış (`ADR-0006`).
- `accountDeletion.emulator.test.ts` (**T12**): Auth + Firestore Emulator üzerinde hesap ve alt koleksiyonların tamamen silindiğini, başka kullanıcının verisinin korunduğunu ve loglarda kişisel veri sızmadığını doğrulayan sistem/entegrasyon testi (`npm run test:rules`).

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.
- Parola ve oturum jetonları loglanmaz (`NFR-07`).
