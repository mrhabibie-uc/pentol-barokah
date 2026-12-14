# Pentol Barokah

Aplikasi web (PWA) untuk usaha pentol keliling ayah saya. Pembeli bisa melihat kapan rombong sampai di titik mangkal, diingatkan saat rombong mendekat, pesan duluan, dan mengumpulkan stempel. Setiap 10 stempel jadi voucher 1 porsi gratis. Penjual membuka jualan sambil berbagi lokasi, memberi stempel dengan scan kartu, menyiapkan pre-order per titik, dan melihat rekap serta saran jumlah masak untuk besok.

Proyek capstone mata kuliah Digital Entrepreneurship Product Development, Universitas Ciputra Online Learning.
Dibuat oleh Miftahur Rohman Habibie.

- Aplikasi: https://pentolbarokah.tech
- Panduan pengguna: [PANDUAN.md](PANDUAN.md)

## Fitur

| User story | Pembeli | Penjual |
|---|---|---|
| US001 Masuk | Nama dan nomor WhatsApp, tanpa password dan tanpa kode | Email dan password |
| US002 Buka jualan | | Atur titik mangkal, menu, harga, ketersediaan, WhatsApp, dan QRIS. Buka Jualan mengirim posisi HP. QR Rombong untuk dicetak |
| US003 Posisi rombong | Beranda dengan perkiraan waktu sampai di titik, peta, dan jadwal hari ini | |
| US004 Beri stempel | QR kartu di HP | Scan kartu beruntun atau ketik nomor HP, tombol Pakai Voucher, Kalkulator Harga (tidak wajib) |
| US005 Pengingat | Lonceng titik favorit, notifikasi saat rombong mendekat dan saat pesanan siap | |
| US006 Stempel dan voucher | Kartu Stempel dengan riwayat, voucher berlaku 30 hari | Pre-order yang selesai otomatis menambah stempel |
| US007 Pre-order | Menu, Checkout (QRIS atau tunai), Status Pesanan, Chat Penjual | |
| US008 Pesanan per titik | | Pesanan Baru, Disiapkan, Selesai, dan ringkasan Siapkan per titik |
| US009 Rekap | | Catatan Tutup Jualan, rekap hari ini, 7 hari, dan 30 hari, pelanggan setia, saran masak besok |
| US010 Usulan rasa | Usulkan Varian Rasa | Usulan tampil di Rekap |

## Riwayat sprint

Pekerjaan dicatat sebagai issue di milestone Sprint 1 dan Sprint 2. Setiap fitur dikerjakan di branch sendiri dan masuk ke `main` lewat pull request yang dicek GitHub Actions.

- Sprint 1: sisi penjual dan masuk pembeli, dengan data yang masih tersimpan di HP. Dari 51 jam rencana, yang diterima ayah sebagai Done baru 6 jam. Masukan terpenting dari Sprint Review: mencatat pesanan satu per satu terlalu repot saat pembeli ramai.
- Sprint 2: database Supabase, perbaikan hasil review (#9 sampai #12), lalu sisa backlog dari HiFi AFL-2 (#16 sampai #24). Catat Penjualan per pembeli diganti Beri Stempel, dan rekap memakai catatan sekali sehari saat Tutup Jualan. Pengingat, rekap, dan usulan rasa yang ditunda di Sprint Planning ditarik kembali ke Sprint 2 atas keputusan PO.

## Cara menjalankan

Tidak ada proses build. Jalankan server statis apa saja dari folder ini, misalnya:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000. Lokasi, kamera, dan notifikasi hanya jalan di `localhost` atau HTTPS.

Untuk memakai database sendiri:

1. Buat proyek di Supabase, lalu jalankan isi `supabase/schema.sql` di SQL Editor. File ini aman dijalankan ulang.
2. Di Authentication, matikan pendaftaran akun baru, lalu buat akun penjual lewat Users > Add user.
3. Isi URL proyek dan publishable key di `config.js`.
4. Untuk notifikasi, buat pasangan kunci VAPID dan isi kunci publiknya di `config.js`. Simpan `VAPID_PUBLIK` dan `VAPID_RAHASIA` sebagai secret di Supabase, lalu deploy `supabase/functions/kabar`.

## Pengujian

```
node --test test.mjs
```

GitHub Actions menjalankan pengecekan kode dan tes yang sama setiap ada push dan pull request (`.github/workflows/ci.yml`).

## Struktur

- `index.html`, `style.css`: kerangka halaman dan gaya (warna dan font dari Panduan Desain AFL 2)
- `app.js`: layar dan alur aplikasi pembeli dan penjual
- `db.js`: penghubung ke Supabase (data, login, dan fungsi server) memakai `fetch`, tanpa library tambahan
- `config.js`: alamat dan kunci publik Supabase, serta kunci publik notifikasi
- `logic.js`: aturan bisnis (nomor WhatsApp, harga, jadwal, pilihan ambil, jarak, saran masak), diuji di `test.mjs`
- `supabase/schema.sql`: tabel, aturan akses (RLS), dan fungsi untuk stempel, voucher, pre-order, dan rekap
- `supabase/functions/kabar`: fungsi server yang mengirim notifikasi ke HP pembeli
- `sw.js`, `manifest.webmanifest`: supaya bisa dipasang di layar utama, tetap terbuka saat sinyal hilang, dan menerima notifikasi
- `vendor/`: qrcode-generator (MIT), jsQR (Apache-2.0), dan font Plus Jakarta Sans (OFL)

## Batasan yang diketahui

- Browser berhenti mengirim posisi saat layar HP penjual mati. Yang dilihat pembeli adalah posisi terakhir yang terkirim, ditambah jadwal titik mangkal. Pengingat ke pembeli juga baru terkirim saat HP penjual mengirim posisi (#13).
- Di iPhone, notifikasi hanya muncul kalau aplikasi sudah dipasang ke Layar Utama.
- Penjual mengecek pembayaran QRIS pre-order sendiri, lalu menandainya dengan tombol QRIS Sudah Masuk.
- Nomor WhatsApp tidak diverifikasi lewat kode. Nomor dianggap sah saat kartu pertama kali di-scan penjual. Orang yang tahu nomor seorang pembeli bisa melihat kartu dan pesanannya.
- Semua voucher seorang pembeli hangus bersamaan, 30 hari setelah voucher terakhir didapat.
