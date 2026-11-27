# Spesifikasi Sistem & Analisis Pengembangan: Undangan Digital & Portal Teater Dekik

Dokumen ini merupakan spesifikasi komprehensif (*Living Master Specification*) dan analisis status pengembangan terkini (*Current State Analysis*) untuk seluruh platform **Teater Dekik** (Aplikasi Undangan Digital VIP, Portal Publik, Sistem Penjualan E-Tiket, Toko Merchandise, dan Dasbor Administrasi Terpadu).

---

## 1. Capability Map (Peta Kemampuan Sistem)

Platform ini mengintegrasikan lima modul kapabilitas utama yang saling terhubung:

| Module ID | Kapabilitas / Modul | Tanggung Jawab Utama | Dependensi | Status Pengembangan |
|---|---|---|---|---|
| `core-infra` | **Fondasi & Infrastruktur** | Supabase DB (PostgreSQL), Supabase Auth, Storage bucket `assets`, RLS, Stored Procedures kuota atomik, konfigurasi global (`config.json`, `history.json`). | — | **Selesai (Stabil)** |
| `guest-invitation` | **Undangan Tamu VIP (Magic Link)** | Rute `/undangan/[slug]`, animasi buka amplop (Framer Motion), sapaan personal dinamis, pemutar audio panggung, RSVP tamu, e-tiket VIP dengan QR Code unik. | `core-infra` | **Selesai (Stabil)** |
| `public-storefront` | **Portal Publik & Storefront** | Beranda (`/`), katalog & detail pementasan (`/events/[slug]`), galeri dokumentasi pentas (`/galeri`), profil teater & linimasa (`/tentang`), FAQ (`/faq`), katalog merchandise (`/merchandise/[slug]`). | `core-infra` | **Selesai (Stabil)** |
| `ticketing-order` | **Sistem E-Tiket & Checkout Publik** | Alur checkout tiket (`/events/[slug]/checkout`), pembuatan order ID (`ORD-YYMM-XXXX`), pengurangan kuota atomik (`decrease_quota_atomic`), halaman status bayar & upload bukti transfer (`/orders/[orderNumber]`), penerbitan e-tiket ber-QR Code (`TIK-DEKIK-XXXXX`). | `core-infra`, `public-storefront` | **Selesai (Stabil)** |
| `admin-dashboard` | **Dasbor Manajemen Admin** | Proteksi sesi rute `/admin`, manajemen pementasan (`events`), tiket (`tickets`), pesanan (`orders`), merchandise (`merchandise`), tamu VIP (`guests`), aset visual & audio (`design`), broadcast WhatsApp (`distribution`), check-in & QR scanner buku tamu (`rsvp`), master cast & crew (`anggota`), konfigurasi sistem (`system`). | `core-infra`, `ticketing-order`, `guest-invitation` | **Selesai (Stabil & Modular)** |

---

## 2. Objective (Tujuan Sistem)

Membangun platform ekosistem digital terpadu untuk Komunitas Seni Pementasan **Teater Dekik** yang melayani dua kelompok pengguna:

1. **Pengguna Publik & Tamu Undangan:**
   - Menyuguhkan pengalaman visual puitis, minimalis, dan elegan untuk tamu kehormatan/alumni yang mengakses undangan digital melalui tautan personal (*Magic Link*).
   - Memfasilitasi pengunjung umum untuk mengeksplorasi karya pertunjukan, memesan dan membeli e-tiket secara mandiri tanpa pihak ketiga, memantau pembayaran, serta membeli official merchandise teater.
2. **Pengelola / Pengurus Komunitas (Admin):**
   - Menyediakan dasbor operasional satu pintu yang mobile-first untuk mengelola seluruh siklus pertunjukan: dari pengunggahan materi visual, kuota tiket, verifikasi pembayaran manual, broadcast undangan WhatsApp instan, hingga scanner tiket di pintu masuk venue pertunjukan.

---

## 3. Tech Stack & Environment

- **Frontend Framework:** Next.js 16.2.10 (App Router, Turbopack, React 19.2.4).
- **Styling & Design System:** Tailwind CSS v4 (`@tailwindcss/postcss`), Radix UI Slot, Lucide React (ikonografi).
- **Animasi & Interaktivitas:** Framer Motion v12.42.2.
- **Backend-as-a-Service (BaaS):** Supabase (PostgreSQL 15+, Storage Bucket `assets`, Supabase Auth).
- **Penanganan QR Code:** `qrcode.react` (Render SVG tiket) dan `html5-qrcode` (Scanner kamera check-in).
- **Test Framework:** Vitest v4.1.11, `@testing-library/react`, `@testing-library/jest-dom`, JSDOM.
- **Bahasa & Compiler:** TypeScript 5 (Strict Mode).

---

## 4. Commands

Berikut perintah standar yang dapat dieksekusi secara langsung:

```bash
# Menjalankan server pengembangan (Turbopack)
npm run dev

# Membangun aplikasi untuk produksi
npm run build

# Menjalankan server produksi
npm run start

# Menjalankan rangkaian unit & integration test
npm test

# Menjalankan test dengan laporan cakupan (coverage)
npm run coverage

# Pemeriksaan tipe data statis (TypeScript Typecheck)
npx tsc --noEmit

# Analisis kualitas kode (ESLint)
npm run lint
```

---

## 5. Project Structure

Struktur direktori mengikuti konvensi Next.js 16 App Router dengan pemisahan Route Groups:

```text
invit-app/
├── app/
│   ├── (public)/                     # Route Group Portal Publik
│   │   ├── _components/              # Komponen internal beranda (HomeClient, dll)
│   │   ├── events/                   # Katalog pentas (/events)
│   │   │   └── [slug]/               # Detail event & sinopsis (/events/[slug])
│   │   │       ├── _components/      # Komponen detail event
│   │   │       └── checkout/         # Form pemesanan tiket (/checkout)
│   │   ├── faq/                      # Halaman FAQ (/faq)
│   │   ├── galeri/                   # Galeri dokumentasi foto pementasan (/galeri)
│   │   ├── merchandise/              # Katalog & detail produk merchandise
│   │   │   └── [slug]/               # Detail produk & order via WhatsApp
│   │   ├── orders/                   # Status pesanan & E-Tiket penonton
│   │   │   └── [orderNumber]/        # Upload bukti transfer & tiket QR (/orders/[orderNumber])
│   │   ├── tentang/                  # Profil teater, linimasa sejarah, & anggota
│   │   ├── layout.tsx                # Layout publik (PublicNavbar & PublicFooter)
│   │   └── page.tsx                  # Landing page utama
│   │
│   ├── undangan/                     # Modul Undangan Digital Magic Link
│   │   └── [slug]/                   # Halaman undangan personal tamu
│   │       ├── _components/          # Hero (Amplop), Synopsis, Cast, Ticket, RSVP, Audio
│   │       └── page.tsx              # Server Component resolver data tamu/event
│   │
│   ├── admin/                        # Dasbor Admin (Protected by Supabase Auth)
│   │   ├── layout.tsx                # Guard sesi auth & layout container navbar melayang
│   │   ├── page.tsx                  # Redirect otomatis ke /admin/guests
│   │   ├── events/                   # Manajemen pementasan
│   │   ├── tickets/                  # Manajemen kategori kuota & harga tiket
│   │   ├── orders/                   # Verifikasi pesanan & bukti pembayaran
│   │   ├── merchandise/              # Manajemen produk & varian merchandise
│   │   ├── guests/                   # Manajemen tamu undangan & slug personal
│   │   ├── design/                   # Manajemen aset visual (poster, background, sponsor)
│   │   ├── distribution/             # Broadcast pesan WhatsApp & tautan undangan
│   │   ├── rsvp/                     # Monitoring RSVP & QR scanner check-in pintu masuk
│   │   ├── anggota/                  # Manajemen master cast, crew, dan anggota
│   │   ├── system/                   # Konfigurasi sistem, rekening, linimasa sejarah
│   │   └── config/                   # Fallback konfigurasi global
│   │
│   ├── login/                        # Autentikasi Admin (LoginForm -> Supabase Auth)
│   ├── register/                     # Pendaftaran admin baru (terbatas)
│   ├── components/                   # Komponen Reusable Global
│   │   ├── public/                   # PublicNavbar (bebas tombol admin), PublicFooter
│   │   ├── ui/                       # Button, Card, Input primitive
│   │   ├── FloatingAudioPlayer.tsx   # Pemutar lagu pengiring melayang
│   │   ├── QRScannerModal.tsx        # Modal scanner barcode kamera (html5-qrcode)
│   │   ├── CustomSelect.tsx          # Dropdown kustom bebas tumpang tindih
│   │   ├── Loader.tsx                # Indikator loading full screen & inline
│   │   └── Toast.tsx                 # Notifikasi toast pop-up
│   ├── globals.css                   # Tailwind v4 import & token gaya teater
│   ├── layout.tsx                    # Root layout (Font Cinzel, Plus Jakarta Sans, Geist)
│   └── not-found.tsx                 # Halaman 404 kustom bernuansa teater
│
├── lib/                              # Modul Utility & Business Logic
│   ├── assets.ts                     # URL resolver terpusat untuk Supabase Storage
│   ├── config.ts                     # Tipe data & pengambil konfigurasi global
│   ├── merchandise.ts                # Formatting harga & normalisasi galeri gambar
│   ├── public-events.ts              # Logika urutan pementasan (upcoming, active, ready to order)
│   ├── supabase.ts                   # Inisialisasi client Supabase
│   └── utils.ts                      # Penggabung class Tailwind (cn = clsx + twMerge)
│
├── tasks/                            # Tracking implementasi task (plan.md, todo.md)
├── schema.sql                        # Skema database terpadu & stored procedures PostgreSQL
└── package.json                      # Konfigurasi dependensi & npm scripts
```

---

## 6. Arsitektur Data & Basis Data (Supabase PostgreSQL)

Sistem menggunakan 8 tabel inti dengan Row Level Security (RLS) serta Stored Procedures untuk integritas transaksi:

```mermaid
erDiagram
    EVENTS ||--o{ INVITATIONS : "dimiliki"
    GUESTS ||--o{ INVITATIONS : "menerima"
    EVENTS ||--o{ TICKET_TIERS : "memiliki kuota"
    EVENTS ||--o{ ORDERS : "dipesan pada"
    TICKET_TIERS ||--o{ TICKETS : "dikategorikan"
    ORDERS ||--o{ TICKETS : "menerbitkan"
    EVENTS ||--o{ MERCHANDISE : "terkait (opsional)"

    EVENTS {
        uuid id PK
        text title
        text creator
        text date
        text location
        text gmaps_url
        text description
        boolean is_audio_enabled
        text audio_url
    }

    GUESTS {
        uuid id PK
        text name
        text slug UK
        text category
        text whatsapp
        text ai_message
    }

    INVITATIONS {
        uuid id PK
        uuid guest_id FK
        uuid event_id FK
        text rsvp_status
        boolean checked_in
        timestamp checked_in_at
    }

    TICKET_TIERS {
        uuid id PK
        uuid event_id FK
        text name
        integer price
        integer quota
        integer available_quota
        integer max_per_order
        boolean is_active
    }

    ORDERS {
        uuid id PK
        text order_number UK
        uuid event_id FK
        text buyer_name
        text buyer_phone
        text buyer_email
        integer total_amount
        text payment_status
        text payment_proof_url
        timestamp expires_at
    }

    TICKETS {
        uuid id PK
        uuid order_id FK
        uuid ticket_tier_id FK
        text ticket_code UK
        text qr_code_hash UK
        text attendee_name
        boolean is_checked_in
    }

    MEMBERS {
        uuid id PK
        text name
        text position
        text photo_url
        text bio
    }

    MERCHANDISE {
        uuid id PK
        text name
        text slug
        integer price
        integer stock
        text category
        text image_url
        jsonb variants
        boolean is_active
    }
```

### Stored Procedures & Logika Kritis:
1. **`decrease_quota_atomic(p_tier_id, p_quantity)`**: Mencegah *race condition* dan *overselling* saat pembeli checkout bersamaan melalui kunci baris `FOR UPDATE`.
2. **`restore_quota(p_order_id)`**: Mengembalikan sisa kuota ke `ticket_tiers` apabila pesanan dibatalkan atau kedaluwarsa.
3. **`expire_pending_orders()`**: Memindai pesanan berstatus `pending` yang melewati `expires_at`, mengembalikan kuota tiket secara atomik, dan mengubah status menjadi `expired`.

---

## 7. Standar Kode & Konvensi Arsitektur (Code Style)

1. **Pola Pemisahan Smart & Dumb Components (Wajib di Panel Admin):**
   - File `page.tsx` bertindak sebagai *Smart Container* (pengelola state, pemanggil Supabase SDK, validasi, dan alur data).
   - Folder `_components/` menampung *Dumb Presentational Components* (`[fitur]-toolbar.tsx`, `[fitur]-list.tsx`, `[fitur]-modal.tsx`) yang hanya menerima props dan memicu callback aksi (`onEdit`, `onDelete`).
2. **Penyimpanan Aset Terstandarisasi (`lib/assets.ts`):**
   - Seluruh aset event merujuk pada direktori konsisten di Supabase Storage (`assets/{eventId}/design.jpg`, `background.jpg`, `ticket.jpg`, `music.mp3`, `sponsors/`). Komponen tidak boleh melakukan hardcode URL storage secara manual.
3. **Pemisahan Client vs Server Components di Next.js 16:**
   - Halaman publik memanfaatkan SSR untuk metadata SEO dinamis (`generateMetadata`) dan mendelegasikan interaktivitas visual ke Client Component dengan direktif `'use client'`.
4. **Contoh Pola Komponen Admin Standar:**

```tsx
// app/admin/events/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { EventsToolbar, EventsList, EventsAdd } from './_components';

export default function EventsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    supabase.from('events').select('*').order('date', { ascending: true })
      .then(({ data }) => setEvents(data || []));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <EventsToolbar onAdd={() => setIsModalOpen(true)} />
      <EventsList data={events} />
      <EventsAdd isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
```

---

## 8. Strategi Pengujian (Testing Strategy)

- **Test Runner:** Vitest v4.1.11 dengan lingkungan `jsdom`.
- **Lokasi Tes:** Berdampingan dengan modul terkait (`*.test.ts` / `*.test.tsx`) atau di dalam folder komponen:
  - `lib/merchandise.test.ts` — Kalkulasi harga dan normalisasi galeri aset.
  - `lib/public-events.test.ts` — Logika pemilahan dan prioritas acara publik.
  - `app/components/public/PublicNavbar.test.tsx` — Verifikasi tautan publik & proteksi isolasi tombol admin.
  - `app/admin/components/Login.test.tsx` — Pengujian autentikasi form login.
- **Kebijakan Eksekusi:**
  - Setiap perubahan wajib lulus `npm test` dan `npx tsc --noEmit` dengan 0 error.
  - Tidak diperkenankan menghapus atau menonaktifkan test yang gagal tanpa persetujuan eksplisit.

---

## 9. Batasan Operasional (Boundaries)

- **Selalu Dilakukan (Always):**
  - Jalankan `npx tsc --noEmit` dan `npm test` sebelum menganggap tugas selesai.
  - Gunakan helper `lib/assets.ts` untuk seluruh penautan URL aset Supabase.
  - Pertahankan arsitektur Smart & Dumb components di modul admin.
  - Jaga tampilan antarmuka tetap adaptif pada resolusi seluler (mobile-first).
- **Konfirmasi Terlebih Dahulu (Ask First):**
  - Mengubah skema database di `schema.sql` (menambah kolom baru, migrasi tipe data, atau mengubah RLS).
  - Menambah dependensi npm eksternal baru.
  - Mengubah konfigurasi otentikasi login admin dan perutean layout.
- **Pantangan Keras (Never):**
  - Mengunggah / membocorkan kunci rahasia (*service role key* Supabase, token API) ke dalam repositori git.
  - Menampilkan kembali tombol link masuk Admin di navigasi publik (`PublicNavbar`).
  - Melewati (*bypass*) fungsi stored procedure atomik saat mengelola kuota tiket pesanan.

---

## 10. Analisis Status Pengembangan Terkini (Current State & Gap Analysis)

Berdasarkan penelusuran menyeluruh pada kode sumber repositori, berikut adalah audit capaian fitur saat ini:

### A. Fitur yang Sudah Terimplementasi Penuh & Berfungsi Baik:
1. **Navigasi & Publik Storefront:**
   - Beranda publik terintegrasi penuh dengan data event aktif, merchandise unggulan, sponsor carousel, dan navigasi terpisah dari akses admin.
   - Halaman detail pementasan publik (`/events/[slug]`) dengan sinopsis, peta lokasi, dan tombol menuju alur pembelian tiket.
   - Katalog merchandise resmi (`/merchandise` dan `/merchandise/[slug]`) dengan dukungan multi-gambar galeri, varian ukuran/warna, dan pemesanan terformat via WhatsApp.
2. **Sistem Undangan Tamu VIP:**
   - Animasi buka amplop otomatis, pemutar musik terapung, personalisasi nama & kategori tamu, formulir konfirmasi RSVP real-time, dan render QR code VIP.
3. **Ticketing & Checkout:**
   - Pemilihan jumlah tiket dengan batas kuota tier, input nama pemegang tiket (*attendee names*), pembuatan kode pesanan otomatis, penyimpanan ke tabel `orders` & `tickets`, dan halaman status pesanan (`/orders/[orderNumber]`) dengan upload bukti pembayaran.
4. **Dasbor Administrasi Komprehensif:**
   - 10 sub-modul admin lengkap (`events`, `tickets`, `orders`, `merchandise`, `guests`, `design`, `distribution`, `rsvp`, `anggota`, `system`) dengan pola arsitektur seragam.
   - Pemindai tiket QR Code interaktif menggunakan kamera via `html5-qrcode`.
   - Modul broadcast undangan WhatsApp dengan format teks yang dipersonalisasi.

### B. Area yang Memerlukan Perhatian / Potensi Pengembangan Lanjutan:
1. **Otomatisasi Cron Job untuk Pembatalan Pesanan Kedaluwarsa:**
   - Fungsi PostgreSQL `expire_pending_orders()` sudah siap dan teruji di `schema.sql`, namun belum ada trigger otomatis berkala (seperti Supabase pg_cron atau Next.js Cron endpoint) untuk memanggil fungsi tersebut secara otomatis tanpa intervensi tombol manual di `/admin/system`.
2. **Payment Gateway Otomatis (Opsional):**
   - Saat ini sistem menggunakan metode transfer manual dengan verifikasi bukti transfer oleh admin. Jika volume transaksi meningkat di masa mendatang, integrasi payment gateway (Midtrans / Xendit) dapat direncanakan.
3. **Penyelarasan Dokumentasi README:**
   - File `README.md` utama masih mencantumkan dependensi Next.js 15 dan belum memuat dokumentasi modul merchandise serta ticketing baru. Dokumen `SPEC.md` ini menjadi acuan mutakhir yang memperbarui gambaran sistem secara presisi.

---

## 11. Success Criteria (Kriteria Keberhasilan Dokumen)

1. Dokumen menyajikan arsitektur lengkap sistem Teater Dekik yang mencakup modul publik, undangan personal, ticketing, toko merchandise, dan panel admin.
2. Seluruh dependensi, skrip eksekusi, struktur folder, konvensi kode, arsitektur basis data, dan batas operasional terdokumentasikan tanpa ambiguitas.
3. Rangkaian pengujian Vitest dan validasi statis TypeScript terbukti hijau (22 tests lulus, 0 errors).
4. Dokumen tersimpan di root proyek sebagai `SPEC.md` untuk menjadi acuan bersama sebelum inisiatif fitur berikutnya dimulai.

---

## 12. Open Questions (Pertanyaan Terbuka untuk Pengguna)

1. **Jadwal Eksekusi Kedaluwarsa Pesanan:** Apakah Anda ingin kita menyiapkan API Route handler (`/api/cron/expire-orders`) agar fungsi pembersihan order kedaluwarsa `expire_pending_orders()` dapat dipicu otomatis oleh layanan penjadwal eksternal (misal: Vercel Cron / GitHub Actions)?
2. **Pembaruan Dokumen README.md:** Apakah Anda menghendaki `README.md` utama diperbarui agar selaras dengan spesifikasi komprehensif pada dokumen ini?
3. **Persetujuan Spesifikasi:** Apakah Anda menyetujui dokumen analisis dan spesifikasi ini, atau ada bagian arsitektur/fitur tertentu yang ingin disesuaikan sebelum kita melanjutkan ke tahap berikutnya?
