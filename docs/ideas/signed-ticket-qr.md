# QR Tiket Bertanda Tangan Kriptografis (Signed Ticket QR)

## Problem Statement
Bagaimana kita bisa mengeliminasi risiko pemalsuan tiket, mencegah pemindaian ganda (*double-scan replay*), dan memproteksi database dari beban query maupun *write spam* di pintu masuk teater dengan memvalidasi tanda tangan kriptografis QR secara instan serta mengeksekusi check-in atomik di sisi server?

## Recommended Direction
**The Authenticated Server-Side Atomic HMAC Gateway**

Sistem menerapkan token QR ringkas dua bagian: `[payload_base64url].[signature_hmac]`. Skema payload diseragamkan untuk tiket publik maupun undangan VIP dengan field versioning:
```json
{
  "v": 1,
  "t": "vip" | "pub",
  "id": "uuid-tiket-atau-invitasi",
  "c": "TIK-DEKIK-XXXXX",
  "e": "uuid-event"
}
```

### 1. Spesifikasi Tanda Tangan Kriptografis (Definitif)
- **Algoritma:** HMAC-SHA256 murni menggunakan modul bawaan `node:crypto`.
- **Panjang & Format Signature:** **256-bit penuh (32 byte)** yang dikodekan ke dalam **Base64URL (43 karakter string)**.
- **Efisiensi Ukuran Barcode:** Total panjang token gabungan berkisar ~114 karakter. Ukuran ini menghasilkan matriks QR Code Version 4 (33x33 modul) pada Error Correction Level M, yang terbukti berdensitas rendah, tajam, dan sangat cepat dibaca oleh kamera smartphone di pencahayaan temaram gedung teater tanpa perlu mengorbankan kekuatan bit kriptografi (tanpa truncate).
- **Perlindungan Timing Attack & Pencegahan Crash:** Server membandingkan tanda tangan menggunakan `crypto.timingSafeEqual()`. Server **wajib memvalidasi kesamaan panjang kedua buffer byte terlebih dahulu** (`bufA.length === bufB.length`). Jika panjang berbeda, fungsi langsung mengembalikan status `INVALID_SIGNATURE` (HTTP 400), mencegah pelemparan `RangeError` yang berpotensi menjadi crash HTTP 500.

### 2. Alur Check-in & Keamanan Endpoint (`POST /api/tickets/checkin`)
Alur check-in dialihkan dari *direct-client-query* di browser menjadi satu pintu server-side:
1. **Otorisasi Sesi Petugas:** Endpoint mewajibkan sesi login Admin / Petugas Registrasi terautentikasi (verifikasi Supabase Auth session/token).
2. **Rate Limiting di Lingkungan Serverless:** Untuk mengatasi memori terisolasi pada multi-instance serverless Vercel, rate limiting menggunakan shared storage (Upstash Redis REST via `@upstash/ratelimit` atau tabel atomik Supabase) dengan batas wajar (misal: 60 pemindaian/menit per akun operator) guna mencegah *automated scanning brute-force*.
3. **Pertahanan Murni 0-DB Query (Anti Write-Spam):**
   - Jika tanda tangan tidak cocok / token cacat (`INVALID_SIGNATURE`), server **SAMA SEKALI TIDAK MELAKUKAN OPERASI DATABASE (0 Query & 0 Write)**.
   - Kegagalan tanda tangan hanya dicatat ke *structured log console* (`console.warn` / Vercel Monitoring) dan langsung mengembalikan HTTP 400. Hal ini mencegah penyerang memanfaatkan scan acak untuk membanjiri database dengan operasi tulis (*Write Amplification DoS*).
4. **Pencegahan Scan Ganda Atomik:**
   Tanda tangan hanya memvalidasi keaslian, bukan mencegah foto QR yang sama dipindai berulang. Pencegahan scan ganda dijamin oleh pembaruan status satu langkah bersyarat:
   ```sql
   UPDATE public.tickets 
   SET is_checked_in = true, checked_in_at = now() 
   WHERE id = $id AND is_checked_in = false AND orders.payment_status = 'paid'
   RETURNING id, attendee_name, checked_in_at;
   ```
   *(Pola serupa diterapkan pada tabel `invitations` untuk tamu VIP).* Jika tiket yang sama di-scan di dua pintu masuk berbeda secara bersamaan, hanya satu yang berhasil check-in, sementara gerbang lain menerima status `ALREADY_CHECKED_IN` lengkap dengan cap waktu pemindaian pertama.

### 3. Strategi Transisi Screenshot & Sakelar Strict Mode Dinamis
1. **Penerbitan Ulang Otomatis Saat Akses Web:** Komponen [`order-status-client.tsx`](file:///home/indrawardana/Project/invit-app/app/(public)/orders/[orderNumber]/order-status-client.tsx) dan [`rsvp-section.tsx`](file:///home/indrawardana/Project/invit-app/app/undangan/[slug]/_components/rsvp-section.tsx) otomatis menandatangani dan merender QR baru saat halaman dibuka penonton.
2. **Mitigasi Screenshot / Cetak Fisik Lama:** Karena pemegang tiket yang sudah menyimpan screenshot lama tidak otomatis mendapatkan QR baru, panitia akan mengirimkan pesan broadcast pengumuman via WhatsApp ([`app/admin/distribution`](file:///home/indrawardana/Project/invit-app/app/admin/distribution)) H-3 pementasan agar seluruh pemegang tiket membuka kembali tautan mereka dan menyimpan versi QR berstempel keamanan resmi.
3. **Sakelar Dinamis Tanpa Redeploy:** Status *Strict Mode* dikendalikan melalui konfigurasi dinamis (`allowLegacyTickets: boolean` di Supabase Storage `global/config.json` atau tabel pengaturan sistem) yang dapat diaktifkan/dinonaktifkan secara instan melalui dasbor admin ([`app/admin/system`](file:///home/indrawardana/Project/invit-app/app/admin/system)). Mode fallback legacy dimatikan menjelang hari-H, namun panitia dapat menyalakannya kembali dalam hitungan detik jika terjadi anomali antrean tanpa perlu deploy ulang kode di Vercel.

### 4. Audit & Observabilitas Gerbang Masuk (`scan_logs`)
Hanya pemindaian dengan tanda tangan valid yang dicatat ke tabel `scan_logs` di database Postgres:
- `SUCCESS`: Tiket valid dan berhasil check-in.
- `ALREADY_CHECKED_IN`: Tiket sah namun sudah pernah dipindai sebelumnya.
- `EVENT_MISMATCH`: Tiket sah namun terdaftar untuk sesi pementasan lain.
- `UNPAID`: Tiket belum lunas.
- `LEGACY`: Tiket format lama yang di-scan saat mode transisi aktif.

## Key Assumptions to Validate
- [ ] **Kamera & Densitas QR:** Token ~114 karakter pada QR Code Version 4 (33x33 modul) tetap terbaca instan oleh kamera modul `html5-qrcode` di bawah pencahayaan redup gerbang masuk. *(Uji validasi: tes scan layar HP dengan kecerahan 20% pada jarak 20 cm)*.
- [ ] **Latensi Serverless Check-in:** Total waktu tanggap endpoint `/api/tickets/checkin` (validasi HMAC + single atomic update) berada di bawah 250ms pada jaringan 4G seluler.
- [ ] **Distribusi Pengumuman Broadcast WA:** Tingkat pembukaan tautan ulang oleh penonton mencapai >90% setelah broadcast pembaruan tiket dikirimkan panitia.

## MVP Scope
- **Yang Dikerjakan (In-Scope):**
  - Pembuatan modul utilitas kriptografi `lib/ticket-crypto.ts` (`signTicketPayload`, `verifyTicketPayload` dengan proteksi ukuran buffer `timingSafeEqual`, HMAC-SHA256 256-bit Base64URL).
  - Pembuatan Route Handler `app/api/tickets/checkin/route.ts` yang memverifikasi sesi admin, memvalidasi tanda tangan tanpa menyentuh DB jika gagal, dan mengeksekusi update atomik.
  - Sakelar dinamis `allowLegacyTickets` di antarmuka Dasbor Admin (`/admin/system`).
  - Integrasi penandatanganan QR di `order-status-client.tsx` dan `rsvp-section.tsx`.
  - Refactoring handler pemindaian di `RSVPView.tsx` agar mengonsumsi response API `/api/tickets/checkin`, menampilkan status visual tegas, dan memainkan audio feedback (*chime* berhasil / *buzz* gagal).
  - Pembuatan skema tabel `scan_logs` untuk audit scan valid.
- **Di Luar Cakupan (Out-of-Scope):**
  - Pemotongan (truncate) bit HMAC (karena 256-bit terbukti menghasilkan QR yang tetap sangat ringkas).
  - Dynamic rotating QR dengan timer 30 detik (karena penonton membutuhkan kemudahan menyimpan tiket offline/screenshot).

## Not Doing (and Why)
- **Logging Database untuk Tanda Tangan Palsu:** Ditolak keras untuk melindungi database dari *Write Amplification DoS* akibat banjir request QR sampah.
- **In-Memory Rate Limiting di Serverless:** Dihindari karena tidak sinkron antar container Vercel yang independen.
- **Hardcoded Sakelar Mode Strict di Kode:** Dihindari; sakelar wajib dapat diatur secara live dari dasbor admin agar panitia tanggap terhadap kondisi lapangan di hari-H pementasan.
- **Pengecekan Read-Then-Write (SELECT lalu UPDATE):** Dilarang untuk mencegah *race condition* scan ganda di multi-pintu masuk.

## Resolved Decisions
- **Panjang HMAC:** Ditetapkan 256-bit penuh (32 byte / 43 karakter Base64URL).
- **Penanganan Tiket Lama:** Broadcast WA pengumuman buka ulang tiket + sakelar dinamis di dashboard admin.
- **Rate Limit & Error Guard:** Shared rate limiting + validasi buffer length sebelum `timingSafeEqual`.
- **Database Write Guard:** 0 query & 0 write DB untuk signature invalid.
