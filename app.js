// Pentol Barokah, Sprint 2: data di Supabase, Beri Stempel, kartu stempel dan posisi rombong untuk pembeli.
import qrcode from './vendor/qrcode.mjs';
import * as L from './logic.js';
import * as db from './db.js';

// ---------- data ----------
// Data penjual (nama, jadwal, menu, status, lokasi) ada di server. Salinannya disimpan di HP
// supaya aplikasi tetap tampil saat sinyal hilang. Akun pembeli cukup disimpan di HP pembeli.
const KUNCI = 'pentol-barokah-v2';
const AWAL = { penjual: { nama: 'Pak Harun', jualan: false, jadwal: [], menu: [] }, akun: null };
let data;
try { data = { ...structuredClone(AWAL), ...JSON.parse(localStorage.getItem(KUNCI)) }; } catch { data = structuredClone(AWAL); }
const simpan = () => localStorage.setItem(KUNCI, JSON.stringify(data));
const pj = () => data.penjual;

async function muatPenjual() {
  try { data.penjual = await db.bacaPenjual(); simpan(); return true; } catch { return false; }
}
async function ubah(isi) {
  Object.assign(data.penjual, isi); simpan();
  try { await db.ubahPenjual(isi); } catch (e) { toast(e.message, true); }
}

// ---------- bantuan tampilan ----------
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IK = {
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  store: '<path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
const jam = t => t.replace(':', '.');
const inisial = n => esc((n.replace(/^(Pak|Bu|Mas|Mbak)\s+/i, '')[0] || '?').toUpperCase());
const jamDari = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const atas = (judul, balik) => `<div class="top"><a href="${balik}" aria-label="Kembali">${ik('back')}</a><h1>${judul}</h1></div>`;
const navPenjual = aktif => `<nav class="bawah">${[['jualan', 'Jualan', 'store'], ['stempel', 'Stempel', 'qr'], ['atur', 'Atur', 'gear']].map(([h, t, i]) =>
  `<a href="#/${h}" ${h === aktif ? 'aria-current="page"' : ''}>${ik(i)}${t}</a>`).join('')}</nav>`;
const svgQR = (teks, warna = '#1C1917') => {
  const q = qrcode(0, 'M'); q.addData(teks); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { n, q, svg: `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Kode QR"><path d="${d}" fill="${warna}"/></svg>` };
};
let timerToast;
function toast(teks, err) {
  const t = $('#toast'); t.textContent = teks; t.className = err ? 'err' : ''; t.hidden = false;
  clearTimeout(timerToast); timerToast = setTimeout(() => (t.hidden = true), 3500);
}
const urlApp = () => location.origin + location.pathname;
const titikHariIni = () => {
  const now = jamDari(new Date());
  return { sekarang: L.titikSekarang(pj().jadwal, now), next: L.titikBerikutnya(pj().jadwal, now) };
};
const kotakStempel = n => `<div class="stempel">${Array.from({ length: L.MAKS_STEMPEL }, (_, i) =>
  `<span class="${i < n ? 'isi' : ''}">${i < n ? ik('check') : i + 1}</span>`).join('')}</div>`;

// ---------- layar pembeli ----------
function awal() {
  return `<div class="hero"><h1>Pentol Barokah</h1><p>Pentol keliling ${esc(pj().nama)}, sekarang bisa dilacak dari HP.</p></div>
  ${[['pin', 'Lihat posisi rombong', 'Tahu rombong sedang di mana dan kapan lewat.'],
     ['card', 'Kumpulkan stempel', 'Setiap 10 stempel, dapat 1 voucher porsi gratis.'],
     ['bag', 'Cek menu hari ini', 'Lihat menu yang tersedia dan harganya.']].map(([i, j, k]) =>
    `<div class="fitur"><div class="ic">${ik(i)}</div><div><b>${j}</b><p class="mid">${k}</p></div></div>`).join('')}
  <a class="btn" href="#/${data.akun ? 'kartu' : 'masuk'}">Mulai Sekarang</a>
  <p class="mid center" style="margin-top:10px">Tanpa install aplikasi, langsung dari browser</p>
  <p class="center" style="margin-top:28px"><a class="link" href="#/jualan">Saya penjual</a></p>`;
}

function masuk() {
  return `${atas('Masuk', '#/')}
  <h1>Halo! Kenalan dulu, yuk</h1><p class="mid">Cukup nama dan nomor WhatsApp, tanpa password dan tanpa kode.</p>
  <form id="f">
    <label for="nama">Nama panggilan</label><input id="nama" type="text" maxlength="40" autocomplete="given-name" required>
    <label for="wa">Nomor WhatsApp</label><input id="wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 xxxx xxxx" required>
    <button class="btn">Masuk</button>
  </form>
  <div class="note">${ik('card')}<span>Nomor kamu tercatat resmi saat kartu pertama kali di-scan ${esc(pj().nama)} di rombong.</span></div>`;
}
function pasangMasuk() {
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const nama = $('#nama').value.trim(), wa = L.normalisasiWA($('#wa').value);
    if (!nama) return toast('Isi nama panggilan dulu', true);
    if (!wa) return toast('Nomor WhatsApp belum benar, contoh 0812 3456 7890', true);
    try {
      const k = await db.rpc('daftar', { p_wa: wa, p_nama: nama });
      data.akun = { wa, nama: k.nama, stempel: k.stempel, voucher: k.voucher }; simpan();
      location.hash = '#/kartu';
    } catch (err) { toast(err.message, true); }
  };
}

function kartu() {
  if (!data.akun) { location.hash = '#/masuk'; return ''; }
  const { nama, wa, stempel = 0, voucher = 0 } = data.akun, p = pj(), { sekarang, next } = titikHariIni();
  const menit = p.lokasi_at ? L.menitLalu(p.lokasi_at, Date.now()) : null;
  const posisi = p.jualan && p.lat != null
    ? `<p>Posisi terakhir ${menit < 1 ? 'baru saja' : menit + ' menit lalu'}.</p>
      <iframe class="peta" title="Peta posisi rombong" loading="lazy"
        src="https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.006},${p.lat - 0.004},${p.lng + 0.006},${p.lat + 0.004}&marker=${p.lat},${p.lng}"></iframe>
      <a href="https://maps.google.com/?q=${p.lat},${p.lng}" target="_blank" rel="noopener">Buka di Google Maps</a>`
    : `<p>${p.jualan ? 'Posisi rombong belum terkirim.' : `${esc(p.nama)} sedang tidak berjualan.`}</p>`;
  return `<div class="row"><div class="grow"><h1>Halo, ${esc(nama)}</h1><p class="mid">${L.tampilWA(wa)}</p></div>
    <button class="link" id="keluar">Keluar</button></div>
  <div class="status ${p.jualan ? 'on' : ''}" style="margin-top:14px">
    <h2>${p.jualan ? 'Rombong sedang jualan' : 'Rombong belum jualan'}</h2>${posisi}
    ${sekarang || next ? `<p><b>${sekarang ? `Jadwal sekarang: ${esc(sekarang.titik)}` : `Mulai ${jam(next.jam)} di ${esc(next.titik)}`}</b>${sekarang && next ? `<br>Lalu ${esc(next.titik)}, ${jam(next.jam)}` : ''}</p>` : ''}
  </div>
  <h2>Kartu stempel</h2>
  <div class="card">${kotakStempel(stempel)}
    <p class="mid" style="margin-top:10px">${stempel} dari ${L.MAKS_STEMPEL} stempel. Stempel ke-${L.MAKS_STEMPEL} jadi voucher 1 porsi gratis.</p>
    ${voucher ? `<div class="voucher">${ik('gift')}<span><b>Kamu punya ${voucher} voucher.</b> Tunjukkan QR di bawah ke ${esc(p.nama)}.</span></div>` : ''}</div>
  <div class="qrcard" style="margin-top:14px"><b>Tunjukkan QR ini setiap beli</b>
    <div class="qrbox">${svgQR(L.kodeKartu(wa, nama)).svg}</div>
    <p>${esc(p.nama)} scan, stempel kamu langsung bertambah.</p></div>
  <h2>Jadwal & menu hari ini</h2>
  <div class="card list">${p.jadwal.map(t => `<div class="row"><b style="width:56px">${jam(t.jam)}</b><span class="grow">${esc(t.titik)}</span></div>`).join('') || '<p class="mid">Jadwal belum diisi.</p>'}</div>
  <div class="card list" style="margin-top:10px">${p.menu.filter(m => m.tersedia).map(m => `<div class="row"><span class="grow">${esc(m.nama)}</span><b>${L.rupiah(m.harga)}</b></div>`).join('') || '<p class="mid">Menu belum tersedia.</p>'}</div>`;
}
// Setiap kali halaman kartu dibuka, posisi rombong dan stempel langsung diperbarui, lalu tiap 30 detik.
let timerKartu;
const pasangKeluar = () => { $('#keluar').onclick = () => { data.akun = null; simpan(); location.hash = '#/'; }; };
async function segarkanKartu() {
  clearTimeout(timerKartu);
  if (!data.akun || location.hash !== '#/kartu') return;
  const [, k] = await Promise.all([muatPenjual(), db.rpc('kartu', { p_wa: data.akun.wa }).catch(() => null)]);
  if (!data.akun || location.hash !== '#/kartu') return;
  if (k) { Object.assign(data.akun, { nama: k.nama, stempel: k.stempel, voucher: k.voucher }); simpan(); }
  $('#app').innerHTML = kartu(); pasangKeluar();
  timerKartu = setTimeout(segarkanKartu, 30000);
}
function pasangKartu() {
  if (!data.akun) return;
  pasangKeluar(); segarkanKartu();
}

// ---------- masuk penjual ----------
let tujuanPenjual = null;
function masukPenjual() {
  return `${atas('Masuk Penjual', '#/')}
  <p class="mid">Khusus penjual. Akun dibuat sekali oleh pengelola aplikasi.</p>
  <form id="fp">
    <label for="email">Email</label><input id="email" type="email" autocomplete="username" required>
    <label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required>
    <button class="btn">Masuk</button>
  </form>`;
}
function pasangMasukPenjual() {
  if (db.adaSesi()) { location.hash = '#/jualan'; return; }
  $('#fp').onsubmit = async e => {
    e.preventDefault();
    try { await db.masuk($('#email').value.trim(), $('#pw').value); await muatPenjual(); location.hash = tujuanPenjual || '#/jualan'; }
    catch (err) { toast(err.message === 'Invalid login credentials' ? 'Email atau password salah' : err.message, true); }
  };
}

// ---------- layar penjual ----------
let pantauGPS = null, kirimTerakhir = 0;
function mulaiGPS() {
  if (pantauGPS !== null || !('geolocation' in navigator)) return;
  pantauGPS = navigator.geolocation.watchPosition(pos => {
    // ponytail: kirim paling sering 30 detik sekali. Saat layar mati browser berhenti mengirim (lihat #13).
    if (Date.now() - kirimTerakhir < 30000) return;
    kirimTerakhir = Date.now();
    ubah({ lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: Math.round(pos.coords.accuracy), lokasi_at: new Date().toISOString() });
    if (location.hash === '#/jualan') tampil();
  }, e => toast(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi supaya pembeli tahu posisi rombong.' : 'Lokasi belum didapat, coba di tempat terbuka.', true),
  { enableHighAccuracy: true, maximumAge: 30000, timeout: 60000 });
}
function hentiGPS() { if (pantauGPS !== null) navigator.geolocation.clearWatch(pantauGPS); pantauGPS = null; kirimTerakhir = 0; }

let ringkas = { stempel: 0, pelanggan: 0, voucher: 0 };
function jualan() {
  const p = pj(), now = new Date(), { sekarang, next } = titikHariIni(), buka = p.jualan;
  const tglTeks = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<div class="row"><div class="ava">${inisial(p.nama)}</div>
    <div class="grow"><b style="font-size:18px">Halo, ${esc(p.nama)}</b><p class="mid">${tglTeks}</p></div></div>
  <div class="status ${buka ? 'on' : ''}" style="margin-top:16px">
    <div class="row"><h2 class="grow">${buka ? 'Sedang Jualan' : 'Belum Jualan'}</h2>
      <button class="toggle" id="buka" aria-pressed="${buka}" aria-label="Buka Jualan"></button></div>
    <p>${buka ? (p.lokasi_at ? `Pembeli bisa melihat posisi rombong (terkirim pukul ${jam(jamDari(new Date(p.lokasi_at)))}). <a href="https://maps.google.com/?q=${p.lat},${p.lng}" target="_blank" rel="noopener">Cek di peta</a>` : 'Sedang mencari posisi HP...') : 'Nyalakan saat mulai berangkat, supaya pembeli tahu posisi rombong.'}</p>
    ${sekarang || next ? `<p><b>${sekarang ? `Sekarang di ${esc(sekarang.titik)}` : `Titik pertama: ${esc(next.titik)}, ${jam(next.jam)}`}</b>${sekarang && next ? `<br>Lalu ${esc(next.titik)}, ${jam(next.jam)}` : ''}</p>` : ''}
  </div>
  <div class="stats">${[['Stempel', ringkas.stempel, 'diberikan'], ['Pelanggan', ringkas.pelanggan, 'datang'], ['Voucher', ringkas.voucher, 'dipakai']].map(([a, b, c]) =>
    `<div class="card"><span class="mid">${a}</span><b>${b}</b><span class="mid">${c}</span></div>`).join('')}</div>
  <a class="btn big" href="#/stempel" style="margin-top:18px">${ik('qr')}Beri Stempel</a>
  <p class="mid center" style="margin-top:6px">Scan kartu pembeli, stempel langsung bertambah</p>
  <a class="btn ghost" href="#/kalkulator">${ik('calc')}Kalkulator Harga</a>
  ${navPenjual('jualan')}`;
}
function pasangJualan() {
  $('#buka').onclick = () => {
    const buka = !pj().jualan;
    ubah({ jualan: buka });
    buka ? mulaiGPS() : hentiGPS();
    tampil();
  };
  db.rpc('ringkasan_hari').then(r => {
    if (!r) return;
    const baru = { stempel: +r.stempel, pelanggan: +r.pelanggan, voucher: +r.voucher };
    if (JSON.stringify(baru) !== JSON.stringify(ringkas)) { ringkas = baru; if (location.hash === '#/jualan') tampil(); }
  }).catch(() => {});
}

// Beri Stempel: kamera terus menyala, setiap kartu yang terbaca langsung menambah 1 stempel.
let riwayat = [], modeStempel = 'scan';
const terakhirScan = {};
function beriStempel() {
  return `${atas('Beri Stempel', '#/jualan')}
  <div class="seg">${[['scan', 'Scan QR'], ['hp', 'Nomor HP']].map(([m, t]) =>
    `<button data-mode="${m}" aria-pressed="${modeStempel === m}">${t}</button>`).join('')}</div>
  ${modeStempel === 'scan'
    ? `<button class="btn" id="scan">${ik('qr')}Mulai Scan</button><div id="kamera"></div>
       <p class="mid center" style="margin-top:6px">Kamera tetap menyala. Arahkan ke kartu pembeli satu per satu.</p>`
    : `<form id="fHp" class="card" style="margin-top:12px"><label for="hp" style="margin-top:0">Nomor WhatsApp pembeli</label>
        <input id="hp" type="tel" inputmode="tel" placeholder="0812 xxxx xxxx">
        <label for="nm">Nama (kalau pembeli baru)</label><input id="nm" type="text" maxlength="40">
        <button class="btn">Beri Stempel</button></form>`}
  <div id="hasil">${riwayat.map(kartuHasil).join('')}</div>
  ${navPenjual('stempel')}`;
}
const kartuHasil = h => `<div class="card hasil ${h.dobel ? 'dobel' : ''}"><div class="row"><div class="ava">${inisial(h.nama)}</div>
  <div class="grow"><b>${esc(h.nama)}</b><p class="mid">${h.dobel ? 'Sudah dapat stempel barusan' : h.stempel === 0 ? 'Kartu penuh, dapat 1 voucher' : `+1 stempel, sekarang ${h.stempel} / ${L.MAKS_STEMPEL}`} · ${jam(h.jam)}</p></div></div>
  ${h.voucher ? `<div class="row" style="margin-top:8px"><span class="grow voucher-kecil">${ik('gift')}Punya ${h.voucher} voucher</span>
    <button class="btn sec kecil" data-voucher="${h.wa}">Pakai Voucher</button></div>` : ''}</div>`;
function gambarHasil() { const el = $('#hasil'); if (el) { el.innerHTML = riwayat.map(kartuHasil).join(''); pasangVoucher(); } }
async function kirimStempel(wa, nama) {
  try {
    const r = await db.rpc('beri_stempel', { p_wa: wa, p_nama: nama || null });
    riwayat = [{ wa, ...r, jam: jamDari(new Date()) }, ...riwayat.filter(h => h.wa !== wa)].slice(0, 8);
    if (!r.dobel) { navigator.vibrate?.(120); ringkas.stempel++; }
    gambarHasil();
    toast(r.dobel ? `${r.nama} sudah dapat stempel barusan` : r.stempel === 0 ? `${r.nama}: kartu penuh, dapat 1 voucher` : `${r.nama}: stempel +1 (${r.stempel} / ${L.MAKS_STEMPEL})`);
  } catch (e) { toast(e.message, true); }
}
function pasangVoucher() {
  document.querySelectorAll('[data-voucher]').forEach(b => (b.onclick = async () => {
    try {
      const r = await db.rpc('pakai_voucher', { p_wa: b.dataset.voucher });
      riwayat = riwayat.map(h => (h.wa === b.dataset.voucher ? { ...h, voucher: r.voucher } : h));
      gambarHasil();
      toast(`Voucher ${r.nama} dipakai. Beri 1 porsi gratis.`);
    } catch (e) { toast(e.message === 'voucher habis' ? 'Voucher sudah habis' : e.message, true); }
  }));
}
function pasangStempel() {
  document.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => { modeStempel = b.dataset.mode; tampil(); }));
  pasangVoucher();
  const s = $('#scan');
  if (s) s.onclick = () => {
    s.hidden = true;
    mulaiKamera(h => {
      // Kartu yang sama masih di depan kamera: abaikan 5 detik (server juga menolak dobel dalam 1 menit).
      if (Date.now() - (terakhirScan[h.wa] || 0) < 5000) return;
      terakhirScan[h.wa] = Date.now();
      kirimStempel(h.wa, h.nama);
    }, true);
  };
  const f = $('#fHp');
  if (f) f.onsubmit = e => {
    e.preventDefault();
    const wa = L.normalisasiWA($('#hp').value);
    if (!wa) return toast('Nomor WhatsApp belum benar', true);
    kirimStempel(wa, $('#nm').value.trim()); f.reset();
  };
}

// Kalkulator harga: tidak wajib dipakai, tidak disimpan ke server.
let porsi = {};
function kalkulator() {
  const menu = pj().menu.filter(m => m.tersedia);
  return `${atas('Kalkulator Harga', '#/jualan')}
  <div class="card list">${menu.map(m => `<div class="row"><div class="grow"><b>${esc(m.nama)}</b><p class="mid">${L.rupiah(m.harga)}</p></div>
    <div class="step"><button data-min="${m.id}" aria-label="Kurangi ${esc(m.nama)}">${ik('minus')}</button>
    <output>${porsi[m.id] || 0}</output>
    <button class="plus" data-plus="${m.id}" aria-label="Tambah ${esc(m.nama)}">${ik('plus')}</button></div></div>`).join('') || '<p class="mid">Semua menu sedang tidak tersedia. Atur di menu Atur.</p>'}
    <div class="total"><span>Total</span><span>${L.rupiah(L.totalHarga(pj().menu, porsi))}</span></div></div>
  <button class="btn sec" id="ulang">Hitung Ulang</button>`;
}
function pasangKalkulator() {
  document.querySelectorAll('[data-plus]').forEach(b => (b.onclick = () => { porsi[b.dataset.plus] = (porsi[b.dataset.plus] || 0) + 1; tampil(); }));
  document.querySelectorAll('[data-min]').forEach(b => (b.onclick = () => { porsi[b.dataset.min] = Math.max(0, (porsi[b.dataset.min] || 0) - 1); tampil(); }));
  $('#ulang').onclick = () => { porsi = {}; tampil(); };
}

// Scan QR kartu: BarcodeDetector bawaan browser (Chrome Android), selain itu jsQR (iPhone, Firefox).
let aliran = null;
function hentiKamera() { aliran?.getTracks().forEach(t => t.stop()); aliran = null; }
async function pembacaQR() {
  if ('BarcodeDetector' in window) {
    const det = new BarcodeDetector({ formats: ['qr_code'] });
    return async v => (await det.detect(v).catch(() => [])).map(b => b.rawValue);
  }
  if (!window.jsQR) await new Promise((ok, gagal) => {
    const sc = document.createElement('script'); sc.src = 'vendor/jsQR.js'; sc.onload = ok; sc.onerror = gagal; document.head.append(sc);
  });
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  return async v => {
    if (!v.videoWidth) return [];
    const k = Math.min(1, 640 / v.videoWidth); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k;
    g.drawImage(v, 0, 0, cv.width, cv.height);
    const r = window.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
    return r ? [r.data] : [];
  };
}
async function mulaiKamera(dapat, terus = false) {
  let baca;
  try { baca = await pembacaQR(); } catch { return toast('Pembaca QR gagal dimuat. Pakai tab Nomor HP.', true); }
  try { aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch { return toast('Kamera tidak bisa dibuka. Izinkan kamera atau pakai Nomor HP.', true); }
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = aliran;
  $('#kamera').replaceChildren(v); await v.play();
  const cari = async () => {
    if (!aliran) return;
    const hasil = (await baca(v)).map(L.bacaKodeKartu).find(Boolean);
    if (hasil) dapat(hasil);
    if (!hasil || terus) setTimeout(cari, 250);
  };
  cari();
}

function atur() {
  const p = pj();
  return `<h1>Atur Jualan</h1>
  <div class="note">${ik('clock')}<span>Atur sekali, jadwal dan menu dipakai setiap hari dan tampil ke pembeli.</span></div>
  <label for="penjual">Nama penjual</label><input id="penjual" type="text" maxlength="40" value="${esc(p.nama)}">
  <h2>Titik mangkal rutin</h2>
  <div class="card list">${p.jadwal.map((t, i) => `<div class="row titik"><input type="time" data-jam="${i}" value="${t.jam}" aria-label="Jam">
    <input class="grow" type="text" data-titik="${i}" value="${esc(t.titik)}" aria-label="Nama titik">
    <button class="hapus" data-hapus-titik="${i}" aria-label="Hapus titik">${ik('x')}</button></div>`).join('')}</div>
  <button class="btn sec" id="tambahTitik">${ik('plus')}Tambah Titik</button>
  <h2>Menu & harga</h2>
  <div class="card list">${p.menu.map((m, i) => `<div class="row menu-item"><input class="grow" type="text" data-nama="${i}" value="${esc(m.nama)}" aria-label="Nama menu">
    <input type="number" inputmode="numeric" min="0" step="500" data-harga="${i}" value="${m.harga}" aria-label="Harga">
    <button class="toggle" data-tersedia="${i}" aria-pressed="${m.tersedia}" aria-label="Tersedia"></button></div>`).join('')}</div>
  <p class="mid" style="margin-top:6px">Sakelar oranye = menu tersedia hari ini.</p>
  <button class="btn sec" id="tambahMenu">${ik('plus')}Tambah Menu</button>
  <a class="btn ghost" href="#/qr">${ik('qr')}QR Rombong</a>
  <button class="btn ghost" id="keluarPenjual">Keluar dari Akun Penjual</button>
  ${navPenjual('atur')}`;
}
function pasangAtur() {
  const p = pj(), simpanJadwal = () => ubah({ jadwal: p.jadwal }), simpanMenu = () => ubah({ menu: p.menu });
  const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach(el => el.addEventListener(ev, () => fn(el)));
  $('#penjual').onchange = e => ubah({ nama: e.target.value.trim() || AWAL.penjual.nama });
  on('[data-jam]', 'change', el => { p.jadwal[el.dataset.jam].jam = el.value || '00:00'; simpanJadwal(); });
  on('[data-titik]', 'change', el => { p.jadwal[el.dataset.titik].titik = el.value.trim() || 'Titik'; simpanJadwal(); });
  on('[data-nama]', 'change', el => { p.menu[el.dataset.nama].nama = el.value.trim() || 'Menu'; simpanMenu(); });
  on('[data-harga]', 'change', el => { p.menu[el.dataset.harga].harga = Math.max(0, Math.round(+el.value || 0)); simpanMenu(); });
  on('[data-tersedia]', 'click', el => { const m = p.menu[el.dataset.tersedia]; m.tersedia = !m.tersedia; el.setAttribute('aria-pressed', m.tersedia); simpanMenu(); });
  on('[data-hapus-titik]', 'click', el => { p.jadwal.splice(el.dataset.hapusTitik, 1); simpanJadwal(); tampil(); });
  $('#tambahTitik').onclick = () => { p.jadwal.push({ jam: '15:00', titik: 'Titik baru' }); simpanJadwal(); tampil(); };
  $('#tambahMenu').onclick = () => { p.menu.push({ id: 'm' + Date.now(), nama: 'Menu baru', harga: 1000, tersedia: true }); simpanMenu(); tampil(); };
  $('#keluarPenjual').onclick = () => { hentiGPS(); db.keluar(); location.hash = '#/'; };
}

function qrRombong() {
  return `${atas('QR Rombong', '#/atur')}
  <div class="qrcard"><b style="font-size:22px">Kartu Stempel</b><p>Pentol Barokah · ${esc(pj().nama)}</p>
    <div class="qrbox">${svgQR(urlApp()).svg}</div>
    <b>Scan untuk ambil kartu stempel dan lihat posisi rombong</b>
    <p class="beda">Bukan untuk bayar</p></div>
  <button class="btn" id="unduh">${ik('download')}Unduh untuk Dicetak</button>
  <button class="btn ghost" id="bagi">${ik('share')}Bagikan ke Story WhatsApp</button>
  <p class="mid center" style="margin-top:12px">Tempel stiker QR di rombong dan tawarkan ke pembeli saat melayani.</p>`;
}
async function gambarQR() {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), { q, n } = svgQR(urlApp());
  await document.fonts.ready;
  g.fillStyle = '#C2410C'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#FFFFFF'; g.textAlign = 'center';
  g.font = '800 96px "Plus Jakarta Sans", sans-serif'; g.fillText('Kartu Stempel', W / 2, 180);
  g.fillStyle = '#FFEDD5'; g.font = '600 44px "Plus Jakarta Sans", sans-serif'; g.fillText('Pentol Barokah · ' + pj().nama, W / 2, 255);
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(190, 330, 700, 700, 48); g.fill();
  const s = 620 / n; g.fillStyle = '#1C1917';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(230 + c * s, 370 + r * s, s + 0.5, s + 0.5);
  g.fillStyle = '#FFFFFF'; g.font = '700 46px "Plus Jakarta Sans", sans-serif';
  ['Scan untuk ambil kartu stempel', 'dan lihat posisi rombong'].forEach((t, i) => g.fillText(t, W / 2, 1110 + i * 62));
  g.fillStyle = '#FEF3C7'; g.beginPath(); g.roundRect(330, 1210, 420, 76, 38); g.fill();
  g.fillStyle = '#92400E'; g.font = '800 40px "Plus Jakarta Sans", sans-serif'; g.fillText('Bukan untuk bayar', W / 2, 1262);
  return new Promise(ok => cv.toBlob(ok, 'image/png'));
}
function pasangQR() {
  const unduh = async () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(await gambarQR()); a.download = 'qr-rombong-pentol-barokah.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('#unduh').onclick = unduh;
  $('#bagi').onclick = async () => {
    const file = new File([await gambarQR()], 'qr-rombong-pentol-barokah.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: 'Kartu stempel Pentol Barokah, scan atau buka ' + urlApp() }); } catch { /* batal */ }
    } else { toast('Browser ini belum bisa berbagi gambar, QR diunduh saja.'); unduh(); }
  };
}

// ---------- router ----------
const LAYAR = {
  '#/': [awal], '#/masuk': [masuk, pasangMasuk], '#/kartu': [kartu, pasangKartu], '#/penjual': [masukPenjual, pasangMasukPenjual],
  '#/jualan': [jualan, pasangJualan, 1], '#/stempel': [beriStempel, pasangStempel, 1], '#/kalkulator': [kalkulator, pasangKalkulator, 1],
  '#/atur': [atur, pasangAtur, 1], '#/qr': [qrRombong, pasangQR, 1]
};
function tampil() {
  const [html, pasang, khususPenjual] = LAYAR[location.hash] || LAYAR['#/'];
  if (khususPenjual && !db.adaSesi()) { tujuanPenjual = location.hash; location.hash = '#/penjual'; return; }
  hentiKamera();
  $('#app').innerHTML = html();
  pasang?.();
}
addEventListener('hashchange', () => { tampil(); scrollTo(0, 0); });
if (!db.siap) toast('Server belum diatur, data belum bisa disimpan.', true);
if (pj().jualan && db.adaSesi()) mulaiGPS();
tampil();
// Jangan gambar ulang layar yang sedang dipakai (kamera Beri Stempel, isian Atur).
muatPenjual().then(ok => ok && !['#/stempel', '#/atur'].includes(location.hash) && tampil());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
