# Görevler modülü

- **Sorumlu:** Esra Alkış
- **Use case:** UC-03
- **Gereksinimler:** FR-02 (kabul kriterleri için ilgili GitHub issue'larına ve `docs/phase2` sunumuna bakın)

## Dosyalar

- `taskModel.ts`: görev modeli ve saf fonksiyonlar (ekle, düzenle, durum değiştir, sil, başlık 1-100 karakter, tarih GG.AA.YYYY, kategori ≤ 30 karakter). Testi: `taskModel.test.ts` (T06).
- `taskStorage.ts`: görevleri cihazda (AsyncStorage) saklar. Firebase bağlanınca burası değişecek.
- `useTasks.ts`: ekranın kullandığı durum kancası (yükle, değiştir, kaydet, geri al).
- `focusTotals.ts`: zamanlayıcının oturum kayıtlarından görev başına toplam odak süresi ve "1 sa 30 dk" biçimi. Testi: `focusTotals.test.ts`.
- `TasksScreen.tsx`, `TaskForm.tsx`, `TaskRow.tsx`, `ChoiceChips.tsx`: yalnızca arayüz. Testi: `TasksScreen.test.tsx`.

## Odak bağlantısı

- Tamamlanmamış her görevde **▶ Odağa başla** kısayolu var. Basınca Odak sekmesine geçilir ve zamanlayıcı o görev seçili açılır (`src/shared/navigation.ts` → `timer/useFocusRequest.ts`). Kısayol odağı kendiliğinden başlatmaz; kullanıcı süreyi görüp **Başlat**'a basar.
- Odak oturumu kaydedilmiş görevlerde **⏱ Toplam odak** gösterilir. Veri `FocusTimerProvider`'daki oturum listesinden okunur (giriş yapılmışsa Firestore'daki oturumlar).

## Görev modeli

| Alan | Tür | Not |
|---|---|---|
| `id` | yazı | ortak (zamanlayıcı kullanır) |
| `title` | yazı | ortak, 1-100 karakter |
| `done` | evet/hayır | ortak; her zaman `status === 'done'` ile aynı |
| `status` | `todo` / `doing` / `done` | Yapılacak / Yapılıyor / Yapıldı |
| `priority` | `low` / `medium` / `high` | Düşük / Orta / Yüksek |
| `category` | yazı | isteğe bağlı, en fazla 30 karakter |
| `dueDate` | `YYYY-AA-GG` ya da `null` | ekranda GG.AA.YYYY yazılır |

Eski kayıtlar (yalnızca `id`, `title`, `done`) okunurken eksik alanlar varsayılanla doldurulur.

## Kurallar

- Ekran bileşenleri (`*.tsx`) yalnızca arayüzü çizer.
- İş mantığı (hesaplama, doğrulama, durum geçişi) arayüzden ayrı, saf fonksiyonlar olarak bu klasörde `*.ts` dosyalarına yazılır; böylece birim testi ve McCabe ölçümü kolay olur.
- Her mantık dosyasının yanında `*.test.ts` bulunur.
