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

// jadwal: [{ jam: '06:30', titik }], jamSekarang: 'HH:MM'. Titik berikutnya hari ini, atau null.
export function titikBerikutnya(jadwal, jamSekarang) {
  return [...jadwal].sort((a, b) => a.jam.localeCompare(b.jam)).find(t => t.jam > jamSekarang) || null;
}

// Berapa menit sejak waktu ISO tertentu (dibulatkan ke bawah, tidak pernah negatif).
export const menitLalu = (iso, sekarang) => Math.max(0, Math.floor((sekarang - Date.parse(iso)) / 60000));

// Titik yang sedang berjalan: jadwal terakhir yang jamnya sudah lewat, atau null kalau belum mulai.
export function titikSekarang(jadwal, jamSekarang) {
  return [...jadwal].sort((a, b) => a.jam.localeCompare(b.jam)).filter(t => t.jam <= jamSekarang).pop() || null;
}

// Isi QR kartu pembeli, di-scan penjual di Beri Stempel.
export const kodeKartu = (wa, nama) => 'PB|' + wa + '|' + nama;

export function bacaKodeKartu(teks) {
  const [tag, wa, ...nama] = String(teks).split('|');
  if (tag !== 'PB' || !normalisasiWA(wa)) return null;
  return { wa: normalisasiWA(wa), nama: nama.join('|').trim().slice(0, 40) || 'Pelanggan' };
}
