# Laporan Implementasi Optimasi — Teater Dekik (`invit-app`)

Tanggal Selesai: 1 Desember 2026  
Referensi Spesifikasi: [`Spesifikasi Optimasi Teater Dekik (invit-app).md`](../../Spesifikasi%20Optimasi%20Teater%20Dekik%20(invit-app).md)  
Baseline Audit: [`docs/optimization/baseline.md`](./baseline.md)

---

## Ringkasan Perbandingan Baseline vs Akhir (WP1–WP8)

| Indikator | Baseline | Akhir (WP1–WP8) | Catatan |
| :--- | :--- | :--- | :--- |
| TypeScript (`npx tsc --noEmit`) | `0` error | `0` error | Lolos penuh |
| Automated Tests (`npm test`) | `38/38` file (`155/155` tes) | `48/48` file (`184/184` tes) | `+10` file tes & `+29` kasus uji baru, seluruh regresi asli tetap utuh |
| ESLint (`npm run lint`) | `0` error, `48` warning | `0` error, `16` warning | Nol warning `<img>` pada seluruh halaman publik & undangan |
| Production Build (`npm run build`) | `29/29` halaman statis | `29/29` halaman statis | Lolos penuh tanpa dependensi npm baru |
| Root Main JS Beranda (`/`) | `446,1 KB` raw / `129,5 KB` gzip | `446,1 KB` raw / `129,5 KB` gzip | Di bawah target `150 KB` gzip |
| Query `select('*')` | `17` lokasi (`app/` & `lib/`) | `0` lokasi | Seluruh query daftar & detail memakai kolom eksplisit |
| `min-h-screen` pada `app/` | `23` kemunculan | `0` kemunculan | Seluruh layar penuh memakai `min-h-dvh` |

---

## Ringkasan Per Paket Kerja (Format Bagian 14)

### WP1 — Token Desain & Komponen UI Dasar (`opt/wp1-design-tokens`)
Perubahan utama mencakup penambahan token netral, skala tipografi enam langkah (`--text-caption` hingga `--text-display`), dan token jarak (`--spacing-section`, `--spacing-card`) pada `app/globals.css`, serta pembuatan komponen bersama `components/ui/status-badge.tsx`, `components/ui/empty-state.tsx`, `components/ui/page-container.tsx`, dan uji `components/ui/status-badge.test.tsx`. Selisih terhadap asumsi dokumen adalah `components/ui/skeleton.tsx` dan sebagian besar token warna semantik sudah tersedia sejak baseline, sehingga difokuskan pada penyeragaman `StatusBadge` di halaman pesanan, daftar/modal admin pesanan, dasbor, dan scanner. Hasil verifikasi lolos `tsc`, `npm test` (`39/39` file), `eslint` (`0` error), dan `next build` (`29/29` halaman) tanpa hal yang ditunda.

### WP2 — Pembungkus API & Konfigurasi (`opt/wp2-api-wrappers`)
Perubahan utama mencakup pemusatan batas pada `lib/config/limits.ts`, pembuatan pembungkus `withRateLimit`, `withAdminAuth`, `withValidation`, skema Zod bersama, dan format error seragam `{ code, message }` di folder `lib/api/`, lalu migrasi berurutan satu endpoint per commit untuk `app/api/rsvp/route.ts`, `app/api/orders/route.ts`, `app/api/orders/[orderNumber]/proof/route.ts`, `app/api/tickets/checkin/route.ts`, serta `app/api/revalidate/route.ts`. Selisih terhadap dokumen adalah dependensi `zod` (`^4.6.7`) sudah terpasang di `package.json`, dan pemanggil lama membaca properti `error`/`status`/`success`, sehingga `apiError` menyertakan keduanya demi kompatibilitas penuh. Seluruh perilaku terlindungi (`decrease_quota_atomic`, `restore_tier_quota`, HMAC `verifyTicketPayload`, update atomik check-in, rate limit 20/12/30/120 per menit, `scan_logs`, `verifyAdminAccess`) lolos penuh termasuk 12 uji regresi asli `proof` dan `checkin`. Tidak ada hal yang ditunda.

### WP3 — Data, Caching, Paginasi, & Indeks (`opt/wp3-data-caching`)
Perubahan utama meliputi definisi lima tag domain (`events`, `merch`, `members`, `sponsors`, `settings`) di `lib/cache-tags.ts`, dukungan tag + `revalidateTag(tag, { expire: 0 })` di `app/api/revalidate/route.ts` sesuai Next.js 16, helper `mutateAndRevalidate` di `lib/revalidate-client.ts`, eliminasi seluruh `select('*')` pada 9 berkas, paginasi sisi server 25 baris (`lib/pagination.ts`, `app/admin/_components/admin-pagination.tsx`) pada admin pesanan, tamu, dan `scan_logs` (`app/admin/rsvp/_components/scan-logs-panel.tsx`), serta berkas migrasi SQL reviewable `supabase/migrations/20261201_optimization_indexes.sql`. Selisih terhadap asumsi dokumen adalah keempat indeks (`idx_orders_number`, `idx_orders_status`, `idx_tickets_order`, `idx_invitations_guest`) sudah tercantum di `schema.sql`, sehingga migrasi ditulis idempoten (`CREATE INDEX IF NOT EXISTS`) dan tidak dijalankan langsung ke produksi. Verifikasi lolos penuh (`43/43` file tes, `170/170` tes, `0` error). Eksekusi migrasi SQL pada database produksi ditunda sesuai aturan Bagian 10 agar ditinjau manusia terlebih dahulu.

### WP4 — Komponen Admin Bersama (`opt/wp4-admin-shared`)
Perubahan utama mencakup pembuatan `app/admin/_components/admin-form-modal.tsx`, `app/admin/_components/admin-data-table.tsx`, dan `app/admin/_components/image-crop-field.tsx` beserta uji `admin-shared-components.test.tsx`, kemudian migrasi berurutan modul anggota (`anggota-add.tsx`, `anggota-list.tsx`), sponsor (`sponsor-form-modal.tsx`, `sponsors-view.tsx`), merchandise (`merchandise-list.tsx`, `merchandise-modal.tsx`), pementasan (`events-add.tsx`, `events-list.tsx`), serta modal tamu dan tiket (`guest-add.tsx`, `tickets-modal.tsx`). Selisih terhadap dokumen adalah `ImageCropperDialog` sudah terpusat sebelumnya, sehingga `ImageCropField` membungkus bingkai pratinjau rasio (1:1 dan 9:16 identik) sekaligus memicu cropper secara terpadu. Verifikasi lolos penuh (`44/44` file tes, `0` error, peringatan lint turun ke `40`). Tidak ada hal yang ditunda.

### WP5 — Gambar & Bundle (`opt/wp5-images-bundle`)
Perubahan utama meliputi `components/ui/optimized-image.tsx` (dukungan AVIF/WebP via `next.config.ts`, `sizes` per breakpoint, placeholder blur pada galeri dan direktori anggota, serta `unoptimized` otomatis bagi URL eksternal non-Supabase agar aman saat runtime), migrasi seluruh `<img>` publik dan undangan ke `<OptimizedImage>`, penerapan batas kompresi klien `UPLOAD_LIMITS` (`1600 px` poster & bukti transfer, `1080 px` produk & anggota), dynamic import (`next/dynamic`, `ssr: false`) untuk `QRScannerModal`, `EventsStudioPanel`, `ImageCropperDialog` (`lazy-image-cropper-dialog.tsx`), dan `FloatingAudioPlayer`, serta pemuatan audio malas (`preload="none"`) yang baru dibuat setelah sampul dibuka/interaksi. Selisih terhadap dokumen adalah beberapa URL gambar varian/anggota bisa berasal dari domain eksternal bebas sehingga diperlukan deteksi host Supabase. Verifikasi lolos penuh (`46/46` file tes, `176/176` tes, peringatan lint turun drastis dari `48` ke `16`, root main JS Beranda `129,5 KB` gzip `< 150 KB`). Tidak ada hal yang ditunda.

### WP6 — Responsif Portal Publik & Pembeli (`opt/wp6-public-responsive`)
Perubahan utama meliputi penggantian seluruh `min-h-screen` menjadi `min-h-dvh`, dukungan safe-area (`env(safe-area-inset-bottom)`) dan `prefers-reduced-motion` (`app/globals.css`, `MotionConfig`), grid responsif 1/2/3 kolom di `/events`, tata letak poster-di-atas-teks mobile pada linimasa `/tentang`, chip filter angkatan geser horizontal di `/keturunan`, ringkasan pesanan lengket di desktop + bar total lengket mobile pada checkout, QR E-Tiket terpusat berlatar putih `240 px` + tombol `Simpan Gambar QR` pada halaman pesanan, galeri geser (swipe) mobile + thumbnail samping desktop + bar WhatsApp lengket mobile di `/merchandise/[slug]`, serta pembungkus kartu mobile-first `max-w-[480px]` pada undangan digital `/undangan/[slug]`. Selisih terhadap asumsi dokumen adalah halaman `/merchandise` sudah memakai grid `2/3/4` kolom dan `KeturunanDirectory` sudah memakai grid `2/3/4/5` kolom. Verifikasi otomatis lolos penuh (`46/46` file tes, `0` `min-h-screen`, `0` error lint/tsc/build). Pengujian visual manual lintas perangkat fisik (iOS Safari, Chrome Android, Firefox desktop) dan skor Lighthouse mobile 4G ditunda karena `lighthouse` CLI belum terpasang di lingkungan lokal dan memerlukan eksekusi terhadap server produksi (`npm run start`).

### WP7 — Penyederhanaan Alur Pembeli & Tamu (`opt/wp7-buyer-guest-flows`)
Perubahan utama mencakup `lib/client-storage.ts` (penyimpanan HANYA nomor pesanan terakhir di `localStorage` tanpa PII serta draf form checkout di `sessionStorage`), indikator alur bertahap satu halaman + centang `Sama dengan data pemesan` di `checkout-client.tsx`, pratinjau langsung unggah bukti satu langkah + polling ringan 20 detik saat tab terlihat & pesanan masih `pending` di `order-status-client.tsx`, kartu akses cepat `Pesanan Terakhir di Perangkat Ini` pada `order-lookup-form.tsx`, serta RSVP satu ketukan dengan kemunculan langsung + scroll otomatis kartu QR VIP di `rsvp-section.tsx`. Kontrak `POST /api/orders` dan `POST /api/rsvp` tetap identik. Verifikasi lolos penuh (`47/47` file tes, `0` error). Tidak ada hal yang ditunda.

### WP8 — Admin & Gate (`opt/wp8-admin-gate`)
Perubahan utama mencakup drawer sidebar untuk mobile dan tablet (`MOBILE_BREAKPOINT = 1024` di `hooks/use-mobile.ts` dan `lg:` di `components/ui/sidebar.tsx`), pengelompokan ulang sidebar menjadi lima grup (`Pementasan`, `Penjualan`, `Undangan`, `Konten`, `Sistem`) di `components/app-sidebar.tsx`, langkah bertab mobile untuk modal 3 kolom merchandise (`merchandise-modal.tsx`), bagian `Antrean Tindakan` pada dashboard (`admin-overview.tsx`), panel verifikasi pesanan berdampingan dengan bukti transfer + pintasan keyboard desktop `C`/`R` (`orders-modal.tsx`), propagasi kode status di `lib/checkin-client.ts`, serta pemindai QR gate layar penuh mendukung landscape dengan input kode manual di bawah, pemindaian berulang, overlay berwarna dengan nama besar auto-dismiss `2,5` detik, dan panduan awam untuk `ALREADY_CHECKED_IN`, `EVENT_MISMATCH`, `INVALID_SIGNATURE`, `NOT_FOUND`, dan `UNPAID` di `app/components/QRScannerModal.tsx` beserta uji `QRScannerModal.test.tsx`. Kontrak `/api/tickets/checkin` tidak berubah. Verifikasi akhir lolos penuh (`48/48` file tes, `184/184` tes, `0` error TypeScript/ESLint, `29/29` halaman build sukses, root main JS Beranda `129,5 KB` gzip).

---

## Hal yang Ditunda & Alasannya
1. **Pengukuran Lighthouse mobile (4G) dan uji manual lintas perangkat (iOS Safari, Chrome Android, Firefox desktop, lebar 320–1440 px)**: CLI `lighthouse` dan perangkat fisik tidak tersedia di lingkungan CLI lokal; perlu dijalankan terhadap server produksi (`npm run start`) setelah peninjauan.
2. **Eksekusi migrasi SQL `supabase/migrations/20261201_optimization_indexes.sql`**: Sengaja tidak dijalankan ke database produksi sesuai aturan Bagian 10 agar ditinjau dan dieksekusi manual oleh pemilik repositori di SQL Editor Supabase.
