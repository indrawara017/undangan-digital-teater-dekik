# Spesifikasi Optimasi Teater Dekik (invit-app)

Versi 1.0 · 1 Desember 2026 · Disusun dari dokumen user flow

## 1. Tujuan dan Ruang Lingkup

Dokumen ini menetapkan spesifikasi target untuk meningkatkan efisiensi kode, kualitas antarmuka, responsivitas di desktop, tablet, dan mobile, serta kesederhanaan alur pada aplikasi Teater Dekik. Dokumen ini hanya berisi spesifikasi dan kriteria penerimaan, tidak ada perubahan kode yang dilakukan. Cakupannya adalah enam peran pada dokumen user flow: pengunjung umum, pembeli tiket, pembeli merchandise, tamu undangan VIP, admin, dan petugas gate. Perilaku bisnis yang sudah berjalan, yaitu kuota atomik, tanda tangan HMAC pada QR, rate limit, dan pencatatan `scan_logs`, harus tetap sama.

## 2. Prinsip Panduan

Tiga prinsip dipakai sebagai dasar setiap keputusan: satu sumber kebenaran untuk logika yang berulang, mobile-first karena sebagian besar pengunjung dan seluruh petugas gate memakai ponsel, dan setiap langkah pengguna yang tidak menambah nilai dihapus atau digabung. Karena dokumen ini disusun dari flowchart dan bukan dari pembacaan kode langsung, setiap butir spesifikasi perlu diverifikasi terhadap codebase sebelum dikerjakan.

## 3. Spesifikasi Efisiensi Kode

### 3.1 Komponen dan logika bersama

Alur admin memuat banyak modul yang serupa: modal form dengan crop gambar (poster 9:16 untuk pementasan, foto 1:1 untuk merchandise dan anggota), tabel dengan dropdown aksi, dan pemanggilan `POST /api/revalidate` setiap kali data berubah. Spesifikasi untuk bagian ini adalah satu komponen `ImageCropField` dengan prop rasio, satu `AdminDataTable` dengan filter, pencarian, dan slot aksi, satu `AdminFormModal` yang responsif, serta satu helper `mutateAndRevalidate` yang menyimpan data lalu memanggil revalidate dengan tag yang tepat. Targetnya, tidak ada logika crop, tabel, atau revalidate yang ditulis ulang per halaman.

### 3.2 Lapisan API

Endpoint `/api/orders`, `/api/orders/[orderNumber]/proof`, `/api/rsvp`, dan `/api/tickets/checkin` saat ini masing-masing memuat rate limit, validasi, dan otorisasi sendiri. Spesifikasinya adalah pembungkus handler bersama (`withRateLimit`, `withAdminAuth`, `withValidation`) yang memakai skema Zod yang sama dengan form di klien, format respons error seragam berbentuk `{ code, message }` dengan kode status konsisten (400, 401, 403, 404, 409, 429), dan semua konstanta seperti batas 20, 12, 30, dan 120 permintaan per menit, ukuran maksimal 5 MB, serta tipe file yang diizinkan dikumpulkan dalam satu berkas konfigurasi.

### 3.3 Data dan caching

Halaman publik sudah memakai `revalidate = 60` ditambah revalidate on-demand. Spesifikasinya adalah beralih ke tag cache per domain (`events`, `merch`, `members`, `sponsors`, `settings`) agar hanya halaman yang terdampak yang dibangun ulang, membatasi query pada kolom yang benar-benar dipakai UI, menerapkan paginasi sisi server dengan 25 baris per halaman untuk tabel admin (pesanan, tamu, `scan_logs`), dan mengambil pengaturan sistem sekali per request lewat fungsi ter-cache. Indeks database perlu dipastikan ada untuk `orders.order_number`, `orders.payment_status`, `tickets.order_id`, dan `invitations.guest_id`.

### 3.4 Gambar dan aset

Semua gambar publik memakai `next/image` dengan atribut `sizes` yang mengikuti breakpoint dan format WebP atau AVIF. Gambar dikompres di sisi klien sebelum diunggah, dengan sisi terpanjang maksimal 1600 px untuk poster dan bukti transfer serta 1080 px untuk foto produk dan anggota, supaya unggahan tetap cepat di jaringan seluler. Galeri dan direktori anggota memakai lazy loading dengan placeholder blur, dan audio latar undangan baru dimuat setelah sampul dibuka (`preload="none"`).

### 3.5 Ukuran bundle

`QRScannerModal`, `EventsStudioPanel`, pustaka crop, dan pemutar audio dimuat dengan dynamic import agar tidak membebani halaman awal. Komponen tetap menjadi server component, dan `use client` hanya dipakai pada bagian yang interaktif. Dependensi yang tidak terpakai diaudit dan dihapus secara berkala. Targetnya, JavaScript halaman beranda berada di bawah 150 KB gzip.

## 4. Spesifikasi UI

Antarmuka harus konsisten dari satu sumber token. Warna, tipografi, radius, bayangan, dan jarak didefinisikan sekali pada konfigurasi Tailwind, skala tipografi dibatasi paling banyak enam ukuran, dan kontras teks minimal 4,5:1. Status pesanan dan check-in memakai satu komponen `StatusBadge` dengan warna dan ikon tetap (pending kuning, paid hijau, rejected merah, expired abu-abu) sehingga maknanya tidak bergantung pada warna saja.

Setiap daftar dan halaman punya tiga keadaan yang dirancang eksplisit: skeleton saat memuat, empty state dengan tautan tindak lanjut seperti yang sudah ada pada `/events`, dan pesan error yang menjelaskan cara memperbaikinya. Setiap layar hanya memiliki satu tombol aksi utama, semua elemen interaktif punya indikator fokus yang terlihat, dan area sentuh minimal 44×44 px. Animasi dibatasi pada transisi singkat (maksimal 200 ms) serta menghormati `prefers-reduced-motion`, terutama pada sampul undangan.

## 5. Spesifikasi Responsif

| Kelas | Lebar | Breakpoint Tailwind | Pola utama |
| :-- | :-- | :-- | :-- |
| Mobile | 320–639 px | bawaan | Satu kolom, menu drawer, modal layar penuh |
| Tablet | 640–1023 px | `sm`, `md` | Dua kolom, sidebar admin berupa drawer, modal 80% lebar |
| Desktop | ≥ 1024 px | `lg`, `xl` | Sidebar tetap, tiga kolom atau lebih, modal terpusat |

Aturan umum berlaku di semua halaman: tidak ada scroll horizontal mulai dari 320 px, tabel berpindah menjadi kartu di mobile atau di-scroll dalam wadahnya sendiri, gambar memakai aspect ratio tetap untuk mencegah layout shift, tinggi layar penuh memakai `min-h-dvh` dan bukan `100vh` agar tidak terpotong bilah alamat peramban, dan safe-area dihormati pada perangkat berponi.

Pada portal publik, navigasi berupa drawer di mobile dan tablet serta menu horizontal di desktop. Kartu jadwal pementasan tampil satu, dua, dan tiga kolom berurutan dari mobile ke desktop. Linimasa di `/tentang` menempatkan poster di atas teks pada mobile dan di sisi kiri pada tablet ke atas. Direktori keturunan memakai grid 2, 3, 4, dan 5 kolom dengan filter angkatan berupa chip yang dapat digeser.

Pada checkout, ringkasan pesanan menjadi panel lengket di sisi kanan desktop dan bar lengket di bawah pada mobile yang menampilkan total beserta tombol lanjut. Form berupa satu kolom di mobile dan dua kolom di desktop. Pada halaman pesanan, QR E-Tiket tampil di tengah dengan latar putih dan ukuran minimal 240 px agar mudah dipindai, dengan tombol simpan gambar di bawahnya.

Pada merchandise, grid produk berisi 2 kolom di mobile, 3 di tablet, dan 4 di desktop. Galeri detail produk dapat digeser (swipe) di mobile dan memakai thumbnail samping di desktop, dengan tombol pesan via WhatsApp yang lengket di bagian bawah layar mobile.

Undangan digital dirancang mobile-first. Di tablet dan desktop, konten dibatasi pada lebar sekitar 480 px di tengah layar seperti kartu, sehingga poster 9:16 dan tata letak tidak melar.

Pada admin, sidebar menjadi drawer di mobile dan tablet. Modal tiga kolom untuk merchandise berubah menjadi langkah bertab di mobile, dan tabel berubah menjadi kartu dengan aksi utama yang terlihat langsung. Pada scanner, tampilan kamera memenuhi layar, hasil pindai menutupi layar dengan warna hijau, kuning, atau merah beserta nama tamu berukuran besar, orientasi landscape didukung, dan input kode manual diletakkan di bawah agar terjangkau ibu jari.

## 6. Spesifikasi Penyederhanaan Alur

Untuk pembeli tiket, pemilihan kategori dan pengisian data digabung dalam satu halaman bertahap tanpa pindah rute. Pembeli dapat menyalin data pemesan ke nama peserta tiket pertama dengan satu centang, dan draf form disimpan sementara di `sessionStorage`. Setelah pesanan dibuat, halaman pesanan langsung menampilkan instruksi pembayaran dengan tombol salin nomor rekening dan unggah bukti satu langkah, yaitu file yang dipilih langsung terunggah dengan pratinjau. Nomor pesanan terakhir disimpan di perangkat sehingga `/orders` dapat menampilkannya tanpa mengetik ulang, dan status diperbarui otomatis lewat polling ringan setiap 15 sampai 30 detik selama tab aktif.

Untuk pembeli merchandise, opsi varian pertama yang tersedia dipilih secara bawaan, total harga langsung diperbarui saat varian atau jumlah berubah, dan pesan WhatsApp sudah memuat seluruh rincian pesanan. Untuk tamu undangan, RSVP cukup satu ketukan dengan hasil yang langsung terlihat, dan kartu QR VIP tampil tanpa perlu scroll setelah tamu memilih hadir.

Untuk admin, dashboard menonjolkan antrean tindakan seperti pesanan yang menunggu verifikasi dan tamu yang belum RSVP. Verifikasi pesanan dilakukan dalam satu panel dengan bukti transfer di samping tombol konfirmasi dan tolak, disertai pintasan keyboard di desktop. Menu sidebar dikelompokkan menjadi Pementasan, Penjualan, Undangan, Konten, dan Sistem, dan distribusi undangan mendukung aksi massal.

Untuk petugas gate, pemindaian dapat dilakukan berulang tanpa menutup modal. Hasil pindai hilang otomatis setelah 2 sampai 3 detik dan kamera langsung siap untuk pindai berikutnya. Setiap status penolakan (`ALREADY_CHECKED_IN`, `EVENT_MISMATCH`, `INVALID_SIGNATURE`, `NOT_FOUND`) ditampilkan dengan bahasa awam dan tindakan yang disarankan.

## 7. Tahapan Pelaksanaan

| Fase | Fokus | Keluaran |
| :-- | :-- | :-- |
| 1. Fondasi | Token desain, komponen bersama, pembungkus API, audit bundle, indeks database | Pustaka komponen dan helper yang dipakai semua halaman |
| 2. Portal publik | Responsif dan UI untuk beranda, events, checkout, orders, merchandise, undangan | Alur pembeli dan tamu yang sederhana di semua ukuran layar |
| 3. Admin dan gate | Tabel ke kartu, modal responsif, dashboard antrean, scanner layar penuh | Operasional admin dan petugas yang cepat di tablet dan ponsel |
| 4. Verifikasi | Uji lintas perangkat, pengukuran performa, uji regresi | Laporan hasil terhadap kriteria penerimaan |

## 8. Kriteria Penerimaan

Performa diukur pada profil 4G dengan skor Lighthouse mobile minimal 90 untuk Performance dan 95 untuk Accessibility, LCP maksimal 2,5 detik, CLS maksimal 0,1, dan INP maksimal 200 ms. Tampilan diuji pada lebar 320, 375, 768, 1024, dan 1440 px tanpa scroll horizontal, di iOS Safari, Chrome Android, serta Chrome dan Firefox desktop. Dari halaman detail pementasan sampai instruksi pembayaran, pembeli melewati paling banyak tiga layar, dan check-in selesai dalam 2 detik dari pindai sampai hasil pada jaringan normal. Perilaku kuota atomik, verifikasi HMAC, rate limit, dan `scan_logs` harus lolos uji regresi tanpa perubahan.

## 9. Catatan

Angka target pada dokumen ini adalah usulan awal dan perlu divalidasi dengan pengukuran baseline sebelum Fase 1 dimulai. Butir yang bergantung pada kondisi kode saat ini, seperti indeks database yang sudah ada atau komponen yang sudah dipakai bersama, perlu dicek ulang terhadap repositori.

# Bagian II. Spesifikasi Implementasi untuk Agent

Bagian ini adalah instruksi kerja bagi agent yang akan mengimplementasikan Bagian 3 sampai 6 pada repositori `invit-app`. Agent membaca dokumen ini secara utuh sebelum memulai dan mengerjakan paket kerja sesuai urutan.

## 10. Peran dan Aturan Kerja

Agent bertugas melakukan refaktor, perbaikan UI, penyesuaian responsif, dan penyederhanaan alur tanpa mengubah perilaku bisnis. Dokumen ini disusun dari flowchart, sehingga bila kode berbeda dari asumsi di sini, kodelah yang benar dan agent mencatat selisihnya di laporan.

Logika berikut tidak boleh berubah perilakunya: RPC `decrease_quota_atomic`, `restore_tier_quota`, dan `restore_quota`, verifikasi HMAC-SHA256 lewat `verifyTicketPayload`, update atomik check-in pada `tickets` dan `invitations`, seluruh rate limit, pencatatan `scan_logs`, `verifyAdminAccess`, serta header `X-Robots-Tag` di `proxy.ts`. Refaktor hanya boleh memindahkan atau membungkus logika ini, bukan menulis ulang.

Setiap paket kerja dikerjakan pada branch sendiri dengan commit kecil yang masing-masing lolos lint, type check, dan build. Agent tidak menambah dependensi baru kecuali ada alasan tertulis di laporan, dan tidak mengubah skema database, RPC, atau variabel lingkungan. Indeks database ditulis sebagai berkas migrasi SQL terpisah untuk ditinjau manusia dan tidak dijalankan ke database produksi. Teks antarmuka tetap berbahasa Indonesia, sedangkan nama berkas dan identifier memakai bahasa Inggris.

Agent berhenti dan bertanya kepada pemilik repositori bila perubahan menyentuh logika pembayaran, kuota, atau QR di luar pembungkusan, bila butuh migrasi yang merusak data, atau bila dua butir spesifikasi saling bertentangan.

## 11. Langkah Awal: Audit dan Baseline

Sebelum mengubah kode, agent menjalankan install, lint, type check, dan build, lalu mencatat hasilnya. Agent kemudian mengukur Lighthouse mobile untuk `/`, `/events`, `/events/[slug]/checkout`, `/orders/[orderNumber]`, `/merchandise`, dan `/undangan/[slug]`, serta ukuran JavaScript dari output build. Agent juga menginventarisasi komponen yang duplikat (modal form, crop gambar, tabel), semua pemanggilan `/api/revalidate`, rute API beserta rate limit dan validasinya masing-masing, gambar yang belum memakai `next/image`, dan elemen berlebar tetap yang menyebabkan scroll horizontal pada 320 px. Hasilnya disimpan di `docs/optimization/baseline.md`. Langkah ini tidak mengubah kode aplikasi.

## 12. Paket Kerja

| Paket | Fokus | Bergantung pada |
| :-- | :-- | :-- |
| WP1 | Token desain dan komponen UI dasar | Baseline |
| WP2 | Pembungkus API dan konfigurasi | Baseline |
| WP3 | Data, caching, dan indeks | WP2 |
| WP4 | Komponen admin bersama | WP1, WP3 |
| WP5 | Gambar dan bundle | WP4 |
| WP6 | Responsif portal publik dan pembeli | WP1, WP5 |
| WP7 | Penyederhanaan alur pembeli dan tamu | WP2, WP6 |
| WP8 | Admin dan gate | WP4, WP7 |

### WP1. Token desain dan komponen UI dasar

Definisikan warna, tipografi (maksimal enam ukuran), radius, bayangan, dan jarak sebagai token pada konfigurasi Tailwind atau CSS global, lalu buat komponen `StatusBadge`, `EmptyState`, `Skeleton`, dan `PageContainer`. Pada `StatusBadge`, status pending, paid, rejected, dan expired masing-masing memiliki warna dan ikon tetap. Paket ini selesai bila tidak ada warna status yang ditulis langsung di luar token dan `StatusBadge` dipakai pada halaman pesanan, admin pesanan, dan hasil scanner.

### WP2. Pembungkus API dan konfigurasi

Buat `withRateLimit`, `withAdminAuth`, dan `withValidation` pada folder `lib/api/`, kumpulkan seluruh konstanta batas (20, 12, 30, dan 120 per menit, 5 MB, tipe file) pada satu berkas `lib/config/limits.ts`, dan seragamkan error menjadi `{ code, message }` dengan status 400, 401, 403, 404, 409, atau 429. Migrasikan satu endpoint per commit dengan urutan `/api/rsvp`, `/api/orders`, `/api/orders/[orderNumber]/proof`, lalu `/api/tickets/checkin` sebagai yang terakhir karena paling sensitif. Paket ini selesai bila kode status dan makna setiap respons sama seperti sebelumnya dan seluruh klien yang membaca format error lama sudah disesuaikan atau dibuat kompatibel.

### WP3. Data, caching, dan indeks

Terapkan tag cache per domain (`events`, `merch`, `members`, `sponsors`, `settings`), buat helper `mutateAndRevalidate` yang menyimpan data lalu me-revalidate tag terkait, ganti `select('*')` pada daftar dengan kolom yang dipakai, terapkan paginasi sisi server 25 baris untuk tabel pesanan, tamu, dan `scan_logs`, dan tulis migrasi SQL untuk indeks `orders.order_number`, `orders.payment_status`, `tickets.order_id`, dan `invitations.guest_id` bila belum ada. Paket ini selesai bila perubahan dari admin muncul pada halaman publik terkait setelah satu kali revalidate dan tidak ada query daftar yang mengambil semua kolom.

### WP4. Komponen admin bersama

Buat `ImageCropField` (prop rasio), `AdminDataTable` (filter, pencarian, slot aksi), dan `AdminFormModal` yang responsif, lalu ganti implementasi lama modul demi modul dengan urutan anggota, sponsor, merchandise, dan pementasan. Hasil crop 9:16 dan 1:1 harus identik dengan sebelumnya. Paket ini selesai bila tidak ada logika crop, tabel, atau modal duplikat di modul admin.

### WP5. Gambar dan bundle

Ganti `<img>` publik dengan `next/image` lengkap dengan `sizes` dan placeholder blur pada galeri dan direktori anggota, kompres gambar di klien sebelum unggah (1600 px untuk poster dan bukti transfer, 1080 px untuk foto produk dan anggota), dan muat `QRScannerModal`, `EventsStudioPanel`, pustaka crop, serta pemutar audio dengan dynamic import. Audio undangan memakai `preload="none"` dan baru dimuat setelah sampul dibuka. Paket ini selesai bila JavaScript beranda di bawah 150 KB gzip, atau bila lebih, selisih terhadap baseline dan alasannya dicatat.

### WP6. Responsif portal publik dan pembeli

Terapkan pola Bagian 5 pada beranda, `/events`, `/tentang`, `/keturunan`, `/galeri`, `/faq`, checkout (ringkasan lengket di desktop, bar total lengket di mobile), halaman pesanan (QR minimal 240 px berlatar putih), merchandise (grid 2, 3, dan 4 kolom dengan tombol WhatsApp lengket di mobile), dan undangan (lebar maksimal sekitar 480 px di tablet dan desktop). Gunakan `min-h-dvh`, aspect ratio tetap, dan safe-area. Paket ini selesai bila tidak ada scroll horizontal pada 320, 375, 768, 1024, dan 1440 px.

### WP7. Penyederhanaan alur pembeli dan tamu

Ubah checkout menjadi alur bertahap dalam satu halaman dengan centang untuk menyalin data pemesan ke peserta pertama dan draf form di `sessionStorage`. Buat unggah bukti menjadi satu langkah dengan pratinjau dan tombol salin nomor rekening, simpan nomor pesanan terakhir di perangkat agar `/orders` dapat menampilkannya, perbarui status lewat polling 15 sampai 30 detik hanya saat tab terlihat dan pesanan masih pending, dan jadikan RSVP satu ketukan dengan QR VIP langsung terlihat. Kontrak `POST /api/orders` dan `POST /api/rsvp` tidak berubah, dan penyimpanan di perangkat hanya berisi nomor pesanan, bukan data pribadi lain. Paket ini selesai bila jalur dari detail pementasan sampai instruksi pembayaran maksimal tiga layar.

### WP8. Admin dan gate

Ubah sidebar menjadi drawer di mobile dan tablet, kelompokkan menu menjadi Pementasan, Penjualan, Undangan, Konten, dan Sistem, ubah tabel menjadi kartu di mobile, jadikan modal merchandise bertahap di mobile, tampilkan antrean tindakan pada dashboard, dan buat panel verifikasi pesanan dengan bukti transfer di samping tombol konfirmasi dan tolak. Untuk scanner, buat tampilan layar penuh yang mendukung landscape, pemindaian berulang tanpa menutup modal, hasil berwarna dengan nama besar yang hilang sendiri setelah 2 sampai 3 detik, dan pesan status yang mudah dipahami untuk `ALREADY_CHECKED_IN`, `EVENT_MISMATCH`, `INVALID_SIGNATURE`, dan `NOT_FOUND`. Kontrak `/api/tickets/checkin` tidak berubah. Paket ini selesai bila seluruh halaman admin dapat dipakai nyaman pada 375 px dan 768 px.

## 13. Verifikasi dan Definisi Selesai

Setiap paket kerja harus lolos lint, type check, dan build, diuji manual pada lebar 320, 375, 768, 1024, dan 1440 px, serta dibandingkan dengan baseline Lighthouse. Jalur kritis diuji ulang setiap selesai paket yang menyentuhnya: pesanan berbayar dari checkout, unggah bukti, konfirmasi admin, sampai E-Tiket muncul; tiket gratis yang langsung berstatus paid; penolakan pesanan yang mengembalikan kuota; pemindaian tiket publik yang valid, ganda, salah event, dan bertanda tangan palsu; serta RSVP dan pemindaian tamu VIP. Bila repositori memiliki tes otomatis, agent menjalankannya dan menambahkan tes untuk pembungkus API dan helper baru. Seluruh pekerjaan dinyatakan selesai bila kriteria pada Bagian 8 terpenuhi dan tidak ada regresi pada perilaku yang dilindungi di Bagian 10.

## 14. Format Laporan

Setelah tiap paket kerja, agent menulis ringkasan pendek dalam bentuk paragraf yang memuat berkas utama yang diubah, selisih antara asumsi dokumen dan kode sebenarnya, hasil verifikasi beserta perbandingan baseline, dan hal yang ditunda beserta alasannya.
