# ADR-0006: Hesap silmede alt koleksiyonların temizlenmesi

- **Durum:** Kabul edildi (Sprint 3, 4 Aralık 2026)
- **Karar verenler:** Enes Gökalp (Backend), Ekip incelemesi
- **İlgili gereksinimler:** FR-08, NFR-07 (KVKK), T12 (#15)

## Bağlam

Firebase Authentication üzerinden bir kullanıcı hesabı silindiğinde (`deleteUser`) veya Firestore'daki `users/{uid}` kök belgesi silindiğinde, Firestore alt koleksiyonları (`tasks`, `sessions`, `habits` ve `habits/{habitId}/checks`) **kendiliğinden silmez**. Silme sonrası geride sahipsiz kullanıcı verisi kalması `FR-08` ve `NFR-07` (KVKK) gereksinimlerini ihlal eder.

## Seçenekler

| Seçenek | Artı | Eksi |
|---|---|---|
| Firebase Cloud Function (`onDelete` tetikleyicisi) | İstemci kapansa bile sunucu tarafında çalışır | Ücretsiz Spark planında desteklenmez (Blaze planı gerekir); ayrı `functions/` derleme ve dağıtım hattı gerektirir |
| İstemci tarafında aşağıdan yukarıya toplu silme (`writeBatch`) + ardından `deleteUser` | Spark planı ile uyumludur; `firestore.rules` sahiplik kuralı (`isOwner(uid)`) ile uyumlu çalışır; Auth + Firestore Emulator ile uçtan uca (**T12**) doğrulanabilir | Ağ kesintisinde veya eski oturumda işlem yarım kalmaması için silme sırasının sıkı tutulması gerekir |

## Karar

MVP için **istemci tarafında aşağıdan yukarıya parçalı toplu silme + ardından `deleteUser`** yaklaşımı seçilmiştir:

1. **Önce yeniden kimlik doğrulama (gerekirse):** Parola sağlandıysa `reauthenticateWithCredential` **herhangi bir veri silinmeden önce** çalıştırılır; hatalı parola durumunda hiçbir veri silinmez.
2. **Aşağıdan yukarıya toplu silme (`deleteUserFirestoreData`):** Auth oturumu hâlâ geçerliyken (`isOwner(uid)` izni varken) sırayla:
   - `users/{uid}/habits/{habitId}/checks/*` yaprak belgeleri
   - `users/{uid}/habits/*`, `users/{uid}/tasks/*`, `users/{uid}/sessions/*` belgeleri
   - `users/{uid}` kök profil belgesi
   `FIRESTORE_BATCH_LIMIT = 450` (Firestore'un 500 yazma sınırının altında güvenli pay) parçalar halinde `writeBatch` ile silinir.
3. **Son olarak Auth hesabı ve yerel kuyruk silinir:** Firestore temizliği tamamlandıktan sonra `deleteUser` çağrılır ve kullanıcının yerel eşitleme kuyruğu temizlenir.
4. **Gizlilik (`NFR-07`):** Silme adımlarında e-posta, parola, `uid` veya belge içerikleri loglanmaz.

## Sonuçlar

- **T12** kara kutu testi ile hesap silme sonrasında `tasks`, `sessions`, `habits`, `habits/checks` ve `users/{uid}` altında **0 kayıt** kaldığı ve Auth girişinin reddedildiği gerçek Firebase Emulator üzerinde doğrulanır.
- İleride projede Blaze planına geçilirse, yarım kalmış istemci silmelerine karşı yedek güvenlik katmanı olarak aynı temizlik mantığını çalıştıran bir Cloud Function eklenebilir.
