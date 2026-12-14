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
