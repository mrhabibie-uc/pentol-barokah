// Pentol Barokah, Sprint 1: masuk pembeli, Atur Jualan, Buka Jualan, QR Rombong, Catat Penjualan.
import qrcode from './vendor/qrcode.mjs';
import * as L from './logic.js';

// ---------- data ----------
// ponytail: data disimpan di localStorage HP masing-masing. Belum ada server, jadi lokasi dan
// stempel belum bisa dilihat pembeli dari HP lain. Pindah ke database server di Sprint 2.
const KUNCI = 'pentol-barokah-v1';
const AWAL = {
  penjual: 'Pak Harun',
  akun: null,
  jadwal: [
    { jam: '06:30', titik: 'Depan SDN' }, { jam: '09:30', titik: 'Keliling Perum Griya' },
    { jam: '12:00', titik: 'Depan SDN' }, { jam: '14:00', titik: 'Warung langganan' }
  ],
  menu: [
    { id: 'kecil', nama: 'Pentol kecil', harga: 1000, tersedia: true },
    { id: 'besar', nama: 'Pentol besar', harga: 3000, tersedia: true },
    { id: 'tahu', nama: 'Tahu isi', harga: 2000, tersedia: true },
    { id: 'paket', nama: 'Paket hemat', harga: 10000, tersedia: true }
  ],
  pelanggan: {},
  penjualan: [],
  jualan: { buka: false, lokasi: null }
};
let data;
try { data = { ...structuredClone(AWAL), ...JSON.parse(localStorage.getItem(KUNCI)) }; } catch { data = structuredClone(AWAL); }
const simpan = () => localStorage.setItem(KUNCI, JSON.stringify(data));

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
  x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
const jam = t => t.replace(':', '.');
const inisial = n => esc((n.replace(/^(Pak|Bu|Mas|Mbak)\s+/i, '')[0] || '?').toUpperCase());
const jamDari = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const atas = (judul, balik) => `<div class="top"><a href="${balik}" aria-label="Kembali">${ik('back')}</a><h1>${judul}</h1></div>`;
const navPenjual = aktif => `<nav class="bawah">${[['jualan', 'Jualan', 'store'], ['atur', 'Atur', 'gear']].map(([h, t, i]) =>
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

// ---------- layar pembeli ----------
function awal() {
  return `<div class="hero"><h1>Pentol Barokah</h1><p>Pentol keliling ${esc(data.penjual)}, sekarang bisa dilacak dan dipesan dari HP.</p></div>
  ${[['pin', 'Lihat posisi rombong', 'Tahu rombong sedang di mana dan kapan lewat.'],
     ['bag', 'Pesan duluan', 'Pilih menu, ambil di titik terdekat.'],
     ['card', 'Kumpulkan stempel', 'Setiap 10x beli, dapat 1 porsi gratis.']].map(([i, j, k]) =>
    `<div class="fitur"><div class="ic">${ik(i)}</div><div><b>${j}</b><p class="mid">${k}</p></div></div>`).join('')}
  <a class="btn" href="#/${data.akun ? 'kartu' : 'masuk'}">Mulai Sekarang</a>
  <p class="mid center" style="margin-top:10px">Tanpa install aplikasi, langsung dari browser</p>
  <p class="center" style="margin-top:28px"><a class="link" href="#/jualan">Saya penjual</a></p>`;
}

let kodeMasuk = null;
function masuk() {
  return `${atas('Masuk', '#/')}
  <h1>Halo! Kenalan dulu, yuk</h1><p class="mid">Cukup nama dan nomor WhatsApp, tanpa password.</p>
  <form id="f">
    <label for="nama">Nama panggilan</label><input id="nama" type="text" maxlength="40" autocomplete="given-name" required>
    <label for="wa">Nomor WhatsApp</label><input id="wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 xxxx xxxx" required>
    <button class="btn sec" id="kirim" type="button">Kirim Kode</button>
    <div id="bagKode" hidden>
      <div class="note">${ik('clock')}<span id="infoKode"></span></div>
      <label for="kode">Masukkan 4 digit kode</label>
      <input id="kode" class="kode" type="text" inputmode="numeric" maxlength="4" autocomplete="one-time-code">
      <button class="btn" type="submit">Masuk</button>
    </div>
  </form>`;
}
function pasangMasuk() {
  $('#kirim').onclick = () => {
    const nama = $('#nama').value.trim(), wa = L.normalisasiWA($('#wa').value);
    if (!nama) return toast('Isi nama panggilan dulu', true);
    if (!wa) return toast('Nomor WhatsApp belum benar, contoh 0812 3456 7890', true);
    // ponytail: belum ada layanan pengirim WhatsApp. Sesuai mitigasi risiko Sprint 1, kode
    // ditampilkan di layar saat uji coba. Ganti dengan WhatsApp API setelah layanan siap.
    kodeMasuk = { nama, wa, kode: String(1000 + Math.floor(Math.random() * 9000)) };
    $('#infoKode').textContent = `Mode uji coba: pengiriman kode lewat WhatsApp belum aktif. Kode kamu ${kodeMasuk.kode}.`;
    $('#bagKode').hidden = false; $('#kirim').textContent = 'Kirim Ulang Kode'; $('#kode').focus();
  };
  $('#f').onsubmit = e => {
    e.preventDefault();
    if (!kodeMasuk || $('#kode').value !== kodeMasuk.kode) return toast('Kode belum cocok', true);
    data.akun = { nama: kodeMasuk.nama, wa: kodeMasuk.wa }; simpan(); kodeMasuk = null;
    location.hash = '#/kartu';
  };
}

function kartu() {
  if (!data.akun) { location.hash = '#/masuk'; return ''; }
  const { nama, wa } = data.akun;
  return `<h1>Halo, ${esc(nama)}</h1><p class="mid">${L.tampilWA(wa)}</p>
  <div class="qrcard" style="margin-top:18px"><b>Kartu Pentol Barokah</b>
    <div class="qrbox">${svgQR(L.kodeKartu(wa, nama)).svg}</div>
    <p>Tunjukkan QR ini ke ${esc(data.penjual)} setiap beli, stempel kamu bertambah otomatis.</p></div>
  <div class="note">${ik('pin')}<span>Posisi rombong, kartu stempel, dan pesan duluan segera hadir di aplikasi ini.</span></div>
  <button class="btn ghost" id="keluar">Keluar</button>`;
}
function pasangKartu() {
  const k = $('#keluar'); if (k) k.onclick = () => { data.akun = null; simpan(); location.hash = '#/'; };
}

// ---------- layar penjual ----------
let pantauGPS = null;
function mulaiGPS() {
  if (pantauGPS !== null || !('geolocation' in navigator)) return;
  pantauGPS = navigator.geolocation.watchPosition(p => {
    data.jualan.lokasi = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy), waktu: Date.now() };
    simpan(); if (location.hash === '#/jualan') tampil();
  }, e => toast(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk berbagi posisi rombong.' : 'Lokasi belum didapat, coba di tempat terbuka.', true),
  { enableHighAccuracy: true, maximumAge: 30000, timeout: 60000 });
}
function hentiGPS() { if (pantauGPS !== null) navigator.geolocation.clearWatch(pantauGPS); pantauGPS = null; }

function jualan() {
  const now = new Date(), r = L.ringkasanHari(data.penjualan, L.tanggalLokal(now));
  const sekarang = L.titikSekarang(data.jadwal, jamDari(now)), next = L.titikBerikutnya(data.jadwal, jamDari(now));
  const lok = data.jualan.lokasi, buka = data.jualan.buka;
  const tglTeks = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  const namaMenu = Object.fromEntries(data.menu.map(m => [m.id, m.nama]));
  return `<div class="row"><div class="ava">${inisial(data.penjual)}</div>
    <div class="grow"><b style="font-size:18px">Halo, ${esc(data.penjual)}</b><p class="mid">${tglTeks}</p></div></div>
  <div class="status ${buka ? 'on' : ''}" style="margin-top:16px">
    <div class="row"><h2 class="grow">${buka ? 'Sedang Jualan' : 'Belum Jualan'}</h2>
      <button class="toggle" id="buka" aria-pressed="${buka}" aria-label="Buka Jualan"></button></div>
    <p>${buka ? (lok ? `Pembeli bisa melihat posisi rombong (terkirim pukul ${jam(jamDari(new Date(lok.waktu)))}). <a href="https://maps.google.com/?q=${lok.lat},${lok.lng}" target="_blank" rel="noopener">Cek di peta</a>` : 'Sedang mencari posisi HP...') : 'Nyalakan saat mulai berangkat, supaya pembeli tahu posisi rombong.'}</p>
    ${sekarang || next ? `<p><b>${sekarang ? `Sekarang di ${esc(sekarang.titik)}` : `Titik pertama: ${esc(next.titik)}, ${jam(next.jam)}`}</b>${sekarang && next ? `<br>Lalu ${esc(next.titik)}, ${jam(next.jam)}` : ''}</p>` : ''}
  </div>
  <div class="stats">${[['Terjual', r.porsi, 'porsi'], ['Omzet', L.rupiah(r.omzet), `${r.transaksi} transaksi`], ['Stempel', r.stempel, 'diberikan']].map(([a, b, c]) =>
    `<div class="card"><span class="mid">${a}</span><b>${b}</b><span class="mid">${c}</span></div>`).join('')}</div>
  <a class="btn big" href="#/catat" style="margin-top:18px">${ik('plus')}Catat Penjualan</a>
  <p class="mid center" style="margin-top:6px">Untuk pembeli langsung di rombong</p>
  <h2>Penjualan hari ini</h2>
  ${r.daftar.length ? `<div class="card list">${r.daftar.slice(-8).reverse().map(j => `<div class="row"><div class="grow">
    <b>${esc(j.wa ? data.pelanggan[j.wa]?.nama || 'Pelanggan' : 'Pembeli umum')}</b>
    <p class="mid">${Object.entries(j.porsi).map(([id, n]) => `${n} ${esc(namaMenu[id] || id).toLowerCase()}`).join(', ')}</p></div>
    <div style="text-align:right"><b>${L.rupiah(j.total)}</b><p class="mid">${jamDari(new Date(j.waktu)).replace(':', '.')} · ${j.bayar === 'qris' ? 'QRIS' : 'Tunai'}</p></div></div>`).join('')}</div>`
    : '<p class="mid">Belum ada penjualan.</p>'}
  ${navPenjual('jualan')}`;
}
function pasangJualan() {
  $('#buka').onclick = () => {
    data.jualan.buka = !data.jualan.buka; simpan();
    data.jualan.buka ? mulaiGPS() : hentiGPS();
    tampil();
  };
}

let catat = null;
const catatBaru = () => ({ mode: 'scan', pembeli: null, porsi: {}, bayar: 'tunai' });
function catatPenjualan() {
  catat ||= catatBaru();
  const menu = data.menu.filter(m => m.tersedia), c = catat;
  const p = c.pembeli, stempel = p ? data.pelanggan[p.wa]?.stempel || 0 : 0;
  const pilihPembeli = p ? `<div class="card row"><div class="ava">${inisial(p.nama)}</div>
      <div class="grow"><b>${esc(p.nama)}</b><p class="mid">Stempel ${L.stempelKartu(stempel)} / ${L.MAKS_STEMPEL}</p></div>
      <button class="link" id="ganti">Ganti</button></div>`
    : c.mode === 'scan' ? `<button class="btn sec" id="scan">${ik('qr')}Scan QR Kartu Pembeli</button><div id="kamera"></div>`
    : c.mode === 'hp' ? `<form id="fHp" class="card"><label for="hp" style="margin-top:0">Nomor WhatsApp pembeli</label>
        <input id="hp" type="tel" inputmode="tel" placeholder="0812 xxxx xxxx"><div id="namaBaru"></div>
        <button class="btn sec">Pilih Pembeli</button></form>`
    : '<p class="mid">Pembeli umum, tanpa stempel.</p>';
  return `${atas('Catat Penjualan', '#/jualan')}
  <label>Pembeli</label>
  <div class="seg">${[['scan', 'Scan QR'], ['hp', 'Nomor HP'], ['umum', 'Umum']].map(([m, t]) =>
    `<button data-mode="${m}" aria-pressed="${c.mode === m}">${t}</button>`).join('')}</div>
  <div style="margin-top:12px">${pilihPembeli}</div>
  <label>Pesanan</label>
  <div class="card list">${menu.map(m => `<div class="row"><div class="grow"><b>${esc(m.nama)}</b><p class="mid">${L.rupiah(m.harga)}</p></div>
    <div class="step"><button data-min="${m.id}" aria-label="Kurangi ${esc(m.nama)}">${ik('minus')}</button>
    <output>${c.porsi[m.id] || 0}</output>
    <button class="plus" data-plus="${m.id}" aria-label="Tambah ${esc(m.nama)}">${ik('plus')}</button></div></div>`).join('') || '<p class="mid">Semua menu sedang tidak tersedia. Atur di menu Atur.</p>'}
    <div class="total"><span>Total</span><span>${L.rupiah(L.totalHarga(data.menu, c.porsi))}</span></div></div>
  <label>Cara bayar</label>
  <div class="seg">${[['tunai', 'Tunai'], ['qris', 'QRIS']].map(([b, t]) => `<button data-bayar="${b}" aria-pressed="${c.bayar === b}">${t}</button>`).join('')}</div>
  <button class="btn" id="simpanJual" ${L.jumlahPorsi(c.porsi) ? '' : 'disabled'}>Simpan Penjualan</button>`;
}
function pasangCatat() {
  const c = catat;
  document.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => { hentiKamera(); c.mode = b.dataset.mode; c.pembeli = null; tampil(); }));
  document.querySelectorAll('[data-bayar]').forEach(b => (b.onclick = () => { c.bayar = b.dataset.bayar; tampil(); }));
  document.querySelectorAll('[data-plus]').forEach(b => (b.onclick = () => { c.porsi[b.dataset.plus] = (c.porsi[b.dataset.plus] || 0) + 1; tampil(); }));
  document.querySelectorAll('[data-min]').forEach(b => (b.onclick = () => { c.porsi[b.dataset.min] = Math.max(0, (c.porsi[b.dataset.min] || 0) - 1); tampil(); }));
  const g = $('#ganti'); if (g) g.onclick = () => { c.pembeli = null; tampil(); };
  const s = $('#scan'); if (s) s.onclick = () => mulaiKamera(h => { hentiKamera(); c.pembeli = { wa: h.wa, nama: data.pelanggan[h.wa]?.nama || h.nama }; tampil(); });
  const f = $('#fHp');
  if (f) {
    $('#hp').oninput = () => {
      const wa = L.normalisasiWA($('#hp').value), lama = wa && data.pelanggan[wa];
      $('#namaBaru').innerHTML = wa && !lama ? '<label for="nm">Nama pembeli (baru)</label><input id="nm" type="text" maxlength="40">'
        : lama ? `<p class="mid" style="margin-top:8px">${esc(lama.nama)}, stempel ${L.stempelKartu(lama.stempel)} / ${L.MAKS_STEMPEL}</p>` : '';
    };
    f.onsubmit = e => {
      e.preventDefault();
      const wa = L.normalisasiWA($('#hp').value);
      if (!wa) return toast('Nomor WhatsApp belum benar', true);
      const nama = data.pelanggan[wa]?.nama || $('#nm')?.value.trim();
      if (!nama) return toast('Isi nama pembeli baru', true);
      c.pembeli = { wa, nama }; tampil();
    };
  }
  $('#simpanJual').onclick = () => {
    if (c.mode !== 'umum' && !c.pembeli) return toast('Pilih pembeli dulu, atau pakai Umum', true);
    const p = c.mode === 'umum' ? null : c.pembeli;
    const { stempel } = L.simpanPenjualan(data, { wa: p?.wa, nama: p?.nama, porsi: c.porsi, bayar: c.bayar, waktu: Date.now() });
    simpan(); catat = catatBaru();
    toast(p ? `Tersimpan. Stempel ${p.nama} otomatis +1 (${L.stempelKartu(stempel)} / ${L.MAKS_STEMPEL})` : 'Tersimpan.');
    location.hash = '#/jualan';
  };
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
async function mulaiKamera(dapat) {
  let baca;
  try { baca = await pembacaQR(); } catch { return toast('Pembaca QR gagal dimuat. Pakai tab Nomor HP.', true); }
  try { aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch { return toast('Kamera tidak bisa dibuka. Izinkan kamera atau pakai Nomor HP.', true); }
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = aliran;
  $('#kamera').replaceChildren(v); await v.play();
  const cari = async () => {
    if (!aliran) return;
    const hasil = (await baca(v)).map(L.bacaKodeKartu).find(Boolean);
    if (!hasil) return setTimeout(cari, 250);
    dapat(hasil);
  };
  cari();
}

function atur() {
  return `<h1>Atur Jualan</h1>
  <div class="note">${ik('clock')}<span>Atur sekali, jadwal dipakai setiap hari dan tampil ke pembeli.</span></div>
  <label for="penjual">Nama penjual</label><input id="penjual" type="text" maxlength="40" value="${esc(data.penjual)}">
  <h2>Titik mangkal rutin</h2>
  <div class="card list">${data.jadwal.map((t, i) => `<div class="row titik"><input type="time" data-jam="${i}" value="${t.jam}" aria-label="Jam">
    <input class="grow" type="text" data-titik="${i}" value="${esc(t.titik)}" aria-label="Nama titik">
    <button class="hapus" data-hapus-titik="${i}" aria-label="Hapus titik">${ik('x')}</button></div>`).join('')}</div>
  <button class="btn sec" id="tambahTitik">${ik('plus')}Tambah Titik</button>
  <h2>Menu & harga</h2>
  <div class="card list">${data.menu.map((m, i) => `<div class="row menu-item"><input class="grow" type="text" data-nama="${i}" value="${esc(m.nama)}" aria-label="Nama menu">
    <input type="number" inputmode="numeric" min="0" step="500" data-harga="${i}" value="${m.harga}" aria-label="Harga">
    <button class="toggle" data-tersedia="${i}" aria-pressed="${m.tersedia}" aria-label="Tersedia"></button></div>`).join('')}</div>
  <p class="mid" style="margin-top:6px">Sakelar oranye = menu tersedia hari ini.</p>
  <button class="btn sec" id="tambahMenu">${ik('plus')}Tambah Menu</button>
  <a class="btn ghost" href="#/qr">${ik('qr')}QR Rombong</a>
  ${navPenjual('atur')}`;
}
function pasangAtur() {
  const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach(el => el.addEventListener(ev, () => { fn(el); simpan(); }));
  $('#penjual').onchange = e => { data.penjual = e.target.value.trim() || AWAL.penjual; simpan(); };
  on('[data-jam]', 'change', el => { data.jadwal[el.dataset.jam].jam = el.value || '00:00'; });
  on('[data-titik]', 'change', el => { data.jadwal[el.dataset.titik].titik = el.value.trim() || 'Titik'; });
  on('[data-nama]', 'change', el => { data.menu[el.dataset.nama].nama = el.value.trim() || 'Menu'; });
  on('[data-harga]', 'change', el => { data.menu[el.dataset.harga].harga = Math.max(0, Math.round(+el.value || 0)); });
  on('[data-tersedia]', 'click', el => { const m = data.menu[el.dataset.tersedia]; m.tersedia = !m.tersedia; el.setAttribute('aria-pressed', m.tersedia); });
  on('[data-hapus-titik]', 'click', el => { data.jadwal.splice(el.dataset.hapusTitik, 1); tampil(); });
  $('#tambahTitik').onclick = () => { data.jadwal.push({ jam: '15:00', titik: 'Titik baru' }); simpan(); tampil(); };
  $('#tambahMenu').onclick = () => { data.menu.push({ id: 'm' + Date.now(), nama: 'Menu baru', harga: 1000, tersedia: true }); simpan(); tampil(); };
}

function qrRombong() {
  return `${atas('QR Rombong', '#/atur')}
  <div class="qrcard"><b style="font-size:22px">Kartu Stempel</b><p>Pentol Barokah · ${esc(data.penjual)}</p>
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
  g.fillStyle = '#FFEDD5'; g.font = '600 44px "Plus Jakarta Sans", sans-serif'; g.fillText('Pentol Barokah · ' + data.penjual, W / 2, 255);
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
  '#/': [awal], '#/masuk': [masuk, pasangMasuk], '#/kartu': [kartu, pasangKartu],
  '#/jualan': [jualan, pasangJualan], '#/catat': [catatPenjualan, pasangCatat], '#/atur': [atur, pasangAtur], '#/qr': [qrRombong, pasangQR]
};
function tampil() {
  const [html, pasang] = LAYAR[location.hash] || LAYAR['#/'];
  hentiKamera();
  $('#app').innerHTML = html();
  pasang?.();
}
addEventListener('hashchange', () => { tampil(); scrollTo(0, 0); });
if (data.jualan.buka) mulaiGPS();
tampil();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
