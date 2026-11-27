# Spec: QR Tiket Bertanda Tangan Kriptografis & Check-in Atomik

## Objective
Mengganti mekanisme kode QR tiket polos dengan sistem QR bertanda tangan digital HMAC-SHA256 (256-bit penuh) yang terpusat di server, serta mengalihkan alur verifikasi pintu masuk teater ke endpoint terproteksi `POST /api/tickets/checkin` dengan operasi check-in atomik. 

Sistem ini dirancang untuk:
1. Memastikan keaslian penerbit tiket (VIP maupun Publik) dan menolak tiket palsu/rekayasa secara instan di level serverless runtime tanpa membebani database (0 query & 0 write DB saat signature tidak valid).
2. Mencegah pemindaian ganda (*double-scan replay / race condition*) di multi-pintu masuk melalui conditional update database satu langkah.
3. Melindungi endpoint registrasi dari serangan *brute force* melalui otentikasi sesi admin dan rate limiting terdistribusi.
4. Memberikan transisi terkendali bagi tiket lama via broadcast WhatsApp dan sakelar dinamis *Strict Mode* di dasbor admin.
5. Mencatat riwayat audit pemindaian tiket sah ke tabel `scan_logs`.

---

## Tech Stack
- **Framework & Runtime:** Next.js 16.2.10 (App Router), Node.js `node:crypto` built-in module.
- **Kriptografi:** HMAC-SHA256 (256-bit / 32-byte digest), Base64URL string encoding.
- **Basis Data & BaaS:** Supabase PostgreSQL (Stored Procedures / Atomic SQL Update, Row Level Security, Supabase Auth).
- **Komponen UI & Scanner:** React 19, Tailwind CSS v4, `qrcode.react` (SVG renderer), `html5-qrcode` (camera barcode stream), Web Audio API (synthesized chime & buzz).
- **Pengujian:** Vitest v4.1.11, `@testing-library/react`.

---

## Commands
```bash
# Menjalankan server pengembangan lokal
npm run dev

# Menjalankan unit test khusus kriptografi & check-in
npm test -- lib/ticket-crypto.test.ts

# Menjalankan seluruh test suite
npm test

# Verifikasi tipe statis TypeScript
npx tsc --noEmit

# Analisis linter
npm run lint

# Build produksi
npm run build
```

---

## Project Structure
File yang dibuat dan dimodifikasi dalam inisiatif ini:

```text
invit-app/
├── lib/
│   ├── ticket-crypto.ts              # Utilitas murni signTicketPayload & verifyTicketPayload (HMAC-SHA256 Base64URL)
│   ├── ticket-crypto.test.ts         # Unit test komprehensif algoritma penandatanganan & verifikasi
│   └── config.ts                     # Penambahan field konfigurasi `allowLegacyTickets: boolean`
│
├── app/
│   ├── api/
│   │   └── tickets/
│   │       └── checkin/
│   │           ├── route.ts          # Endpoint POST terproteksi: verifikasi HMAC, rate limit, & atomic DB update
│   │           └── route.test.ts     # Integration test handler API checkin
│   │
│   ├── (public)/orders/[orderNumber]/
│   │   └── order-status-client.tsx   # Render QR publik menggunakan payload bertanda tangan
│   │
│   ├── undangan/[slug]/_components/
│   │   └── rsvp-section.tsx          # Render QR VIP menggunakan payload bertanda tangan
│   │
│   ├── admin/
│   │   ├── rsvp/_components/
│   │   │   └── RSVPView.tsx          # Scanner handler memanggil /api/tickets/checkin + audio feedback
│   │   └── system/_components/
│   │       └── SystemSettings.tsx    # Sakelar live toggle "Mode Ketat / Tolak Tiket Lama"
│
├── migration-scan-logs.sql           # Skrip DDL tabel scan_logs, indeks, dan RLS policy
└── docs/ideas/signed-ticket-qr.md    # Dokumen konsep acuan desain
```

---

## Spesifikasi Kontrak Payload & Token

### 1. Struktur Payload Terpadu
```typescript
export interface TicketPayload {
  v: 1;                       // Versi skema (memungkinkan rotasi secret di masa depan)
  t: 'pub' | 'vip';           // Tipe tiket: Publik atau Tamu VIP
  id: string;                 // UUID tabel `tickets` atau tabel `invitations`
  c: string;                  // Kode tiket (e.g. 'TIK-DEKIK-ABC123' atau 'VIP-BUDI')
  e: string;                  // UUID event pementasan terkait
}
```

### 2. Format Token QR
Token direpresentasikan sebagai string dua bagian yang dipisahkan karakter titik (`.`):
```text
[Base64URL(JSON(payload))].[Base64URL(HMAC_SHA256(Base64URL(JSON(payload)), QR_SECRET))]
```
- **Karakter separator:** `.`
- **Panjang payload:** ~68–74 karakter
- **Panjang signature:** 43 karakter Base64URL (256-bit)
- **Total panjang token:** ~112–118 karakter (menghasilkan QR Code Version 4, 33x33 modul pada level ECC 'M').

---

## Code Style & Pola Implementasi

### 1. Logika Kriptografi Aman (`lib/ticket-crypto.ts`)
```typescript
import crypto from 'node:crypto';

export interface TicketPayload {
  v: 1;
  t: 'pub' | 'vip';
  id: string;
  c: string;
  e: string;
}

export function signTicketPayload(payload: TicketPayload, secret: string): string {
  if (!secret) throw new Error('QR_SECRET wajib disetel di server environment');
  const payloadStr = JSON.stringify(payload);
  const encodedPayload = Buffer.from(payloadStr, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

export function verifyTicketPayload(
  rawToken: string,
  secret: string
): { valid: boolean; payload?: TicketPayload; error?: string } {
  if (!rawToken || !secret) return { valid: false, error: 'Token atau secret kosong' };

  const parts = rawToken.split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Format token tidak valid' };
  }

  const [encodedPayload, signature] = parts;
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');

  // Wajib periksa panjang buffer terlebih dahulu untuk mencegah RangeError pada timingSafeEqual
  if (sigBuf.length !== expBuf.length) {
    return { valid: false, error: 'Panjang tanda tangan tidak sesuai' };
  }

  if (!crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, error: 'Tanda tangan kriptografis tidak valid' };
  }

  try {
    const jsonStr = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(jsonStr) as TicketPayload;
    if (parsed.v !== 1 || !parsed.id || !parsed.t || !parsed.c || !parsed.e) {
      return { valid: false, error: 'Payload tidak memenuhi skema v1' };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, error: 'Gagal mendecode payload JSON' };
  }
}
```

### 2. Operasi Check-in Atomik di Database (Anti-Replay)
Query satu langkah untuk publik:
```sql
UPDATE public.tickets
SET is_checked_in = true, checked_in_at = timezone('utc'::text, now())
WHERE id = $1 AND is_checked_in = false
RETURNING id, attendee_name, ticket_code, order_id, ticket_tier_id, checked_in_at;
```
Query satu langkah untuk tamu VIP:
```sql
UPDATE public.invitations
SET rsvp_status = 'attending', checked_in = true, checked_in_at = timezone('utc'::text, now())
WHERE id = $1 AND checked_in = false
RETURNING id, guest_id, checked_in_at;
```

---

## Skema Tabel Audit Pemindaian (`scan_logs`)

```sql
CREATE TABLE IF NOT EXISTS public.scan_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_id UUID,
  invitation_id UUID,
  ticket_code TEXT NOT NULL,
  scan_status TEXT NOT NULL CHECK (
    scan_status IN ('success', 'already_checked_in', 'event_mismatch', 'unpaid', 'legacy')
  ),
  scanned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scanned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_scan_logs_event ON public.scan_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_status ON public.scan_logs(scan_status);
CREATE INDEX IF NOT EXISTS idx_scan_logs_time ON public.scan_logs(scanned_at DESC);

ALTER TABLE public.scan_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin full scan_logs" ON public.scan_logs FOR ALL USING (auth.role() = 'authenticated');
```

---

## Testing Strategy
- **Unit Testing Kriptografi (`lib/ticket-crypto.test.ts`):**
  - Verifikasi token sah menghasilkan status valid dan payload yang identik.
  - Verifikasi perubahan 1 karakter pada payload atau signature langsung ditolak.
  - Verifikasi token dengan panjang signature berbeda langsung ditolak tanpa melempar exception `RangeError`.
  - Verifikasi penolakan token jika `QR_SECRET` yang digunakan berbeda.
- **Integration Testing API Route (`app/api/tickets/checkin/route.test.ts`):**
  - Request tanpa sesi admin mengembalikan HTTP 401.
  - Token cacat / palsu langsung mengembalikan HTTP 400 (`INVALID_SIGNATURE`) dan **terbukti tidak memicu query ke Supabase**.
  - Token valid untuk tiket yang belum check-in mengembalikan HTTP 200 (`SUCCESS`).
  - Scan kedua dengan token yang sama persis mengembalikan HTTP 200 (`ALREADY_CHECKED_IN`) dengan cap waktu scan pertama.
  - Token tiket untuk pementasan lain mengembalikan HTTP 400 (`EVENT_MISMATCH`).
- **Integritas Sistem Penuh:**
  - `npm test` lulus 100%.
  - `npx tsc --noEmit` menghasilkan 0 error.

---

## Boundaries (Batasan Operasional)

- **Selalu Dilakukan (Always):**
  - Periksa `bufA.length === bufB.length` sebelum memanggil `crypto.timingSafeEqual`.
  - Gunakan `UPDATE ... WHERE is_checked_in = false RETURNING ...` untuk eksekusi check-in.
  - Log kegagalan signature hanya ke `console.warn` (0 DB query & 0 DB write untuk tanda tangan tidak valid).
  - Wajibkan otentikasi admin pada route `/api/tickets/checkin`.
  - Simpan secret di `process.env.QR_SECRET` (khusus server, dilarang memakai prefix `NEXT_PUBLIC_`).
- **Konfirmasi Terlebih Dahulu (Ask First):**
  - Mengubah skema kunci payload `v: 1` atau menambahkan field baru ke token QR.
  - Mengubah limit rate-limiting operator.
- **Pantangan Keras (Never):**
  - Membocorkan `QR_SECRET` ke browser klien atau menyertakannya dalam bundle frontend.
  - Menggunakan pola read-then-write (`SELECT` lalu `UPDATE`) pada proses check-in.
  - Menulis percobaan scan dengan tanda tangan palsu ke tabel database PostgreSQL.
  - Mematikan fallback format lama sebelum broadcast pengumuman pembukaan ulang tiket dikirimkan ke penonton.

---

## Success Criteria

1. **Keamanan Kriptografi:** Tidak ada QR palsu yang dapat lolos verifikasi tanpa mengetahui `QR_SECRET`.
2. **Kinerja & Ketahanan Beban:** Percobaan scan token palsu ditolak dalam waktu < 50ms tanpa menyentuh koneksi database.
3. **Pencegahan Scan Ganda:** 100% percobaan scan ulang pada tiket yang sudah terpakai dideteksi sebagai `ALREADY_CHECKED_IN`.
4. **Kualitas QR Code:** Barcode QR berstempel tanda tangan dapat dipindai dengan cepat (< 1 detik) melalui webcam / kamera smartphone di UI admin [`RSVPView.tsx`](file:///home/indrawardana/Project/invit-app/app/admin/rsvp/_components/RSVPView.tsx).
5. **Transisi Terkendali:** Tombol sakelar di Dasbor Admin [`SystemSettings.tsx`](file:///home/indrawardana/Project/invit-app/app/admin/system/_components/SystemSettings.tsx) dapat menyalakan atau mematikan izin tiket format lama secara instan tanpa perlu redeploy Vercel.
6. **Kualitas Kode:** Seluruh unit test baru dan eksisting lulus 100%, serta lulus `npx tsc --noEmit` dengan 0 error.

---

## Surface Assumptions (Asumsi yang Dibuat)
1. Environment variable `QR_SECRET` akan disetel di `.env.local` untuk development lokal, dan di Project Settings Vercel untuk environment produksi.
2. Generator QR tiket publik dan VIP dijalankan pada browser pengguna saat membuka halaman tiket/undangan; penandatanganan payload dilakukan melalui pemanggilan helper server/SSR atau Server Action/Route sebelum di-render ke `<QRCodeSVG />`.
3. Operator registrasi di pintu masuk teater menggunakan perangkat (HP/Laptop) yang terhubung ke internet dan sudah login ke akun Admin Teater Dekik.

---

## Open Questions
- Apakah ada rincian atau parameter tambahan pada payload QR `v: 1` yang ingin Anda tambahkan sebelum spesifikasi ini disahkan dan kita mulai tahap perencanaan implementasi (Phase 2: Plan)?
