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

// ---------- Sprint 2: Beranda, pre-order, rekap ----------
const menitDari = jam => +jam.slice(0, 2) * 60 + +jam.slice(3, 5);

// Selisih menit dari jamSekarang ke jam titik (negatif = sudah lewat).
export const menitMenuju = (jam, jamSekarang) => menitDari(jam) - menitDari(jamSekarang);

// Jarak dua titik GPS dalam meter (rumus haversine).
export function jarakMeter(lat1, lng1, lat2, lng2) {
  const r = Math.PI / 180, x = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lng2 - lng1) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(x));
}

// Jadwal hari ini, urut jam, dengan label Selesai / Sekarang / Berikutnya / Nanti.
export function statusJadwal(jadwal, jamSekarang) {
  const urut = [...jadwal].sort((a, b) => a.jam.localeCompare(b.jam));
  const kini = titikSekarang(urut, jamSekarang), next = titikBerikutnya(urut, jamSekarang);
  return urut.map(t => ({ ...t, label: t === kini ? 'Sekarang' : t === next ? 'Berikutnya' : t.jam < jamSekarang ? 'Selesai' : 'Nanti' }));
}

// Kunci titik untuk favorit dan pengingat.
export const kunciTitik = t => t.jam + '|' + t.titik;

// Pilihan ambil pre-order: titik hari ini yang masih 10 menit lagi atau lebih, lalu semua titik besok.
export function pilihanAmbil(jadwal, jamSekarang, hariIni, besok) {
  const urut = [...jadwal].sort((a, b) => a.jam.localeCompare(b.jam));
  return [...urut.filter(t => menitMenuju(t.jam, jamSekarang) >= 10).map(t => ({ ...t, tanggal: hariIni, hari: 'Hari ini' })),
          ...urut.map(t => ({ ...t, tanggal: besok, hari: 'Besok' }))];
}

// '12:00' jadi '12.00 - 12.30' (pesanan ditunggu 30 menit di titik).
export function jamAmbil(jam) {
  const m = menitDari(jam) + 30, f = n => String(n).padStart(2, '0');
  return jam.replace(':', '.') + ' - ' + f(Math.floor(m / 60) % 24) + '.' + f(m % 60);
}

// Kelompok menu untuk tombol filter: kata pertama nama menu (Pentol kecil -> Pentol).
export const kategori = nama => (String(nama).trim().split(/\s+/)[0] || 'Lain').replace(/^./, c => c.toUpperCase());

// Saran masak besok dari catatan Tutup Jualan.
// hari: [{ tanggal:'YYYY-MM-DD', bawa, sisa, porsi_pesanan }]. Rata-rata porsi terjual di hari yang sama
// (4 minggu terakhir); kalau belum ada, rata-rata semua hari yang tercatat. Ditambah pre-order besok yang sudah masuk.
export function saranMasak(hari, besok) {
  const hariKe = t => new Date(t + 'T00:00:00Z').getUTCDay();
  const tercatat = hari.filter(h => h.tanggal < besok && h.bawa != null && h.sisa != null).map(h => ({ ...h, terjual: Math.max(0, h.bawa - h.sisa) }));
  const sama = tercatat.filter(h => hariKe(h.tanggal) === hariKe(besok));
  const dasar = sama.length ? sama : tercatat;
  const pre = Number(hari.find(h => h.tanggal === besok)?.porsi_pesanan || 0);
  if (!dasar.length) return { porsi: null, rata: null, hari: 0, samaHari: false, pre };
  const rata = dasar.reduce((a, h) => a + h.terjual, 0) / dasar.length;
  return { porsi: Math.round((rata + pre) / 5) * 5, rata: Math.round(rata), hari: dasar.length, samaHari: sama.length > 0, pre };
}
