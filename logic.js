// Logika murni Pentol Barokah (tanpa DOM), dipakai app.js dan diuji oleh test.mjs.

export const MAKS_STEMPEL = 10;

export const rupiah = n => 'Rp' + Number(n).toLocaleString('id-ID');

// Terima 0812..., 812..., +62812..., 62812... (boleh ada spasi/strip). Hasil 62812... atau null.
export function normalisasiWA(teks) {
  let d = String(teks || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return /^628\d{7,11}$/.test(d) ? d : null;
}

export const tampilWA = wa => '0' + wa.slice(2).replace(/(\d{3})(\d{4})(\d+)/, '$1 $2 $3');

export const jumlahPorsi = porsi => Object.values(porsi).reduce((a, n) => a + n, 0);

export function totalHarga(menu, porsi) {
  return menu.reduce((a, m) => a + m.harga * (porsi[m.id] || 0), 0);
}

// Catat satu transaksi lunas. Pembeli terdaftar dapat +1 stempel per transaksi (bukan per porsi).
export function simpanPenjualan(data, { wa, nama, porsi, bayar, waktu }) {
  const isi = Object.fromEntries(Object.entries(porsi).filter(([, n]) => n > 0));
  if (!jumlahPorsi(isi)) throw new Error('Pesanan masih kosong');
  if (bayar !== 'tunai' && bayar !== 'qris') throw new Error('Cara bayar tidak dikenal');
  const jual = { waktu, wa: wa || null, porsi: isi, total: totalHarga(data.menu, isi), bayar };
  data.penjualan.push(jual);
  if (!wa) return { jual, stempel: null };
  const p = data.pelanggan[wa] || (data.pelanggan[wa] = { nama: nama || 'Pelanggan', stempel: 0 });
  if (nama) p.nama = nama;
  p.stempel += 1;
  return { jual, stempel: p.stempel };
}

// Stempel yang tampil di kartu: 1..10 (kartu penuh di 10, sisanya kartu berikutnya).
export const stempelKartu = n => (n === 0 ? 0 : ((n - 1) % MAKS_STEMPEL) + 1);

export const tanggalLokal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export function ringkasanHari(penjualan, tanggal) {
  const hari = penjualan.filter(j => tanggalLokal(new Date(j.waktu)) === tanggal);
  return {
    transaksi: hari.length,
    porsi: hari.reduce((a, j) => a + jumlahPorsi(j.porsi), 0),
    omzet: hari.reduce((a, j) => a + j.total, 0),
    stempel: hari.filter(j => j.wa).length,
    daftar: hari
  };
}

// jadwal: [{ jam: '06:30', titik }], jamSekarang: 'HH:MM'. Titik berikutnya hari ini, atau null.
export function titikBerikutnya(jadwal, jamSekarang) {
  return [...jadwal].sort((a, b) => a.jam.localeCompare(b.jam)).find(t => t.jam > jamSekarang) || null;
}

// Titik yang sedang berjalan: jadwal terakhir yang jamnya sudah lewat, atau null kalau belum mulai.
export function titikSekarang(jadwal, jamSekarang) {
  return [...jadwal].sort((a, b) => a.jam.localeCompare(b.jam)).filter(t => t.jam <= jamSekarang).pop() || null;
}

// Isi QR kartu pembeli, discan penjual di Catat Penjualan.
export const kodeKartu = (wa, nama) => 'PB|' + wa + '|' + nama;

export function bacaKodeKartu(teks) {
  const [tag, wa, ...nama] = String(teks).split('|');
  if (tag !== 'PB' || !normalisasiWA(wa)) return null;
  return { wa: normalisasiWA(wa), nama: nama.join('|').trim().slice(0, 40) || 'Pelanggan' };
}
