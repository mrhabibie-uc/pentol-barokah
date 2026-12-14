import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const menu = [{ id: 'kecil', harga: 1000 }, { id: 'besar', harga: 3000 }, { id: 'tahu', harga: 2000 }];
const dataBaru = () => ({ menu, pelanggan: {}, penjualan: [] });

test('normalisasi nomor WhatsApp', () => {
  assert.equal(L.normalisasiWA('0812-3456-7890'), '6281234567890');
  assert.equal(L.normalisasiWA('+62 812 3456 7890'), '6281234567890');
  assert.equal(L.normalisasiWA('812 3456 7890'), '6281234567890');
  assert.equal(L.normalisasiWA('12345'), null);
  assert.equal(L.normalisasiWA('021 555 1234'), null);
  assert.equal(L.tampilWA('6281234567890'), '0812 3456 7890');
});

test('total harga dan porsi', () => {
  const porsi = { kecil: 5, besar: 2, tahu: 0 };
  assert.equal(L.totalHarga(menu, porsi), 11000);
  assert.equal(L.jumlahPorsi(porsi), 7);
  assert.equal(L.rupiah(11000), 'Rp11.000');
});

test('stempel +1 per transaksi lunas, pembeli umum tanpa stempel', () => {
  const d = dataBaru();
  const a = L.simpanPenjualan(d, { wa: '6281234567890', nama: 'Sari', porsi: { kecil: 5, besar: 2 }, bayar: 'tunai', waktu: 1 });
  assert.equal(a.stempel, 1);
  assert.equal(a.jual.total, 11000);
  L.simpanPenjualan(d, { wa: '6281234567890', porsi: { kecil: 1 }, bayar: 'qris', waktu: 2 });
  assert.equal(d.pelanggan['6281234567890'].stempel, 2);
  assert.equal(d.pelanggan['6281234567890'].nama, 'Sari');
  const umum = L.simpanPenjualan(d, { wa: null, porsi: { tahu: 1 }, bayar: 'tunai', waktu: 3 });
  assert.equal(umum.stempel, null);
  assert.equal(d.penjualan.length, 3);
  assert.throws(() => L.simpanPenjualan(d, { wa: null, porsi: { kecil: 0 }, bayar: 'tunai', waktu: 4 }));
  assert.throws(() => L.simpanPenjualan(d, { wa: null, porsi: { kecil: 1 }, bayar: 'utang', waktu: 4 }));
});

test('stempel di kartu berputar 1..10', () => {
  assert.deepEqual([0, 1, 9, 10, 11, 20, 21].map(L.stempelKartu), [0, 1, 9, 10, 1, 10, 1]);
});

test('ringkasan hari ini hanya menghitung tanggal yang sama', () => {
  const d = dataBaru();
  const pagi = new Date(2026, 11, 10, 7, 0).getTime();
  const kemarin = new Date(2026, 11, 9, 15, 0).getTime();
  L.simpanPenjualan(d, { wa: '6281234567890', nama: 'Sari', porsi: { kecil: 3 }, bayar: 'tunai', waktu: pagi });
  L.simpanPenjualan(d, { wa: null, porsi: { besar: 1 }, bayar: 'qris', waktu: pagi });
  L.simpanPenjualan(d, { wa: null, porsi: { besar: 9 }, bayar: 'qris', waktu: kemarin });
  const r = L.ringkasanHari(d.penjualan, '2026-12-10');
  assert.deepEqual([r.transaksi, r.porsi, r.omzet, r.stempel], [2, 4, 6000, 1]);
});

test('titik mangkal berikutnya', () => {
  const jadwal = [{ jam: '12:00', titik: 'Depan SDN' }, { jam: '06:30', titik: 'Depan SDN' }, { jam: '09:30', titik: 'Keliling Perum Griya' }];
  assert.equal(L.titikBerikutnya(jadwal, '08:00').jam, '09:30');
  assert.equal(L.titikBerikutnya(jadwal, '12:00'), null);
  assert.equal(L.titikSekarang(jadwal, '06:00'), null);
  assert.equal(L.titikSekarang(jadwal, '10:15').titik, 'Keliling Perum Griya');
  assert.equal(L.titikSekarang(jadwal, '23:00').jam, '12:00');
});

test('QR kartu pembeli bolak-balik', () => {
  assert.deepEqual(L.bacaKodeKartu(L.kodeKartu('6281234567890', 'Bu Sari')), { wa: '6281234567890', nama: 'Bu Sari' });
  assert.equal(L.bacaKodeKartu('https://contoh.com'), null);
  assert.equal(L.bacaKodeKartu('PB|123|x'), null);
});
