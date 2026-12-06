# ADR-0005: Çevrimdışı eşitleme ve tekilleştirme (benzersiz işlem kimliği)

- **Durum:** Kabul edildi (Sprint 3, 4 Aralık 2026)
- **Karar verenler:** Enes Gökalp (Backend), Ekip incelemesi
- **İlgili gereksinimler:** FR-06, NFR-03, P2 riski, T09 (#13)

## Bağlam

FocusFlow kullanıcıları internet bağlantısı yokken veya kararsız mobil ağlarda görev, odak oturumu ve alışkanlık kaydı oluşturabilmelidir. Bağlantı geri geldiğinde veya ağ kesintisi sonrası yeniden deneme yapıldığında:

1. Çevrimdışı yapılan kayıt arayüzde **hemen** görünmelidir.
2. Bağlantı gelince bulut veritabanına (Firestore) **kayıp = 0** ve **çift kayıt = 0** garantisiyle eşitlenmelidir (`NFR-03`, `P2`).
3. Kullanıcı **eşitleme durumunu** (eşitlendi, bekliyor, eşitleniyor, çevrimdışı, hata) açıkça görebilmelidir.

## Seçenekler

| Seçenek | Artı | Eksi |
|---|---|---|
| Sadece Firestore yerleşik önbelleği | Ek kod gerektirmez | Ağ/uygulama kapanışı sonrası bekleyen işlem sayısı ve açık hata/eşitleme durumu arayüze net aktarılmaz; `addDoc` yeniden denemelerde çift belge riski taşır |
| Belirleyici belge kimliği + yerel işlem kuyruğu (outbox) + benzersiz `opId` | İyimser (optimistic) yerel görünüm; yeniden denemelerde idempotent `setDoc`/`deleteDoc`; net `SyncSnapshot` durumu; 20+ kesinti senaryosu doğrudan test edilebilir | Küçük bir istemci eşitleme motoru (`syncLogic` + `syncService`) gerektirir |

## Karar

**Belirleyici belge kimliği + yerel işlem kuyruğu (outbox) + benzersiz işlem kimliği (`opId`)** yaklaşımı benimsenmiştir:

1. **Benzersiz işlem kimliği (`opId`):** Her yazma/silme mutasyonu `op-<timestamp>-<random>` biçiminde tekil bir `opId` üretir.
2. **Yerel outbox ve iyimser görünüm:** İşlemler önce kalıcı yerel depoya (`AsyncStorage` uyumlu soyutlama) yazılır; böylece çevrimdışı yapılan kayıt anında listede görünür ve uygulama kapansa bile kuyrukta korunur.
3. **Tekilleştirme (idempotency):**
   - Kuyruğa eklemede aynı `opId` ikinci kez eklenmez; aynı hedef belge yoluna (`users/{uid}/...`) gelen ardışık güncellemeler kuyrukta sırayla ve çift kayıt üretmeden işlenir.
   - Firestore tarafında otomatik ID üreten `addDoc` yerine belirleyici belge yolu üzerinde `setDoc(..., { merge: true })` (ve `lastOpId` alanı) ile `deleteDoc` kullanılır. Böylece aynı işlem ağ kesintisi nedeniyle 20 kez yeniden denense dahi Firestore'da tek bir belge oluşur.
4. **Görünür eşitleme durumu:** `deriveSyncSnapshot` ve `SyncStatusBanner`, kullanıcıya `synced`, `pending`, `syncing`, `offline` ve `error` durumlarını iletir; hata veya bağlantı dönüşünde yeniden deneme tetiklenir.

## Sonuçlar

- Eşitleme mantığı saf fonksiyonlar (`syncLogic.ts`) ve enjekte edilebilir taşıma/depolama arayüzleri (`syncService.ts`) ile ayrılmıştır; böylece McCabe karmaşıklığı ≤ 10 tutulur ve **T09** (20 kesinti / hata enjeksiyonu) hem birim hem Firebase Emulator testlerinde deterministik olarak doğrulanır.
- Kişisel veri ve kimlik belirteçleri hata mesajlarında veya loglarda yazdırılmaz (`NFR-07`).
