import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const menu = [{ id: 'kecil', harga: 1000 }, { id: 'besar', harga: 3000 }, { id: 'tahu', harga: 2000 }];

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

test('menit sejak posisi terakhir terkirim', () => {
  const t = Date.parse('2026-12-16T07:00:00+07:00');
  assert.equal(L.menitLalu('2026-12-16T06:45:30+07:00', t), 14);
  assert.equal(L.menitLalu('2026-12-16T07:01:00+07:00', t), 0);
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

test('jadwal hari ini dan pilihan ambil pre-order', () => {
  const jadwal = [{ jam: '12:00', titik: 'Depan SDN' }, { jam: '06:30', titik: 'Depan SDN' }, { jam: '09:30', titik: 'Perum Griya' }, { jam: '14:00', titik: 'Warung' }];
  assert.deepEqual(L.statusJadwal(jadwal, '10:00').map(t => t.label), ['Selesai', 'Sekarang', 'Berikutnya', 'Nanti']);
  assert.deepEqual(L.statusJadwal(jadwal, '05:00').map(t => t.label), ['Berikutnya', 'Nanti', 'Nanti', 'Nanti']);
  const p = L.pilihanAmbil(jadwal, '11:55', '2026-12-16', '2026-12-17');
  assert.deepEqual(p.map(t => t.hari + ' ' + t.jam), ['Hari ini 14:00', 'Besok 06:30', 'Besok 09:30', 'Besok 12:00', 'Besok 14:00']);
  assert.equal(L.jamAmbil('12:00'), '12.00 - 12.30');
  assert.equal(L.jamAmbil('23:45'), '23.45 - 00.15');
  assert.equal(L.menitMenuju('12:00', '11:45'), 15);
  assert.equal(L.kategori('pentol kecil'), 'Pentol');
});

test('jarak GPS', () => {
  const m = L.jarakMeter(-7.2575, 112.7521, -7.2575, 112.7557);
  assert.ok(m > 390 && m < 400, m);
});

test('saran masak besok', () => {
  // 2026-12-17 hari Kamis. Dua Kamis sebelumnya tercatat: terjual 140 dan 150.
  const hari = [
    { tanggal: '2026-12-03', bawa: 150, sisa: 10 }, { tanggal: '2026-12-10', bawa: 160, sisa: 10 },
    { tanggal: '2026-12-15', bawa: 100, sisa: 0 }, { tanggal: '2026-12-16', bawa: null, sisa: null },
    { tanggal: '2026-12-17', porsi_pesanan: 18 }
  ];
  assert.deepEqual(L.saranMasak(hari, '2026-12-17'), { porsi: 165, rata: 145, hari: 2, samaHari: true, pre: 18 });
  assert.equal(L.saranMasak(hari, '2026-12-18').samaHari, false);
  assert.equal(L.saranMasak([], '2026-12-18').porsi, null);
});
