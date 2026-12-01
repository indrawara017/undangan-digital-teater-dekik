# Baseline & Audit Kode — Optimasi Teater Dekik (`invit-app`)

Tanggal Audit: 1 Desember 2026  
Cabang Git saat Audit: `main` (memuat perubahan lokal belum di-commit dari penyederhanaan & modularisasi sebelumnya)  
Referensi Spesifikasi: [`Spesifikasi Optimasi Teater Dekik (invit-app).md`](../../Spesifikasi%20Optimasi%20Teater%20Dekik%20(invit-app).md)

---

## 1. Status Build, Lint, Type Check, dan Tes (Baseline)

| Pemeriksaan | Perintah | Hasil Baseline |
| :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | Lolos (`0` error) |
| Unit Test | `npm test` (`vitest run`) | Lolos (`38/38` file test, `155/155` test) |
| ESLint | `npm run lint` | `0` error, `48` warning (semua `@next/next/no-img-element`) |
| Production Build | `npm run build` (`next build`, Turbopack) | Lolos (`29/29` halaman statis terbuat) |
| Lighthouse CLI | `which lighthouse` | **Belum tersedia di lingkungan lokal** — pengukuran skor Lighthouse mobile (4G) untuk `/`, `/events`, `/events/[slug]/checkout`, `/orders/[orderNumber]`, `/merchandise`, dan `/undangan/[slug]` perlu dijalankan dengan Chrome/Lighthouse terhadap server produksi (`npm run start`) |

---

## 2. Ukuran Bundle JavaScript (Output `.next/static/chunks`)

- **Total seluruh chunk JS build**: `59` file, `5.151,3 KB` raw / `1.531,7 KB` gzip
- **Root main JS pada rute Beranda (`/`)** (`.next/server/app/(public)/page/build-manifest.json`): `6` file, `446,1 KB` raw / **`129,5 KB` gzip** (sudah berada di bawah batas awal 150 KB gzip untuk chunk root utama, namun chunk komponen berat seperti `html5-qrcode`, `framer-motion`, `recharts`, `@dnd-kit`, dan cropper perlu diaudit per rute)
- **Chunk terbesar (top 6)**:
  - 6 chunk berukuran ~`448,9 KB` raw / `130,6–130,8 KB` gzip
  - 1 chunk `367,6 KB` raw / `107,4 KB` gzip
  - 1 chunk `227,1 KB` raw / `70,9 KB` gzip
  - 1 chunk `231,7 KB` raw / `60,5 KB` gzip
- **Dynamic import yang belum diterapkan (WP5)**:
  - `QRScannerModal` (diimpor statis di `app/admin/layout.tsx` & `app/admin/rsvp/_components/RSVPView.tsx`, membawa `html5-qrcode`)
  - `EventsStudioPanel` (diimpor statis di `app/admin/events/_components/events-view.tsx`)
  - `ImageCropperDialog` (diimpor statis di `anggota-view.tsx`, `events-view.tsx`, `design-main-assets.tsx`, `design-gallery.tsx`, `merchandise-modal.tsx`, `sponsor-form-modal.tsx`)
  - `FloatingAudioPlayer` (diimpor statis di `app/undangan/[slug]/_components/guest-client.tsx`, memakai `new Audio(audioUrl)` tanpa `audio.preload = 'none'`)

---

## 3. Inventarisasi Kode & Selisih Terhadap Asumsi Spesifikasi

### 3.1 Token Desain & Komponen Dasar (WP1)
- **Sudah ada di codebase**:
  - `app/globals.css` sudah mendefinisikan token CSS terpusat (`--app-page`, `--app-surface`, `--app-primary`, `--app-success`, `--app-warning`, `--app-danger`, `--app-info`, radius, shadow, dan token editorial `stage-noir`/`paper`/`cobalt`/`stage-burgundy`/`stage-sand`/`stage-forest`).
  - `components/ui/skeleton.tsx` dan `app/admin/_components/admin-empty-state.tsx` sudah tersedia.
- **Belum ada / perlu diseragamkan**:
  - Komponen `StatusBadge` bersama (dengan warna + ikon tetap untuk `pending`, `paid`, `rejected`, `expired` serta status check-in). Saat ini warna dan label status tersebar di `order-status-client.tsx`, `orders-list.tsx`, `orders-modal.tsx`, `admin-overview.tsx`, dan `QRScannerModal.tsx`.
  - Komponen `EmptyState` (umum untuk publik & admin) dan `PageContainer`.

### 3.2 Lapisan API, Rate Limit, & Validasi (WP2)
- **Dependensi**: `zod` (`^4.6.7`) **sudah terpasang** di `package.json` — tidak perlu menambah dependensi baru.
- **Kondisi 5 endpoint API saat ini**:
  1. `POST /api/orders` (`app/api/orders/route.ts`): rate limit `20 req/menit` per IP, validasi manual regex/panjang, `decrease_quota_atomic` + `restore_tier_quota`, format error `{ success: false, error }`.
  2. `POST /api/orders/[orderNumber]/proof` (`app/api/orders/[orderNumber]/proof/route.ts`): rate limit `12 req/menit` per IP, batas file `5 MB`, validasi magic bytes `JPG/PNG/WebP`, format error `{ success: false, error }`.
  3. `POST /api/rsvp` (`app/api/rsvp/route.ts`): rate limit `30 req/menit` per IP, validasi manual UUID + `attending | declined`, format error `{ success: false, error }`.
  4. `POST /api/tickets/checkin` (`app/api/tickets/checkin/route.ts`): auth Bearer + `verifyAdminAccess`, rate limit `120 req/menit` per petugas, HMAC-SHA256 `verifyTicketPayload`, update atomik `tickets`/`invitations`, `scan_logs`, format error campuran `{ success: false, error }` dan `{ success: false, status, message }`.
  5. `POST /api/revalidate` (`app/api/revalidate/route.ts`): auth Bearer + `verifyAdminAccess`, belum memakai tag cache.
- **Selisih penting**: Klien dan unit test yang ada (`app/api/orders/route.test.ts`, `app/api/rsvp/route.test.ts`, checkout/order/RSVP/scanner) membaca properti `error`, `message`, `success`, dan `status`. Penyeragaman `{ code, message }` pada WP2 harus menyertakan kompatibilitas mundur atau memperbarui seluruh pemanggil beserta tesnya secara atomik.
- **Belum ada**: `lib/config/limits.ts` dan `lib/api/` (`withRateLimit`, `withAdminAuth`, `withValidation`).

### 3.3 Data, Caching, Query, & Indeks Database (WP3)
- **Pemanggilan `revalidatePublicContent()`**: Dipanggil dari **11 file admin** (`events-view.tsx`, `design-main-assets.tsx`, `design-audio-assets.tsx`, `design-cast-assigner.tsx`, `design-logos.tsx`, `design-sponsors.tsx`, `design-gallery.tsx`, `anggota-view.tsx`, `merchandise-view.tsx`, `tickets-view.tsx`, `sponsors-view.tsx`, `sponsor-form-modal.tsx`, `SystemSettings.tsx`). Saat ini `POST /api/revalidate` selalu mengosongkan seluruh cache dan memanggil `revalidatePath` untuk 13 rute sekaligus tanpa domain tag.
- **Query `select('*')` yang masih ada (11 lokasi)**:
  - `app/admin/events/_components/events-view.tsx:105`
  - `app/admin/tickets/_components/tickets-view.tsx:59`
  - `app/admin/guests/_components/guests-view.tsx:75`
  - `app/admin/distribution/_components/distribution-view.tsx:27, 28`
  - `app/admin/rsvp/_components/rsvp-view.tsx:16`
  - `app/undangan/[slug]/page.tsx:24, 54, 104`
  - `lib/events-server.ts:25`
  - `lib/public-data.ts:151`
- **Paginasi tabel admin**: Tabel pesanan (`orders-view.tsx`), tamu (`guests-view.tsx`), dan `scan_logs` belum menerapkan paginasi server 25 baris per halaman.
- **Selisih indeks database (`schema.sql` baris 560–584)**: Keempat indeks yang diminta pada WP3 **sudah tertulis di `schema.sql`**:
  - `orders.order_number` → `UNIQUE` + `idx_orders_number`
  - `orders.payment_status` → `idx_orders_status`
  - `tickets.order_id` → `idx_tickets_order`
  - `invitations.guest_id` → `idx_invitations_guest`
  *(Perlu verifikasi di database target Supabase saat WP3, dan bila sudah ada, migrasi SQL cukup berupa skrip idempoten `CREATE INDEX IF NOT EXISTS`.)*

### 3.4 Komponen Admin Duplikat (WP4)
- **Crop gambar**: `ImageCropperDialog` sudah terpusat di `app/admin/_components/image-cropper-dialog.tsx`, tetapi state pratinjau + input file + trigger crop masih diulang di 6 modul (`events-add.tsx`/`events-view.tsx`, `anggota-add.tsx`/`anggota-view.tsx`, `merchandise-modal.tsx`, `sponsor-form-modal.tsx`, `design-main-assets.tsx`, `design-gallery.tsx`). Belum ada komponen pembungkus `ImageCropField`.
- **Modal form**: 7 modal terpisah (`events-add.tsx`, `anggota-add.tsx`, `guest-add.tsx`, `merchandise-modal.tsx`, `orders-modal.tsx`, `tickets-modal.tsx`, `sponsor-form-modal.tsx`) menulis ulang kerangka `Dialog` + `DialogHeader` + `DialogBody` + `DialogFooter`. Belum ada `AdminFormModal`.
- **Tabel admin**: 9 file admin menulis ulang `<Table>` + fallback kartu mobile secara terpisah (`events-list.tsx`, `anggota-list.tsx`, `guest-list.tsx`, `merchandise-list.tsx`, `orders-list.tsx`, `RSVPView.tsx`, `sponsors-view.tsx`, `SystemSettings.tsx`, `admin-overview.tsx`). Belum ada `AdminDataTable` terpadu.

### 3.5 Gambar `<img>` vs `next/image` (WP5)
- `next.config.ts` sudah mengonfigurasi `images.remotePatterns` untuk `https://*.supabase.co/storage/v1/object/public/**`.
- Terdapat **48 warning `@next/next/no-img-element`** (46 lokasi `<img>` pada file non-test di 29 file sumber), termasuk halaman publik utama:
  - `app/(public)/_components/home-client.tsx` (3)
  - `app/(public)/events/_components/events-client.tsx` (1)
  - `app/(public)/events/[slug]/_components/event-detail-client.tsx` (4) & `editorial-cast-section.tsx` (2)
  - `app/(public)/merchandise/_components/merchandise-client.tsx` (2) & `merchandise-detail-client.tsx` (3)
  - `app/(public)/tentang/_components/tentang-client.tsx` (1)
  - `app/undangan/[slug]/_components/` (`guest-client.tsx` 2, `hero-section.tsx` 1, `synopsis-section.tsx` 1, `ticket-section.tsx` 1, `footer-section.tsx` 1)
  - `app/components/public/PublicNavbar.tsx` (1) & `CompactCastSection.tsx` (1)
- **Catatan penting**: Pada merchandise (`optionImages`) dan anggota (`photo_url`), admin dapat memasukkan tautan URL eksternal di luar `*.supabase.co`, sehingga migrasi ke `next/image` perlu strategi aman (`unoptimized` untuk domain non-Supabase atau deteksi host Supabase).

### 3.6 Responsif & Viewport (WP6–WP8)
- **Viewport height**: Seluruh rute publik dan undangan masih memakai `min-h-screen` (`100vh`) sebanyak ~20 kemunculan, belum `min-h-dvh`.
- **Elemen berlebar tetap / potensi overflow pada 320 px**:
  - Efek glow absolut tanpa pembungkus `overflow-hidden` pada beberapa layout (`w-[520px]`, `w-[500px]`, `w-[460px]`, `w-[400px]` di `not-found.tsx`, `AuthForm.tsx`, `(auth)/layout.tsx`, `missing-invitation-view.tsx` — perlu dipastikan semua induk memiliki `overflow-hidden`/`overflow-x-clip`).
  - Undangan digital (`app/undangan/[slug]/_components/guest-client.tsx`): belum membatasi lebar konten sekitar `480px` di tablet/desktop.
  - Checkout & Merchandise Detail: belum memiliki bar total / tombol WhatsApp lengket di bawah layar mobile.
  - QRScannerModal (`app/components/QRScannerModal.tsx`): saat ini berbentuk dialog kecil (`max-w-[260px]`) bukan tampilan scanner layar penuh dengan auto-dismiss hasil 2–3 detik.
  - Sidebar admin (`components/app-sidebar.tsx`): saat ini dikelompokkan menjadi 4 grup (`Pementasan`, `Penjualan & Katalog`, `Undangan Digital`, `Komunitas`) dengan `Pengaturan Sistem` di footer sekunder — perlu penyesuaian sesuai WP8 (`Pementasan`, `Penjualan`, `Undangan`, `Konten`, `Sistem`) bila disetujui.

---

## 4. Urutan Paket Kerja Berikutnya

1. **WP1**: Token desain tambahan & komponen dasar (`StatusBadge`, `EmptyState`, `PageContainer`, audit `Skeleton`)
2. **WP2**: `lib/config/limits.ts` & `lib/api/` (`withRateLimit`, `withAdminAuth`, `withValidation`), migrasi berurutan `/api/rsvp` → `/api/orders` → `/api/orders/[orderNumber]/proof` → `/api/tickets/checkin`
3. **WP3**: Domain cache tags + `mutateAndRevalidate`, eliminasi `select('*')`, paginasi 25 baris admin, migrasi SQL idempoten indeks
4. **WP4**: `ImageCropField`, `AdminDataTable`, `AdminFormModal` (migrasi bertahap: anggota → sponsor → merchandise → pementasan)
5. **WP5**: `next/image` + kompresi klien (1600 px / 1080 px) + dynamic import + audio `preload="none"`
6. **WP6**: Responsif portal publik (`min-h-dvh`, 320–1440 px, sticky checkout/WA, kartu undangan ~480 px)
7. **WP7**: Penyederhanaan alur pembeli & tamu (checkout bertahap + `sessionStorage` + salin data pemesan, upload bukti 1-klik, simpan nomor pesanan terakhir, polling 15–30 detik, RSVP 1-ketuk)
8. **WP8**: Admin & Gate (drawer sidebar tablet+mobile, grup menu, modal merchandise bertahap di mobile, antrean dashboard, panel verifikasi pesanan, full-screen continuous QR scanner)
