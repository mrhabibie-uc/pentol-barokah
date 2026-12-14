# Pentol Barokah

Aplikasi web (PWA) untuk usaha pentol keliling ayah saya. Pembeli bisa melihat posisi rombong, jadwal titik mangkal, dan menu hari ini, lalu mengumpulkan stempel dengan menunjukkan QR kartu di HP. Setiap 10 stempel berubah jadi voucher 1 porsi gratis. Penjual mengatur jadwal dan menu, menyalakan Buka Jualan supaya posisinya terlihat pembeli, dan memberi stempel cukup dengan scan kartu.

Proyek capstone mata kuliah Digital Entrepreneurship Product Development, Universitas Ciputra Online Learning.
Dibuat oleh Miftahur Rohman Habibie.

- Aplikasi: https://mrhabibie-uc.github.io/pentol-barokah/
- Panduan pengguna: [PANDUAN.md](PANDUAN.md)

## Fitur

| Untuk | Fitur |
|-------|-------|
| Pembeli | Masuk dengan nama dan nomor WhatsApp, tanpa password dan tanpa kode |
| Pembeli | Status rombong, peta posisi terakhir, jadwal titik mangkal, dan menu yang tersedia |
| Pembeli | Kartu stempel 10 kotak, voucher, dan QR kartu |
| Penjual | Masuk dengan email dan password |
| Penjual | Atur Jualan: nama, titik mangkal, menu, harga, dan sakelar tersedia |
| Penjual | Buka Jualan: posisi HP terkirim ke server paling sering 30 detik sekali |
| Penjual | Beri Stempel: kamera tetap menyala dan setiap kartu yang terbaca langsung menambah 1 stempel. Ada juga cara Nomor HP dan tombol Pakai Voucher |
| Penjual | QR Rombong untuk dicetak atau dibagikan ke Story WhatsApp |
| Penjual | Kalkulator Harga yang tidak wajib dipakai |

## Riwayat sprint

Pekerjaan dicatat sebagai issue di milestone Sprint 1 dan Sprint 2. Setiap fitur dikerjakan di branch sendiri dan masuk ke `main` lewat pull request.

- Sprint 1: sisi penjual dan masuk pembeli, dengan data yang masih tersimpan di HP. Dari 51 jam rencana, yang diterima sebagai Done baru 6 jam. Hasil review terpenting: mencatat pesanan satu per satu terlalu repot saat pembeli ramai.
- Sprint 2: database Supabase, Beri Stempel, kartu stempel dan posisi rombong untuk pembeli, serta perbaikan dari hasil review (#10, #11, #12). Pre-order dan notifikasi diundur ke sprint berikutnya.

## Cara menjalankan

Tidak ada proses build. Jalankan server statis apa saja dari folder ini, misalnya:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000. Lokasi dan kamera hanya jalan di `localhost` atau HTTPS.

Untuk memakai database sendiri:

1. Buat proyek di Supabase, lalu jalankan isi `supabase/schema.sql` di SQL Editor.
2. Di Authentication, matikan pendaftaran akun baru, lalu buat akun penjual lewat Users > Add user.
3. Isi URL proyek dan publishable key di `config.js`.

## Pengujian

```
node --test test.mjs
```

GitHub Actions menjalankan pengecekan kode dan tes yang sama setiap ada push dan pull request (`.github/workflows/ci.yml`).

## Struktur

- `index.html`, `style.css`: kerangka halaman dan gaya (warna dan font dari Panduan Desain AFL 2)
- `app.js`: layar dan alur aplikasi
- `db.js`: penghubung ke Supabase (data dan login) memakai `fetch`, tanpa library tambahan
- `config.js`: alamat dan kunci publik Supabase
- `logic.js`: aturan bisnis (nomor WhatsApp, total harga, jadwal, QR kartu), diuji di `test.mjs`
- `supabase/schema.sql`: tabel, aturan akses (RLS), dan fungsi untuk stempel dan voucher
- `sw.js`, `manifest.webmanifest`: supaya bisa dipasang di layar utama HP dan tetap terbuka saat sinyal hilang
- `vendor/`: qrcode-generator (MIT), jsQR (Apache-2.0), dan font Plus Jakarta Sans (OFL)

## Batasan yang diketahui

- Browser berhenti mengirim posisi saat layar HP mati. Yang dilihat pembeli adalah posisi terakhir yang terkirim, ditambah jadwal titik mangkal (#13).
- Nomor WhatsApp tidak diverifikasi lewat kode. Nomor dianggap sah saat kartu pertama kali di-scan penjual.
- Orang yang tahu nomor seorang pembeli bisa melihat jumlah stempel pembeli itu.
