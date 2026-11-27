# Implementation Plan: QR Tiket Bertanda Tangan Kriptografis & Check-in Atomik

## Overview
Mengimplementasikan penerbitan dan verifikasi QR tiket bertanda tangan digital HMAC-SHA256 (256-bit Base64URL) untuk tiket publik dan undangan VIP, memproteksi endpoint check-in di server dengan verifikasi tanda tangan 0-DB query saat invalid, operasi database update atomik (anti-replay scan ganda), logging audit, dan sakelar dinamis strict mode.

## Architecture Decisions
- **Modul Kriptografi Server-Only:** `lib/ticket-crypto.ts` menggunakan Node.js `node:crypto` bawaan.
- **Penerbitan Token di Server Component:** `app/(public)/orders/[orderNumber]/page.tsx` dan `app/undangan/[slug]/page.tsx` menandatangani token di sisi server (SSR) tanpa mengekspos `QR_SECRET` ke browser.
- **Endpoint Terproteksi:** `POST /api/tickets/checkin` mengecek sesi admin, memvalidasi tanda tangan tanpa menyentuh DB jika invalid, dan mengeksekusi conditional update atomik.
- **Observabilitas & Audio Feedback:** Web Audio API untuk feedback suara instan di gerbang registrasi, dan pencatatan audit ke `scan_logs`.

---

## Task Breakdown (Incremental Slices)

### Slice 1: Pure Cryptographic Core (TDD)
- [ ] Task 1.1: Tulis unit test untuk `lib/ticket-crypto.test.ts` (RED)
- [ ] Task 1.2: Implementasi `lib/ticket-crypto.ts` (`signTicketPayload` & `verifyTicketPayload` dengan buffer length check) (GREEN)
- [ ] Task 1.3: Verifikasi test suite kriptografi dan static type check

### Slice 2: Konfigurasi & Skema Database
- [ ] Task 2.1: Tambahkan `allowLegacyTickets` pada `GlobalConfig` di `lib/config.ts`
- [ ] Task 2.2: Buat berkas migrasi SQL `migration-scan-logs.sql` untuk tabel `scan_logs`, indeks, dan RLS

### Slice 3: Endpoint Check-in Atomik Terproteksi (`/api/tickets/checkin`) (TDD)
- [ ] Task 3.1: Buat pengujian rute API `app/api/tickets/checkin/route.test.ts` (RED)
- [ ] Task 3.2: Implementasi handler `app/api/tickets/checkin/route.ts` dengan otentikasi admin, verifikasi signature (0-DB jika invalid), update atomik anti-replay, dan pencatatan `scan_logs` (GREEN)
- [ ] Task 3.3: Verifikasi integration test API checkin

### Slice 4: Penerbitan E-Tiket Bertanda Tangan di SSR
- [ ] Task 4.1: Perbarui Server Component `app/(public)/orders/[orderNumber]/page.tsx` dan komponen `order-status-client.tsx` untuk menandatangani dan merender QR publik
- [ ] Task 4.2: Perbarui Server Component `app/undangan/[slug]/page.tsx` dan komponen `rsvp-section.tsx` untuk menandatangani dan merender QR VIP

### Slice 5: Integrasi Pemindai Registrasi di Admin & Audio Feedback
- [ ] Task 5.1: Tambahkan generator audio chime & buzz Web Audio API
- [ ] Task 5.2: Perbarui `RSVPView.tsx` agar memanggil endpoint `/api/tickets/checkin` dan menampilkan badge status akurat

### Slice 6: Sakelar Strict Mode di Dasbor Sistem
- [ ] Task 6.1: Tambahkan toggle konfigurasi `allowLegacyTickets` pada `SystemSettings.tsx`
- [ ] Task 6.2: Verifikasi update pengaturan ke `global/config.json`

### Slice 7: Verifikasi Sistem & Regresi Menyeluruh
- [ ] Task 7.1: Jalankan seluruh test suite Vitest
- [ ] Task 7.2: Jalankan `npx tsc --noEmit`
- [ ] Task 7.3: Verifikasi menyeluruh end-to-end
