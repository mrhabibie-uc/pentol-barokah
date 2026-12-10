# Pentol Barokah

Aplikasi web (PWA) untuk usaha pentol keliling ayah saya. Pembeli bisa masuk tanpa password dan menunjukkan QR kartu saat beli, penjual mengatur jadwal dan menu, membuka jualan sambil berbagi lokasi, dan mencatat penjualan sehingga stempel pembeli bertambah otomatis.

Proyek capstone mata kuliah Digital Entrepreneurship Product Development, Universitas Ciputra Online Learning.
Dibuat oleh Miftahur Rohman Habibie.

Aplikasi: https://mrhabibie-uc.github.io/pentol-barokah/

## Isi Sprint 1

| ID | Item | Status |
|----|------|--------|
| US001 | Setup PWA, database, dan hosting | PWA dan hosting GitHub Pages jalan. Data masih disimpan di HP (localStorage), database server menyusul |
| US001 | Halaman Awal dan Masuk (nama, nomor WhatsApp, kode 4 digit) | Jalan. Kode masih tampil di layar (mode uji coba), pengiriman lewat WhatsApp menyusul |
| US002 | Atur Jualan: titik mangkal, menu, harga, ketersediaan | Selesai |
| US002 | Buka Jualan dengan lokasi GPS berkala | Lokasi terekam di HP penjual, belum bisa dilihat pembeli karena belum ada server |
| US002 | QR Rombong: unduh untuk dicetak dan bagikan | Selesai |
| US004 | Catat Penjualan: menu, stepper porsi, tunai atau QRIS | Selesai |
| US004 | Pilih pembeli lewat scan QR kartu atau nomor WhatsApp | Selesai (scan QR memakai kamera di Chrome Android; di iPhone pakai nomor HP) |

## Cara menjalankan

Tidak ada proses build. Jalankan server statis apa saja dari folder ini, misalnya:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000. Lokasi dan kamera hanya jalan di `localhost` atau HTTPS.

- Pembeli: Mulai Sekarang, isi nama dan nomor WhatsApp, masukkan kode.
- Penjual: dari halaman awal pilih **Saya penjual**.

## Pengujian

```
node --test test.mjs
```

Tes yang sama dijalankan GitHub Actions setiap push dan pull request (`.github/workflows/ci.yml`).

## Struktur

- `index.html`, `style.css`: kerangka halaman dan gaya (warna dan font dari Panduan Desain AFL 2)
- `app.js`: layar dan alur aplikasi
- `logic.js`: aturan bisnis (nomor WhatsApp, total, stempel, jadwal), diuji di `test.mjs`
- `sw.js`, `manifest.webmanifest`: supaya bisa dipasang di layar utama HP dan tetap terbuka saat sinyal hilang
- `vendor/`: pustaka QR code (qrcode-generator, MIT) dan font Plus Jakarta Sans (OFL)
