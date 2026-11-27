# 🎭 Portal Resmi, Undangan Digital & E-Ticketing Teater Dekik

Aplikasi web modern berbasis **Next.js 16 (App Router)** dan **Supabase** untuk manajemen jadwal pementasan, pemesanan e-tiket bertanda tangan kriptografis, katalog merchandise, serta distribusi undangan digital eksklusif Teater Dekik.

![Undangan Digital Teater Dekik Preview](public/preview.png)

## Fitur Utama

### Portal Publik & E-Ticketing
- **Portal Resmi (`/`):** Sorotan pementasan terkini, statistik komunitas, merchandise unggulan, dan carousel mitra/sponsor.
- **Katalog & Detail Pementasan (`/events`, `/events/[slug]`):** Daftar pentas terurut berdasarkan ketersediaan tiket, sinopsis, daftar pemeran (*cast*), rekaman YouTube, soundtrack Spotify, dan peta lokasi.
- **Checkout & E-Tiket Terpadu (`/events/[slug]/checkout`, `/orders/[orderNumber]`):** Pemesanan tiket via API server (`/api/orders`) dengan pengurangan kuota atomik, verifikasi transfer manual dengan unggah bukti bayar tervalidasi (`/api/orders/[orderNumber]/proof`), serta QR e-tiket bertanda tangan HMAC-SHA256.
- **Merchandise, Galeri, Tentang & FAQ (`/merchandise`, `/galeri`, `/tentang`, `/faq`):** Katalog cinderamata dengan varian & pemesanan WhatsApp, dokumentasi foto pementasan, linimasa sejarah teater, dan halaman tanya jawab.

### Undangan Digital VIP (`/undangan/[slug]`)
- **Animasi Interaktif:** Pembuka undangan interaktif berbasis Framer Motion dengan pemutar audio panggung opsional.
- **Personalisasi & RSVP:** Sapaan dinamis per tamu dan kategori, konfirmasi kehadiran via `/api/rsvp`, serta e-tiket QR VIP bertanda tangan HMAC-SHA256.

### Admin Panel (`/admin`)
- **Manajemen Pementasan (`events`) & Tiket (`tickets`):** Pengaturan jadwal, lokasi Google Maps, tautan YouTube/Spotify, serta kategori dan kuota tiket.
- **Verifikasi Pesanan (`orders`):** Konfirmasi pelunasan atau penolakan pesanan dengan pengembalian kuota otomatis dan ekspor CSV.
- **Manajemen Tamu (`guests`) & Distribusi (`distribution`):** Pengelolaan tamu, slug personal, dan tautan undangan WhatsApp otomatis.
- **RSVP & Scanner Gerbang (`rsvp`):** Pemantauan status hadir dan pemindai kamera QR (`html5-qrcode`) terhubung ke endpoint terproteksi `POST /api/tickets/checkin` (verifikasi HMAC 0-DB saat invalid, update atomik anti-scan ganda, dan audit `scan_logs`).
- **Visual & Desain (`design`), Merchandise (`merchandise`), Anggota (`anggota`), & Sistem (`system`):** Pengaturan aset storage terpusat, katalog produk, profil anggota, kontak/rekening global, linimasa sejarah, serta sakelar *Strict Mode* tiket.

## Tech Stack
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **Styling & Animasi:** Tailwind CSS v4, Framer Motion, Lucide React
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage)
- **QR & Testing:** `qrcode.react`, `html5-qrcode`, Vitest, Testing Library

## Struktur Direktori
- `app/(public)/` — Halaman portal publik, pementasan, checkout, status order, merchandise, galeri, tentang, dan FAQ.
- `app/undangan/[slug]/` — Halaman undangan digital VIP personal.
- `app/admin/` — Dasbor admin modular (`events`, `tickets`, `orders`, `merchandise`, `guests`, `design`, `distribution`, `rsvp`, `anggota`, `system`).
- `app/api/` — Route Handlers server-side (`orders`, `orders/[orderNumber]/proof`, `rsvp`, `tickets/checkin`).
- `app/components/` — Komponen UI bersama (`PublicNavbar`, `PublicFooter`, `Navbar`, `QRScannerModal`, `FloatingAudioPlayer`, dll).
- `lib/` — Utilitas inti (`supabase.ts`, `supabase-server.ts`, `ticket-crypto.ts`, `assets.ts`, `config.ts`, `public-events.ts`, `merchandise.ts`, `types.ts`).
- `schema.sql` & `migration-security-hardening.sql` — Skema PostgreSQL terpadu & skrip penguatan keamanan RLS/RBAC.

## Pengaturan Lokal & Produksi

1. Salin `.env.example` menjadi `.env.local` dan lengkapi variabelnya:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (wajib di server/Vercel)
   - `QR_SECRET` (wajib di production untuk tanda tangan HMAC QR tiket)
2. Jalankan `schema.sql` (untuk database baru) atau `migration-security-hardening.sql` (untuk upgrade database eksisting) di **Supabase SQL Editor**.
3. Jalankan perintah pengembangan dan verifikasi:
   ```bash
   npm run dev          # Jalankan server development
   npm test             # Jalankan seluruh test Vitest
   npx tsc --noEmit     # Pemeriksaan tipe TypeScript
   npm run lint         # Analisis ESLint
   npm run build        # Build produksi
   ```

## Developer
Pengembangan (*Development*) oleh **Indra Wardana**.
