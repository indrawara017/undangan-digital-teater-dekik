# Spec: Sembunyikan Tombol Admin dari Navigasi Publik

## Objective
Menghapus tombol/link akses Admin dari bilah navigasi publik (`PublicNavbar`), baik pada tampilan desktop maupun menu drawer mobile. Pengguna publik tidak lagi melihat opsi masuk Admin, dan akses ke dashboard admin hanya dapat dilakukan secara langsung dengan mengetikkan URL `/admin` di address bar peramban.

## Tech Stack
- Next.js 16 (App Router)
- React 19
- Tailwind CSS v4
- Framer Motion
- Vitest & @testing-library/react

## Commands
- Build: `npm run build`
- Test: `npm test`
- Typecheck: `npx tsc --noEmit`
- Lint: `npm run lint`
- Dev: `npm run dev`

## Project Structure
- `app/components/public/PublicNavbar.tsx` → Komponen navigasi publik yang memuat tautan "Admin" & "Akses Admin"
- `app/admin/layout.tsx` → Proteksi rute `/admin` & pengecekan sesi login
- `app/admin/page.tsx` → Redirect `/admin` ke panel utama (`/admin/guests`)

## Code Style
- Mengikuti arsitektur Next.js Client Component (`'use client'`).
- Menggunakan Tailwind CSS utility classes yang sudah ada pada proyek.
- Menjaga kebersihan kode dengan menghapus elemen JSX yang tidak terpakai tanpa meninggalkan wrapper kosong atau sisa fragment.

## Testing Strategy
- Unit test via Vitest dan React Testing Library untuk memastikan:
  - Tautan "Admin" pada desktop tidak di-render di dalam dokumen.
  - Tautan "Akses Admin" pada mobile drawer tidak di-render di dalam dokumen.
  - Tombol aksi utama "Beli Tiket" dan link navigasi publik lainnya tetap aktif.
- Menjalankan `npm test` dan `npx tsc --noEmit` untuk menjamin tidak ada regresi.

## Boundaries
- **Always do:** Jaga tampilan navbar desktop dan mobile tetap proporsional dan rapi setelah tombol dihilangkan. Jalankan `npm test` dan type check.
- **Ask first:** Jika ingin mengubah alur autentikasi atau menambahkan proteksi middleware khusus untuk path `/admin`.
- **Never do:** Menghapus atau mengubah fungsionalitas rute `/admin`, `/login`, atau sesi autentikasi Supabase.

## Success Criteria
1. Tautan "Admin" (desktop) tidak tampil di `PublicNavbar`.
2. Tautan "Akses Admin" (mobile menu) tidak tampil di `PublicNavbar`.
3. Navigasi langsung ke `/admin` tetap berfungsi normal (mengecek sesi: jika belum login diarahkan ke `/login`, jika sudah login diarahkan ke `/admin/guests`).
4. Semua unit test (`npm test`) dan type check (`npx tsc --noEmit`) lulus 100%.

## Assumptions
1. Perubahan hanya pada antarmuka publik (`PublicNavbar.tsx`), tidak mengubah logika backend atau sesi admin.
2. Tombol "Beli Tiket" tetap dipertahankan di navbar publik.
3. Akses via URL `/admin` tetap menjadi pintu masuk admin (didukung oleh `app/admin/page.tsx` dan `app/admin/layout.tsx`).

## Open Questions
- Tidak ada pertanyaan terbuka yang menghambat. Apakah Anda menyetujui spesifikasi ini untuk dilanjutkan ke tahap perencanaan (Phase 2: Plan)?
