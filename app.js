// Pentol Barokah: aplikasi pembeli dan penjual (Sprint 2).
import qrcode from './vendor/qrcode.mjs';
import * as L from './logic.js';
import * as db from './db.js';

// ---------- data ----------
// Data penjual (nama, jadwal, menu, status, lokasi) ada di server. Salinannya disimpan di HP
// supaya aplikasi tetap tampil saat sinyal hilang. Akun, favorit, dan keranjang pembeli cukup di HP pembeli.
const KUNCI = 'pentol-barokah-v2';
const AWAL = { penjual: { nama: 'Pak Harun', jualan: false, jadwal: [], menu: [] }, akun: null, favorit: null, keranjang: {}, pesanan: [], riwayat: [] };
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
// Kartu, riwayat stempel, dan pesanan milik pembeli yang sedang masuk.
async function muatPembeli() {
  if (!data.akun) return;
  const wa = data.akun.wa;
  const [k, r, o] = await Promise.all([db.rpc('kartu', { p_wa: wa }), db.rpcSemua('riwayat_stempel', { p_wa: wa }), db.rpcSemua('pesanan_saya', { p_wa: wa })].map(p => p.catch(() => null)));
  if (!data.akun || data.akun.wa !== wa) return;
  if (k) Object.assign(data.akun, k);
  if (r) data.riwayat = r;
  if (o) data.pesanan = o;
  simpan();
}

// ---------- bantuan tampilan ----------
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IK = {
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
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
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-8M21 20H3"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  chat: '<path d="M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z"/>',
  wallet: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>'
};
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
const jam = t => String(t).replace(':', '.');
const inisial = n => esc((String(n).replace(/^(Pak|Bu|Mas|Mbak)\s+/i, '')[0] || '?').toUpperCase());
const jamDari = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const jamKini = () => jamDari(new Date());
const tgl = d => d.toLocaleDateString('sv-SE');      // YYYY-MM-DD menurut jam HP (WIB)
const hariIni = () => tgl(new Date());
const besok = () => tgl(new Date(Date.now() + 864e5));
const namaHari = t => t === hariIni() ? 'Hari ini' : t === besok() ? 'Besok' : new Date(t + 'T00:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const tanggalPanjang = iso => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const lamaMenit = m => m >= 60 ? `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ''}` : `${m} menit`;
const atas = (judul, balik) => `<div class="top"><a href="${balik}" aria-label="Kembali">${ik('back')}</a><h1>${judul}</h1></div>`;
const badge = (teks, jenis = '') => `<span class="badge ${jenis}">${esc(teks)}</span>`;
const nav = (daftar, aktif) => `<nav class="bawah">${daftar.map(([h, t, i, n]) =>
  `<a href="#/${h}" ${h === aktif ? 'aria-current="page"' : ''}>${ik(i)}${t}${n ? `<span class="titik-merah">${n}</span>` : ''}</a>`).join('')}</nav>`;
const navPembeli = aktif => nav([['beranda', 'Beranda', 'home'], ['pesan', 'Pesan', 'bag'], ['kartu', 'Kartu', 'card'], ['akun', 'Akun', 'user']], aktif);
let jumlahBaru = 0;
const navPenjual = aktif => nav([['jualan', 'Jualan', 'store'], ['pesanan', 'Pesanan', 'list', jumlahBaru], ['rekap', 'Rekap', 'chart'], ['atur', 'Atur', 'gear']], aktif);
const svgQR = (teks, warna = '#1C1917') => {
  const q = qrcode(0, 'M'); q.addData(teks); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { n, q, svg: `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Kode QR"><path d="${d}" fill="${warna}"/></svg>` };
};
const peta = (lat, lng, kelas = 'peta', zoom = 0.006) => `<iframe class="${kelas}" title="Peta posisi rombong" loading="lazy"
  src="https://www.openstreetmap.org/export/embed.html?bbox=${lng - zoom},${lat - zoom * 0.7},${lng + zoom},${lat + zoom * 0.7}&marker=${lat},${lng}"></iframe>`;
const linkMaps = (lat, lng) => `https://maps.google.com/?q=${lat},${lng}`;
let timerToast;
function toast(teks, err) {
  const t = $('#toast'); t.textContent = teks; t.className = err ? 'err' : ''; t.hidden = false;
  clearTimeout(timerToast); timerToast = setTimeout(() => (t.hidden = true), 3500);
}
const urlApp = () => location.origin + location.pathname;
const titikHariIni = () => {
  const now = jamKini();
  return { sekarang: L.titikSekarang(pj().jadwal, now), next: L.titikBerikutnya(pj().jadwal, now) };
};
const ringkasIsi = isi => isi.map(i => `${i.jumlah} ${esc(i.nama.toLowerCase())}`).join(', ');
const STATUS = { baru: ['Baru', 'kuning'], disiapkan: ['Disiapkan', ''], siap: ['Siap diambil', 'hijau'], selesai: ['Selesai', 'hijau'], ditolak: ['Ditolak', 'merah'], batal: ['Dibatalkan', 'abu'] };
const aktif = o => ['baru', 'disiapkan', 'siap'].includes(o.status);
const namaFav = () => data.favorit?.split('|').slice(1).join('|');

// ---------- notifikasi (Web Push) ----------
const bisaPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
const kunciVapid = b => Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function aktifkanPush() {
  if (!bisaPush || !db.VAPID_PUBLIK || !data.akun) return false;
  if (await Notification.requestPermission() !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunciVapid(db.VAPID_PUBLIK) });
    const j = sub.toJSON();
    await db.rpc('langganan_simpan', { p_wa: data.akun.wa, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_titik: data.favorit });
    data.push = true; simpan(); return true;
  } catch { return false; }
}
const pushAktif = () => bisaPush && data.push && Notification.permission === 'granted';
const saranPasang = () => iPhone && !terpasang()
  ? 'Di iPhone, pasang aplikasi ke Layar Utama dulu (tombol Bagikan, lalu Tambahkan ke Layar Utama) supaya pengingat bisa muncul.'
  : 'Browser ini belum bisa menampilkan pengingat. Coba buka lewat Chrome.';

// ---------- layar pembeli ----------
function awal() {
  return `<div class="hero"><h1>Pentol Barokah</h1><p>Pentol keliling ${esc(pj().nama)}, sekarang bisa dilacak dan dipesan dari HP.</p></div>
  ${[['pin', 'Lihat posisi rombong', 'Tahu rombong sedang di mana dan kapan lewat.'],
     ['bag', 'Pesan duluan', 'Pilih menu, ambil di titik terdekat.'],
     ['card', 'Kumpulkan stempel', 'Setiap 10x beli, dapat 1 porsi gratis.']].map(([i, j, k]) =>
    `<div class="fitur"><div class="ic">${ik(i)}</div><div><b>${j}</b><p class="mid">${k}</p></div></div>`).join('')}
  <a class="btn" href="#/${data.akun ? 'beranda' : 'masuk'}">Mulai Sekarang</a>
  <p class="mid center" style="margin-top:10px">Tanpa install aplikasi, langsung dari browser</p>
  <p class="center" style="margin-top:28px"><a class="link" href="#/jualan">Saya penjual</a></p>`;
}

let tujuanPembeli = null;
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
      Object.assign(data, { akun: { wa, nama: k.nama, stempel: k.stempel, voucher: k.voucher }, pesanan: [], riwayat: [], push: false });
      simpan();
      location.hash = tujuanPembeli || '#/beranda'; tujuanPembeli = null;
    } catch (err) { toast(err.message, true); }
  };
}

// Titik yang ditunggu pembeli: titik favorit kalau belum lewat, selain itu titik sekarang atau berikutnya.
function titikTujuan() {
  const daftar = L.statusJadwal(pj().jadwal, jamKini());
  return daftar.find(t => L.kunciTitik(t) === data.favorit && t.label !== 'Selesai')
    || daftar.find(t => t.label === 'Sekarang') || daftar.find(t => t.label === 'Berikutnya') || null;
}
function perkiraan() {
  const p = pj(), t = titikTujuan();
  if (!t) {
    const pertama = [...p.jadwal].sort((a, b) => a.jam.localeCompare(b.jam))[0];
    return { besar: 'Sudah selesai hari ini', kecil: pertama ? `Besok mulai ${jam(pertama.jam)} di ${pertama.titik}` : 'Jadwal belum diisi penjual.' };
  }
  const fav = L.kunciTitik(t) === data.favorit, menit = L.menitMenuju(t.jam, jamKini());
  const m = p.jualan && t.lat != null && p.lat != null ? L.jarakMeter(p.lat, p.lng, t.lat, t.lng) : null;
  const besar = m !== null && m <= 150 ? 'Rombong di sini' : t.label === 'Sekarang' ? (p.jualan ? 'Rombong di sini sekarang' : 'Jadwalnya sekarang') : `± ${lamaMenit(menit)} lagi`;
  const jarak = m !== null && m > 150 ? `Posisi rombong sekitar ${m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 50) * 50 + ' m'} dari titik ini.` : '';
  return { besar, kecil: `${t.label === 'Sekarang' ? 'di' : 'sampai di'} ${fav ? 'titikmu, ' : ''}${t.titik} (${jam(t.jam)})`, jarak };
}
function beranda() {
  const p = pj(), { nama, stempel = 0, voucher = 0 } = data.akun, { sekarang } = titikHariIni(), e = perkiraan();
  const LABEL = { Selesai: 'abu', Sekarang: 'hijau', Berikutnya: 'kuning', Nanti: '' };
  const menit = p.lokasi_at ? L.menitLalu(p.lokasi_at, Date.now()) : null;
  return `<div class="row"><div class="ava">${inisial(nama)}</div>
    <div class="grow"><b style="font-size:18px">Halo, ${esc(nama)}</b><p class="mid">Mau jajan pentol hari ini?</p></div>
    <a class="lonceng ${data.favorit ? 'on' : ''}" href="#/lokasi" aria-label="Lokasi dan pengingat">${ik('bell')}</a></div>
  ${data.pesanan.filter(aktif).map(o => `<a class="pita" href="#/status/${o.id}">${ik('bag')}<span class="grow">Pesanan #${o.id} · ${STATUS[o.status][0]}</span>${ik('next')}</a>`).join('')}
  <div class="card" style="margin-top:14px">
    <div class="row">${p.jualan ? badge('● Sedang jualan', 'hijau') : badge('Belum jualan', 'abu')}
      <span class="grow"></span>${sekarang ? `<span class="mid">Sekarang: ${esc(sekarang.titik)}</span>` : ''}</div>
    <div class="eta"><b>${esc(e.besar)}</b><p class="mid">${esc(e.kecil)}</p>${e.jarak ? `<p class="mid">${e.jarak}</p>` : ''}</div>
    ${p.jualan && p.lat != null ? `<a class="peta-kecil" href="#/lokasi" aria-label="Buka peta penuh">${peta(p.lat, p.lng)}</a>
      <p class="mid">Posisi terkirim ${menit < 1 ? 'baru saja' : menit + ' menit lalu'}</p>` : ''}
    ${namaFav() ? `<p class="pengingat">${ik('bell')}${pushAktif() ? 'Pengingat aktif' : 'Titik favorit'}: ${esc(namaFav())}</p>` : ''}
  </div>
  <div class="row" style="margin-top:20px"><h2 class="grow" style="margin:0">Jadwal hari ini</h2><a class="link" href="#/lokasi">Lihat semua</a></div>
  <div class="card list" style="margin-top:10px">${L.statusJadwal(p.jadwal, jamKini()).map(t => `<div class="row"><b style="width:50px">${jam(t.jam)}</b><span class="grow">${esc(t.titik)}</span>${badge(t.label, LABEL[t.label])}</div>`).join('') || '<p class="mid">Jadwal belum diisi.</p>'}</div>
  <a class="kartu-mini" href="#/kartu"><div class="row">${ik('card')}<b class="grow">Kartu Stempel ${stempel} / ${L.MAKS_STEMPEL}</b>${ik('next')}</div>
    <div class="progres"><span style="width:${stempel * 10}%"></span></div>
    <p class="mid">${voucher ? `Kamu punya ${voucher} voucher porsi gratis` : `${L.MAKS_STEMPEL - stempel} kali lagi dapat 1 porsi gratis`}</p></a>
  <a class="btn" href="#/pesan">${ik('bag')}Pesan Duluan</a>
  ${navPembeli('beranda')}`;
}

function lokasi() {
  const p = pj(), now = jamKini(), menit = p.lokasi_at ? L.menitLalu(p.lokasi_at, Date.now()) : null;
  const ket = t => {
    if (L.kunciTitik(t) === data.favorit && t.label !== 'Selesai') return `Titik favoritmu${t.label === 'Sekarang' ? ', jadwalnya sekarang' : `, ± ${lamaMenit(L.menitMenuju(t.jam, now))} lagi`}`;
    return { Selesai: 'Sudah lewat', Sekarang: p.jualan ? 'Rombong dijadwalkan di sini sekarang' : 'Jadwalnya sekarang', Berikutnya: 'Berikutnya', Nanti: 'Nanti' }[t.label];
  };
  return `${atas('Lokasi & Jadwal', '#/beranda')}
  ${p.lat != null ? `${peta(p.lat, p.lng, 'peta besar', 0.008)}
    <p class="mid">${p.jualan ? `Posisi rombong ${menit < 1 ? 'baru saja' : menit + ' menit lalu'}.` : `${esc(p.nama)} sedang tidak berjualan. Ini posisi terakhirnya.`}
    <a class="link" href="${linkMaps(p.lat, p.lng)}" target="_blank" rel="noopener">Buka di Google Maps</a></p>`
    : `<div class="note">${ik('pin')}<span>Posisi rombong belum terkirim. Lihat jadwal titik mangkal di bawah.</span></div>`}
  <h2>Titik mangkal hari ini</h2>
  <div class="card list garis-waktu">${L.statusJadwal(p.jadwal, now).map(t => {
    const k = L.kunciTitik(t), fav = k === data.favorit;
    return `<div class="row ${t.label === 'Sekarang' ? 'kini' : ''} ${t.label === 'Selesai' ? 'lewat' : ''}">
    <span class="bulat"></span><div class="grow"><b>${jam(t.jam)} ${esc(t.titik)}</b><p class="mid">${ket(t)}</p></div>
    <button class="lonceng ${fav ? 'on' : ''}" data-fav="${esc(k)}" aria-pressed="${fav}" aria-label="Jadikan ${esc(t.titik)} ${jam(t.jam)} titik favorit dan ingatkan saya">${ik('bell')}</button></div>`;
  }).join('') || '<p class="mid">Jadwal belum diisi.</p>'}</div>
  <p class="mid" style="margin-top:8px">Ketuk lonceng di titikmu: titik itu jadi favorit dan kamu diingatkan saat rombong mendekat.</p>
  ${!bisaPush ? `<div class="note">${ik('bell')}<span>${saranPasang()}</span></div>` : ''}`;
}
function pasangLokasi() {
  $$('[data-fav]').forEach(b => (b.onclick = async () => {
    const k = b.dataset.fav, lepas = data.favorit === k;
    data.favorit = lepas ? null : k; simpan(); tampil();
    if (lepas) { if (data.push) await aktifkanPush(); return toast('Titik favorit dilepas'); }
    const ok = await aktifkanPush();
    toast(ok ? `Kamu akan diingatkan saat rombong dekat ${namaFav()}` : `${namaFav()} jadi titik favorit. Pengingat belum bisa menyala di HP ini.`, !ok);
    tampil();
  }));
}

// ---------- pre-order: Menu, Checkout, Status Pesanan ----------
let filterMenu = 'Semua';
function pesan() {
  const menu = pj().menu.filter(m => m.tersedia), k = data.keranjang;
  const kategori = ['Semua', ...new Set(menu.map(m => L.kategori(m.nama)))];
  if (!kategori.includes(filterMenu)) filterMenu = 'Semua';
  const n = L.jumlahPorsi(k), total = L.totalHarga(menu, k);
  return `<h1>Menu Hari Ini</h1><p class="mid">Ketuk + untuk menambah porsi, lalu tekan Lanjut</p>
  <div class="chips">${kategori.map(c => `<button data-kat="${esc(c)}" aria-pressed="${c === filterMenu}">${esc(c)}</button>`).join('')}</div>
  ${menu.filter(m => filterMenu === 'Semua' || L.kategori(m.nama) === filterMenu).map(m => `<div class="card menu-kartu"><div class="foto">${esc(L.kategori(m.nama)[0])}</div>
    <div class="grow"><b>${esc(m.nama)}</b><p class="harga">${L.rupiah(m.harga)}</p></div>
    <div class="step"><button data-min="${esc(m.id)}" aria-label="Kurangi ${esc(m.nama)}">${ik('minus')}</button>
      <output>${k[m.id] || 0}</output><button class="plus" data-plus="${esc(m.id)}" aria-label="Tambah ${esc(m.nama)}">${ik('plus')}</button></div></div>`).join('')
    || `<div class="note">${ik('bag')}<span>Belum ada menu yang tersedia hari ini.</span></div>`}
  <div class="ruang-keranjang"></div>
  <div class="keranjang"><div class="grow"><span>${n} item</span><b>${L.rupiah(total)}</b></div>
    <a class="btn kecil" href="#/checkout" ${n ? '' : 'aria-disabled="true"'}>Lanjut</a></div>
  ${navPembeli('pesan')}`;
}
function pasangPesan() {
  const k = data.keranjang;
  $$('[data-kat]').forEach(b => (b.onclick = () => { filterMenu = b.dataset.kat; tampil(); }));
  $$('[data-plus]').forEach(b => (b.onclick = () => { k[b.dataset.plus] = Math.min(50, (k[b.dataset.plus] || 0) + 1); simpan(); tampil(); }));
  $$('[data-min]').forEach(b => (b.onclick = () => { k[b.dataset.min] = Math.max(0, (k[b.dataset.min] || 0) - 1); if (!k[b.dataset.min]) delete k[b.dataset.min]; simpan(); tampil(); }));
  $('.keranjang a').onclick = e => { if (!L.jumlahPorsi(k)) { e.preventDefault(); toast('Pilih menu dulu dengan tombol +', true); } };
}

let bayar = 'tunai', qris = null;
const teksTombolPesan = () => `${bayar === 'qris' ? 'Sudah Bayar, Pesan' : 'Pesan'} · ${L.rupiah(L.totalHarga(pj().menu.filter(m => m.tersedia), data.keranjang))}`;
function checkout() {
  const p = pj(), menu = p.menu.filter(m => m.tersedia && data.keranjang[m.id]);
  if (!menu.length) { location.hash = '#/pesan'; return ''; }
  const total = L.totalHarga(menu, data.keranjang), pilihan = L.pilihanAmbil(p.jadwal, jamKini(), hariIni(), besok());
  const pilih = Math.max(0, pilihan.findIndex(t => L.kunciTitik(t) === data.favorit));
  return `${atas('Checkout', '#/pesan')}
  <div class="card"><b>Pesananmu</b>
    ${menu.map(m => `<div class="row baris"><span class="grow">${data.keranjang[m.id]}x ${esc(m.nama)}</span><span>${L.rupiah(m.harga * data.keranjang[m.id])}</span></div>`).join('')}
    <div class="total"><span>Total</span><span>${L.rupiah(total)}</span></div></div>
  <form id="fc">
    <label for="ambil">Ambil di titik</label>
    <select id="ambil">${pilihan.map((t, i) => `<option value="${i}" ${i === pilih ? 'selected' : ''}>${t.hari} · ${jam(t.jam)} ${esc(t.titik)}</option>`).join('')}</select>
    <label>Jam ambil</label><p class="kotak" id="jamAmbil">${ik('clock')}${pilihan.length ? L.jamAmbil(pilihan[pilih].jam) : '-'}</p>
    <label>Cara bayar</label>
    <div class="pilih-bayar">${[['qris', 'QRIS', 'Bayar sekarang', 'qr'], ['tunai', 'Tunai', 'Bayar saat ambil', 'wallet']].map(([v, t, s, i]) =>
      `<button type="button" data-bayar="${v}" aria-pressed="${bayar === v}">${ik(i)}<b>${t}</b><span>${s}</span></button>`).join('')}</div>
    <div id="qris"></div>
    <label for="catatan">Catatan untuk penjual</label><input id="catatan" type="text" maxlength="120" placeholder="Contoh: sambal dipisah ya, Pak">
    <button class="btn" id="kirimPesan" ${pilihan.length ? '' : 'disabled'}>${teksTombolPesan()}</button>
  </form>
  <p class="mid center" style="margin-top:8px">Stempel otomatis +1 setelah pesanan selesai</p>`;
}
async function gambarQris() {
  if (!$('#qris')) return;
  if (bayar !== 'qris') { $('#qris').innerHTML = ''; return; }
  if (qris === null) {
    $('#qris').innerHTML = '<p class="mid" style="margin-top:8px">Memuat QRIS...</p>';
    try { qris = (await db.baca('penjual?id=eq.1&select=qris'))[0]?.qris || ''; } catch { qris = ''; }
  }
  if (!$('#qris') || bayar !== 'qris') return;
  $('#qris').innerHTML = qris
    ? `<div class="card center qris"><img src="${esc(qris)}" alt="QRIS ${esc(pj().nama)}"><p class="mid">Scan dengan aplikasi bank atau e-wallet, bayar sesuai total, lalu tekan Sudah Bayar. ${esc(pj().nama)} akan mengecek pembayaranmu.</p></div>`
    : `<div class="note">${ik('qr')}<span>${esc(pj().nama)} belum memasang QRIS di aplikasi. Bayar QRIS langsung di rombong saat ambil, atau pilih Tunai.</span></div>`;
}
function pasangCheckout() {
  if (!$('#fc')) return;
  const pilihan = L.pilihanAmbil(pj().jadwal, jamKini(), hariIni(), besok());
  $('#ambil').onchange = e => { $('#jamAmbil').innerHTML = ik('clock') + L.jamAmbil(pilihan[e.target.value].jam); };
  $$('[data-bayar]').forEach(b => (b.onclick = () => {
    bayar = b.dataset.bayar;
    $$('[data-bayar]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#kirimPesan').textContent = teksTombolPesan();
    gambarQris();
  }));
  gambarQris();
  $('#fc').onsubmit = async e => {
    e.preventDefault();
    const t = pilihan[$('#ambil').value], tombol = $('#kirimPesan');
    tombol.disabled = true;
    try {
      const o = await db.rpc('buat_pesanan', { p_wa: data.akun.wa, p_porsi: data.keranjang, p_titik: t.titik, p_jam: t.jam, p_tanggal: t.tanggal, p_bayar: bayar, p_catatan: $('#catatan').value });
      data.keranjang = {}; data.pesanan = [o, ...data.pesanan]; simpan();
      location.hash = '#/status/' + o.id;
    } catch (err) { tombol.disabled = false; toast(err.message, true); }
  };
}

function statusPesanan(id) {
  const o = data.pesanan.find(x => String(x.id) === id), p = pj();
  if (!o) return `${atas('Status Pesanan', '#/beranda')}<p class="mid">Memuat pesanan...</p>`;
  const ke = ['baru', 'disiapkan', 'siap', 'selesai'].indexOf(o.status);
  const langkah = [['Pesanan diterima', jam(jamDari(new Date(o.dibuat))), ke >= 0],
    ['Pembayaran lunas', o.bayar === 'qris' ? 'QRIS' : 'tunai saat ambil', o.lunas],
    ['Sedang disiapkan', '', ke >= 1], ['Siap diambil di titik', `± ${jam(o.jam)}`, ke >= 2], ['Selesai, stempel +1', '', ke >= 3]];
  const e = perkiraan();
  const pesanWA = encodeURIComponent(`Halo ${p.nama}, saya ${data.akun.nama}. Pesanan #${o.id}, ambil di ${o.titik} ${jam(o.jam)}.`);
  return `${atas('Status Pesanan', '#/beranda')}
  ${o.status === 'selesai' ? `<div class="pesan-ok">${ik('check')}<div><b>Pesanan selesai</b><p>Stempel kamu bertambah 1.</p></div></div>`
    : o.status === 'ditolak' ? `<div class="pesan-err">${ik('x')}<div><b>Pesanan ditolak</b><p>Maaf, ${esc(p.nama)} tidak bisa melayani pesanan ini. Silakan beli langsung di rombong.</p></div></div>`
    : o.bayar === 'qris' && o.lunas ? `<div class="pesan-ok">${ik('check')}<div><b>Pembayaran QRIS diterima</b><p>${esc(p.nama)} sudah mengecek pembayaranmu.</p></div></div>` : ''}
  <div class="card"><div class="row"><b class="grow" style="font-size:17px">Pesanan #${o.id}</b>${badge(...STATUS[o.status])}</div>
    <p class="mid">Ambil di ${esc(o.titik)}, ${namaHari(o.tanggal).toLowerCase()} ${L.jamAmbil(o.jam)}</p>
    <p style="margin-top:8px">${ringkasIsi(o.isi)}</p><div class="total"><span>Total</span><span>${L.rupiah(o.total)}</span></div>
    ${o.catatan ? `<p class="mid" style="margin-top:6px">Catatan: ${esc(o.catatan)}</p>` : ''}
    ${['ditolak', 'batal'].includes(o.status) ? '' : `<div class="langkah">${langkah.map(([t, s, ok]) => `<div class="${ok ? 'ok' : ''}"><span>${ok ? ik('check') : ''}</span><b class="grow">${t}</b><small>${s}</small></div>`).join('')}</div>`}</div>
  ${p.jualan && p.lat != null && aktif(o) ? `${peta(p.lat, p.lng)}<p class="mid">${esc(e.besar)} ${esc(e.kecil)}</p>` : ''}
  <div class="dua">${p.wa ? `<a class="btn ghost" href="https://wa.me/${esc(p.wa)}?text=${pesanWA}" target="_blank" rel="noopener">${ik('chat')}Chat Penjual</a>` : ''}
    <a class="btn" href="#/lokasi">${ik('pin')}Lihat Lokasi</a></div>
  ${aktif(o) && bisaPush && !pushAktif() ? `<button class="btn sec" id="kabari">${ik('bell')}Kabari saya saat pesanan siap</button>` : ''}
  ${o.status === 'baru' ? '<p class="center" style="margin-top:12px"><button class="link merah" id="batal">Batalkan pesanan</button></p>' : ''}`;
}
function pasangStatus(id) {
  const k = $('#kabari');
  if (k) k.onclick = async () => { const ok = await aktifkanPush(); toast(ok ? 'Kamu akan dikabari saat pesanan siap' : saranPasang(), !ok); tampil(); };
  const b = $('#batal');
  if (b) b.onclick = async () => {
    if (!confirm('Batalkan pesanan ini?')) return;
    try { const o = await db.rpc('batal_pesanan', { p_wa: data.akun.wa, p_id: +id }); data.pesanan = data.pesanan.map(x => (x.id === o.id ? o : x)); simpan(); tampil(); toast('Pesanan dibatalkan'); }
    catch (e) { toast(e.message, true); }
  };
}

// ---------- Kartu Stempel, voucher, usulan rasa, akun ----------
const sampaiVoucher = () => data.akun.voucher_sampai ? tanggalPanjang(data.akun.voucher_sampai) : '30 hari lagi';
function kartu() {
  const { nama, wa, stempel = 0, voucher = 0 } = data.akun;
  return `<h1>Kartu Stempel</h1>
  <div class="kartu-besar"><small>PENTOL BAROKAH</small><b>${esc(nama)}</b>
    <div class="stempel">${Array.from({ length: L.MAKS_STEMPEL }, (_, i) => `<span class="${i < stempel ? 'isi' : ''}">${i < stempel ? ik('check') : i === L.MAKS_STEMPEL - 1 ? ik('gift') : ''}</span>`).join('')}</div>
    <p>${stempel} / ${L.MAKS_STEMPEL} · ${L.MAKS_STEMPEL - stempel} kali lagi dapat 1 porsi gratis</p></div>
  ${voucher ? `<a class="pesan-ok" href="#/voucher">${ik('gift')}<div class="grow"><b>Kamu punya ${voucher} voucher porsi gratis</b><p>Berlaku sampai ${sampaiVoucher()}. Ketuk untuk melihat.</p></div></a>` : ''}
  <div class="card row qr-kecil"><div class="qrbox">${svgQR(L.kodeKartu(wa, nama)).svg}</div>
    <div class="grow"><b>QR Kartu Kamu</b><p class="mid">Tunjukkan ke ${esc(pj().nama)} saat beli langsung di rombong. Stempel masuk otomatis, tunai atau QRIS.</p></div></div>
  <h2>Riwayat stempel</h2>
  <div class="card list">${data.riwayat.map(r => `<div class="row">${ik(r.jenis === 'voucher' ? 'gift' : r.keterangan?.startsWith('Pre-order') ? 'bag' : 'card')}
    <span class="grow">${new Date(r.waktu).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} · ${esc(r.keterangan || 'Beli di rombong')}</span>
    <b class="${r.jenis === 'voucher' ? 'oranye' : 'hijau'}">${r.jenis === 'voucher' ? 'gratis' : '+1'}</b></div>`).join('') || '<p class="mid">Belum ada stempel. Tunjukkan QR di atas saat beli.</p>'}</div>
  <a class="btn ghost" href="#/usul">${ik('chat')}Usulkan Varian Rasa Baru</a>
  ${navPembeli('kartu')}`;
}
function voucher() {
  const { nama, wa, voucher: n = 0 } = data.akun;
  if (!n) { location.hash = '#/kartu'; return ''; }
  return `${atas('', '#/kartu')}
  <div class="center selamat"><div class="hadiah">${ik('gift')}</div><h1>Selamat, ${esc(nama)}!</h1>
    <p class="mid">Kartu stempelmu sudah penuh. Satu porsi gratis sudah menunggu.</p></div>
  <div class="voucher-besar"><div class="grow"><small>VOUCHER</small><b>${n} Porsi Gratis</b>
    <p class="mid">Pilih menunya saat beli di rombong</p><p style="margin-top:8px"><b>Berlaku sampai ${sampaiVoucher()}</b></p></div>
    <div><div class="qrbox">${svgQR(L.kodeKartu(wa, nama)).svg}</div><p class="mid center">Scan oleh penjual</p></div></div>
  <a class="btn" href="#/kartu">Pakai Saat Beli Berikutnya</a>
  <a class="btn ghost" href="#/usul">${ik('chat')}Usulkan Varian Rasa Baru</a>
  <p class="mid center" style="margin-top:10px">Kartu baru otomatis dimulai dari 0 / ${L.MAKS_STEMPEL}</p>`;
}
function usul() {
  return `${atas('Usulkan Varian Rasa', '#/kartu')}
  <p class="mid">Ada rasa yang ingin kamu coba? Usulanmu langsung sampai ke ${esc(pj().nama)}.</p>
  <form id="fu"><label for="isi">Usulan rasa</label>
    <textarea id="isi" maxlength="200" rows="4" placeholder="Contoh: pentol mercon, tambahan balungan" required></textarea>
    <button class="btn">Kirim Usulan</button></form>`;
}
function pasangUsul() {
  $('#fu').onsubmit = async e => {
    e.preventDefault();
    const isi = $('#isi').value.trim();
    if (isi.length < 3) return toast('Tulis usulannya dulu', true);
    try { await db.rpc('usul', { p_wa: data.akun.wa, p_isi: isi }); toast(`Terima kasih, usulanmu sampai ke ${pj().nama}`); location.hash = '#/kartu'; }
    catch (err) { toast(err.message, true); }
  };
}
function akun() {
  const { nama, wa } = data.akun;
  return `<h1>Akun</h1>
  <div class="card row"><div class="ava">${inisial(nama)}</div><div class="grow"><b>${esc(nama)}</b><p class="mid">${L.tampilWA(wa)}</p></div></div>
  <h2>Pesanan saya</h2>
  <div class="card list">${data.pesanan.map(o => `<a class="row" href="#/status/${o.id}"><div class="grow"><b>#${o.id} · ${namaHari(o.tanggal)} ${jam(o.jam)}</b>
    <p class="mid">${ringkasIsi(o.isi)} · ${L.rupiah(o.total)}</p></div>${badge(...STATUS[o.status])}</a>`).join('') || '<p class="mid">Belum ada pesanan.</p>'}</div>
  <h2>Pengingat</h2>
  <div class="card"><p>${namaFav() ? `Titik favorit: <b>${esc(namaFav())}</b>. ${pushAktif() ? 'Pengingat menyala.' : 'Pengingat belum menyala.'}` : 'Belum ada titik favorit.'}</p>
    ${bisaPush ? '' : `<p class="mid" style="margin-top:6px">${saranPasang()}</p>`}
    <a class="btn sec" href="#/lokasi">${ik('bell')}Atur di Lokasi & Jadwal</a></div>
  ${terpasang() ? '' : `<h2>Pasang di layar utama</h2><div class="card"><p class="mid">${iPhone
    ? 'Di Safari, ketuk tombol Bagikan lalu pilih Tambahkan ke Layar Utama.'
    : 'Di Chrome, ketuk titik tiga di kanan atas lalu pilih Tambahkan ke layar utama atau Instal aplikasi.'} Aplikasi jadi lebih cepat dibuka dan pengingat bisa muncul.</p></div>`}
  <a class="btn ghost" href="#/usul">${ik('chat')}Usulkan Varian Rasa</a>
  <button class="btn ghost" id="keluar">Keluar</button>
  ${navPembeli('akun')}`;
}
function pasangAkun() {
  $('#keluar').onclick = () => { Object.assign(data, { akun: null, favorit: null, pesanan: [], riwayat: [], keranjang: {}, push: false }); simpan(); location.hash = '#/'; };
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
  pantauGPS = navigator.geolocation.watchPosition(async pos => {
    // ponytail: kirim paling sering 30 detik sekali. Saat layar mati browser berhenti mengirim (lihat #13).
    if (Date.now() - kirimTerakhir < 30000) return;
    kirimTerakhir = Date.now();
    await ubah({ lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: Math.round(pos.coords.accuracy), lokasi_at: new Date().toISOString() });
    db.fungsi('kabar', { jenis: 'lokasi' }).catch(() => {});   // ingatkan pembeli yang titik favoritnya didekati
    if (location.hash === '#/jualan') tampil();
  }, e => toast(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi supaya pembeli tahu posisi rombong.' : 'Lokasi belum didapat, coba di tempat terbuka.', true),
  { enableHighAccuracy: true, maximumAge: 30000, timeout: 60000 });
}
function hentiGPS() { if (pantauGPS !== null) navigator.geolocation.clearWatch(pantauGPS); pantauGPS = null; kirimTerakhir = 0; }

// Pesanan untuk penjual: dari kemarin sampai besok. Diperbarui tiap 20 detik di layar Jualan dan Pesanan.
let ringkas = { stempel: 0, pelanggan: 0, voucher: 0, pesanan: 0 }, daftarPesanan = [], idDikenal = null;
async function muatPesanan() {
  const kemarin = tgl(new Date(Date.now() - 864e5));
  const [o, r] = await Promise.all([db.baca(`pesanan?select=*,pembeli(nama)&tanggal=gte.${kemarin}&order=tanggal.asc,jam.asc,id.asc`), db.rpc('ringkasan_hari')].map(p => p.catch(() => null)));
  if (r) ringkas = { stempel: +r.stempel, pelanggan: +r.pelanggan, voucher: +r.voucher, pesanan: +r.pesanan };
  if (!o) return;
  const baru = o.filter(x => x.status === 'baru');
  if (idDikenal) {
    const masuk = baru.filter(x => !idDikenal.has(x.id));
    if (masuk.length) { navigator.vibrate?.([150, 80, 150]); toast(`Pre-order baru dari ${masuk[0].pembeli?.nama || 'pembeli'}`); }
  }
  idDikenal = new Set(o.map(x => x.id));
  daftarPesanan = o; jumlahBaru = baru.length;
}
const namaPembeli = o => o?.pembeli?.nama || 'Pembeli';
const labelBayar = o => o.bayar === 'tunai' ? badge('Bayar tunai', 'kuning') : o.lunas ? badge('QRIS lunas', 'hijau') : badge('QRIS, cek dulu', 'merah');
function tombolPesanan(o) {
  if (o.status === 'baru') return `<button class="btn ghost kecil" data-status="ditolak" data-id="${o.id}">Tolak</button><button class="btn kecil" data-status="disiapkan" data-id="${o.id}">Siapkan</button>`;
  const lunas = o.bayar === 'qris' && !o.lunas ? `<button class="btn sec kecil" data-lunas="${o.id}">QRIS Sudah Masuk</button>` : '';
  if (o.status === 'disiapkan') return `${lunas}<button class="btn kecil" data-status="siap" data-id="${o.id}">Siap Diambil</button>`;
  if (o.status === 'siap') return `${lunas}<button class="btn kecil" data-status="selesai" data-id="${o.id}">Sudah Diserahkan</button>`;
  return '';
}
const kartuPesanan = o => `<div class="card pesanan"><div class="row"><div class="ava">${inisial(namaPembeli(o))}</div>
  <div class="grow"><b>${esc(namaPembeli(o))}</b><p class="mid">Pesanan #${o.id}</p></div>${aktif(o) ? labelBayar(o) : badge(...STATUS[o.status])}</div>
  <p class="baris-ik">${ik('bag')}<span>${ringkasIsi(o.isi)} · <b>${L.rupiah(o.total)}</b></span></p>
  <p class="baris-ik">${ik('pin')}<span>${esc(o.titik)}, ${jam(o.jam)} · ${namaHari(o.tanggal)}</span></p>
  ${o.catatan ? `<p class="baris-ik">${ik('chat')}<span>"${esc(o.catatan)}"</span></p>` : ''}
  <div class="aksi">${tombolPesanan(o)}</div></div>`;
async function ubahPesanan(id, isi) {
  try {
    const o = await db.rpc('ubah_pesanan', { p_id: +id, ...isi });
    const lama = daftarPesanan.find(x => x.id === o.id);
    daftarPesanan = daftarPesanan.map(x => (x.id === o.id ? { ...o, pembeli: x.pembeli } : x));
    jumlahBaru = daftarPesanan.filter(x => x.status === 'baru').length;
    if (isi.p_status) db.fungsi('kabar', { jenis: 'pesanan', id: o.id }).catch(() => {});
    if (o.status === 'selesai') { ringkas.stempel++; toast(`Pesanan #${o.id} selesai, stempel ${namaPembeli(lama)} +1`); }
    tampil();
  } catch (e) { toast(e.message, true); }
}
function pasangTombolPesanan() {
  $$('[data-status]').forEach(b => (b.onclick = () => {
    if (b.dataset.status === 'ditolak' && !confirm('Tolak pesanan ini?')) return;
    ubahPesanan(b.dataset.id, { p_status: b.dataset.status });
  }));
  $$('[data-lunas]').forEach(b => (b.onclick = () => ubahPesanan(b.dataset.lunas, { p_lunas: true })));
}

function jualan() {
  const p = pj(), now = new Date(), { sekarang, next } = titikHariIni(), buka = p.jualan;
  const tglTeks = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  const masuk = daftarPesanan.filter(o => aktif(o) && o.tanggal >= hariIni());
  return `<div class="row"><div class="ava">${inisial(p.nama)}</div>
    <div class="grow"><b style="font-size:18px">Halo, ${esc(p.nama)}</b><p class="mid">${tglTeks}</p></div></div>
  <div class="status ${buka ? 'on' : ''}" style="margin-top:16px">
    <div class="row"><h2 class="grow">${buka ? 'Sedang Jualan' : 'Belum Jualan'}</h2>
      <button class="toggle" id="buka" aria-pressed="${buka}" aria-label="Buka Jualan"></button></div>
    <p>${buka ? (p.lokasi_at ? `Pembeli bisa melihat posisi rombong (terkirim pukul ${jam(jamDari(new Date(p.lokasi_at)))}). <a href="${linkMaps(p.lat, p.lng)}" target="_blank" rel="noopener">Cek di peta</a>` : 'Sedang mencari posisi HP...') : 'Nyalakan saat mulai berangkat, supaya pembeli tahu posisi rombong.'}</p>
    ${sekarang || next ? `<p><b>${sekarang ? `Sekarang di ${esc(sekarang.titik)}` : `Titik pertama: ${esc(next.titik)}, ${jam(next.jam)}`}</b>${sekarang && next ? `<br>Berikutnya: ${esc(next.titik)}, ${jam(next.jam)}` : ''}</p>` : ''}
  </div>
  <div class="stats">${[['Pre-order', ringkas.pesanan, 'pesanan'], ['Stempel', ringkas.stempel, 'diberikan'], ['Pelanggan', ringkas.pelanggan, 'datang']].map(([a, b, c]) =>
    `<div class="card"><span class="mid">${a}</span><b>${b}</b><span class="mid">${c}</span></div>`).join('')}</div>
  <div class="row" style="margin-top:20px"><h2 class="grow" style="margin:0">Pre-order masuk ${jumlahBaru ? badge(jumlahBaru + ' baru', 'merah') : ''}</h2><a class="link" href="#/pesanan">Lihat semua</a></div>
  ${masuk.slice(0, 3).map(kartuPesanan).join('') || '<p class="mid" style="margin-top:8px">Belum ada pre-order yang perlu disiapkan.</p>'}
  <a class="btn big" href="#/stempel" style="margin-top:18px">${ik('qr')}Beri Stempel</a>
  <p class="mid center" style="margin-top:6px">Scan kartu pembeli, stempel langsung bertambah</p>
  <a class="btn ghost" href="#/kalkulator">${ik('calc')}Kalkulator Harga</a>
  ${navPenjual('jualan')}`;
}
function pasangJualan() {
  $('#buka').onclick = () => {
    const buka = !pj().jualan;
    ubah({ jualan: buka });
    if (buka) { mulaiGPS(); db.fungsi('kabar', { jenis: 'lokasi' }).catch(() => {}); return tampil(); }
    hentiGPS(); location.hash = '#/tutup';
  };
  pasangTombolPesanan();
}

let tabPesanan = 'baru';
const TAB = { baru: ['baru'], disiapkan: ['disiapkan', 'siap'], selesai: ['selesai', 'ditolak', 'batal'] };
function daftarPenjual() {
  const perTitik = {};
  daftarPesanan.filter(aktif).forEach(o => {
    const k = `${namaHari(o.tanggal)} · ${o.titik}, ${jam(o.jam)}`;
    perTitik[k] ??= {};
    o.isi.forEach(i => (perTitik[k][i.nama] = (perTitik[k][i.nama] || 0) + i.jumlah));
  });
  const totalPorsi = daftarPesanan.filter(aktif).reduce((a, o) => a + o.porsi, 0);
  return `<h1>Pesanan</h1>
  <div class="seg">${[['baru', 'Baru'], ['disiapkan', 'Disiapkan'], ['selesai', 'Selesai']].map(([k, t]) =>
    `<button data-tab="${k}" aria-pressed="${tabPesanan === k}">${t}${k !== 'selesai' ? ` (${daftarPesanan.filter(o => TAB[k].includes(o.status)).length})` : ''}</button>`).join('')}</div>
  ${daftarPesanan.filter(o => TAB[tabPesanan].includes(o.status)).map(kartuPesanan).join('') || '<p class="mid center" style="margin:24px 0">Tidak ada pesanan di sini.</p>'}
  ${Object.keys(perTitik).length ? `<div class="card per-titik"><b>Siapkan per titik</b>
    ${Object.entries(perTitik).map(([k, m]) => `<div class="row"><span class="grow">${esc(k)}</span><b>${Object.entries(m).map(([n, j]) => `${j} ${esc(n.toLowerCase())}`).join(', ')}</b></div>`).join('')}
    <div class="total"><span>Total pre-order</span><span>${totalPorsi} item</span></div></div>` : ''}
  ${navPenjual('pesanan')}`;
}
function pasangDaftar() {
  $$('[data-tab]').forEach(b => (b.onclick = () => { tabPesanan = b.dataset.tab; tampil(); }));
  pasangTombolPesanan();
}

// Tutup Jualan: catatan sekali sehari untuk Rekap dan saran masak. Semua isian boleh kosong.
function tutup() {
  return `${atas('Tutup Jualan', '#/jualan')}
  <p class="mid">Catat singkat hari ini supaya Rekap bisa memberi saran masak besok. Kira-kira saja, boleh dikosongkan.</p>
  <form id="ft">
    <label for="bawa">Porsi yang dibawa tadi</label><input id="bawa" type="number" inputmode="numeric" min="0" placeholder="Contoh: 150">
    <label for="sisa">Porsi yang sisa</label><input id="sisa" type="number" inputmode="numeric" min="0" placeholder="Contoh: 9">
    <label for="uang">Uang terkumpul hari ini (Rp)</label><input id="uang" type="number" inputmode="numeric" min="0" step="500" placeholder="Contoh: 600000">
    <button class="btn">Simpan</button></form>
  <a class="btn ghost" href="#/jualan">Lewati</a>`;
}
function pasangTutup() {
  const hari = dataRekap?.hari.find(h => h.tanggal === hariIni());
  if (hari) ['bawa', 'sisa', 'uang'].forEach(k => hari[k] != null && ($('#' + k).value = hari[k]));
  const angka = id => ($(id).value === '' ? null : Math.max(0, Math.round(+$(id).value)));
  $('#ft').onsubmit = async e => {
    e.preventDefault();
    const [bawa, sisa, uang] = ['#bawa', '#sisa', '#uang'].map(angka);
    if (bawa != null && sisa != null && sisa > bawa) return toast('Sisa tidak boleh lebih banyak dari yang dibawa', true);
    try { await db.rpc('tutup_hari', { p_bawa: bawa, p_sisa: sisa, p_uang: uang }); await muatRekap(); toast('Tersimpan. Saran masak ada di Rekap.'); location.hash = '#/rekap'; }
    catch (err) { toast(err.message, true); }
  };
}

let periode = 1, dataRekap = null;
async function muatRekap() {
  const [hari, setia, usulan] = await Promise.all([db.rpcSemua('rekap', { p_hari: 30 }), db.rpcSemua('pelanggan_setia', { p_hari: periode }),
    db.baca('usulan?select=isi,dibuat,pembeli(nama)&order=dibuat.desc&limit=10')].map(p => p.catch(() => null)));
  if (hari) dataRekap = { hari, setia: setia || [], usulan: usulan || [] };
}
function rekap() {
  if (!dataRekap) return `<h1>Rekap Penjualan</h1><p class="mid">Memuat rekap...</p>${navPenjual('rekap')}`;
  const SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const kini = hariIni(), semua = dataRekap.hari.filter(h => h.tanggal <= kini);
  const masa = semua.slice(-periode), tujuh = semua.slice(-7);
  const terjual = h => (h.bawa != null && h.sisa != null ? Math.max(0, h.bawa - h.sisa) : null);
  const tercatat = masa.filter(h => terjual(h) != null), denganUang = masa.filter(h => h.uang != null);
  const jumlah = (arr, f) => arr.reduce((a, h) => a + Number(f(h) || 0), 0);
  const maks = Math.max(1, ...tujuh.map(h => terjual(h) || 0));
  const s = L.saranMasak(dataRekap.hari, besok());
  const namaBesok = new Date(besok() + 'T00:00').toLocaleDateString('id-ID', { weekday: 'long' });
  return `<h1>Rekap Penjualan</h1>
  <div class="seg">${[[1, 'Hari ini'], [7, '7 hari'], [30, '30 hari']].map(([n, t]) => `<button data-periode="${n}" aria-pressed="${periode === n}">${t}</button>`).join('')}</div>
  <div class="dua" style="margin-top:12px">
    <div class="card angka oranye"><span>Terjual</span><b>${tercatat.length ? jumlah(tercatat, terjual) + ' porsi' : 'Belum dicatat'}</b></div>
    <div class="card angka hijau"><span>Pendapatan</span><b>${denganUang.length ? L.rupiah(jumlah(denganUang, h => h.uang)) : 'Belum dicatat'}</b></div></div>
  ${periode > 1 && tercatat.length && tercatat.length < periode ? `<p class="mid" style="margin-top:6px">Dari ${tercatat.length} hari yang dicatat saat Tutup Jualan.</p>` : ''}
  <div class="card" style="margin-top:12px"><b>Porsi terjual 7 hari terakhir</b>
    <div class="grafik">${tujuh.map(h => `<div class="${h.tanggal === kini ? 'kini' : ''}"><small>${terjual(h) ?? ''}</small>
      <span style="height:${terjual(h) == null ? 4 : Math.max(6, (terjual(h) / maks) * 100)}%" class="${terjual(h) == null ? 'kosong' : ''}"></span>
      <em>${SINGKAT[new Date(h.tanggal + 'T00:00').getDay()]}</em></div>`).join('')}</div></div>
  <div class="saran"><small>Saran masak untuk besok</small>
    ${s.porsi != null ? `<b>± ${s.porsi} porsi</b><p>Dari rata-rata ${s.rata} porsi terjual ${s.samaHari ? `di ${s.hari} hari ${namaBesok} terakhir` : `di ${s.hari} hari yang tercatat`}${s.pre ? `, ditambah ${s.pre} porsi pre-order besok` : ''}.</p>`
      : `<b>Belum ada saran</b><p>Isi porsi dibawa dan sisa saat Tutup Jualan. Setelah ada catatan, saran masak muncul di sini.${s.pre ? ` Pre-order besok sudah ${s.pre} porsi.` : ''}</p>`}</div>
  <div class="stats">${[['Stempel', jumlah(masa, h => h.stempel), 'diberikan'], ['Pre-order', jumlah(masa, h => h.porsi_pesanan), 'porsi'], ['Nilai', L.rupiah(jumlah(masa, h => h.uang_pesanan)), 'pre-order']].map(([a, b, c]) =>
    `<div class="card"><span class="mid">${a}</span><b>${b}</b><span class="mid">${c}</span></div>`).join('')}</div>
  <h2>Pelanggan setia</h2>
  <div class="card list">${dataRekap.setia.map(x => `<div class="row"><div class="ava">${inisial(x.nama)}</div><span class="grow"><b>${esc(x.nama)}</b><br><span class="mid">${x.kali}x beli</span></span>
    <b class="oranye">${x.stempel} / ${L.MAKS_STEMPEL} stempel</b></div>`).join('') || '<p class="mid">Belum ada stempel di periode ini.</p>'}</div>
  <h2>Usulan rasa dari pembeli</h2>
  <div class="card list">${dataRekap.usulan.map(u => `<div class="row"><span class="grow">"${esc(u.isi)}"<br><span class="mid">${esc(u.pembeli?.nama || 'Pembeli')}, ${new Date(u.dibuat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span></span></div>`).join('') || '<p class="mid">Belum ada usulan.</p>'}</div>
  <a class="btn ghost" href="#/tutup">Ubah Catatan Hari Ini</a>
  ${navPenjual('rekap')}`;
}
function pasangRekap() {
  $$('[data-periode]').forEach(b => (b.onclick = async () => { periode = +b.dataset.periode; await muatRekap(); tampil(); }));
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
  ${navPenjual('jualan')}`;
}
const kartuHasil = h => `<div class="card hasil ${h.dobel ? 'dobel' : ''}"><div class="row"><div class="ava">${inisial(h.nama)}</div>
  <div class="grow"><b>${esc(h.nama)}</b><p class="mid">${h.dobel ? 'Sudah dapat stempel barusan' : h.stempel === 0 ? 'Kartu penuh, dapat 1 voucher' : `+1 stempel, sekarang ${h.stempel} / ${L.MAKS_STEMPEL}`} · ${jam(h.jam)}</p></div></div>
  ${h.voucher ? `<div class="row" style="margin-top:8px"><span class="grow voucher-kecil">${ik('gift')}Punya ${h.voucher} voucher</span>
    <button class="btn sec kecil" data-voucher="${h.wa}">Pakai Voucher</button></div>` : ''}</div>`;
function gambarHasil() { const el = $('#hasil'); if (el) { el.innerHTML = riwayat.map(kartuHasil).join(''); pasangVoucher(); } }
async function kirimStempel(wa, nama) {
  try {
    const r = await db.rpc('beri_stempel', { p_wa: wa, p_nama: nama || null, p_ket: 'Beli di rombong' });
    riwayat = [{ wa, ...r, jam: jamDari(new Date()) }, ...riwayat.filter(h => h.wa !== wa)].slice(0, 8);
    if (!r.dobel) { navigator.vibrate?.(120); ringkas.stempel++; }
    gambarHasil();
    toast(r.dobel ? `${r.nama} sudah dapat stempel barusan` : r.stempel === 0 ? `${r.nama}: kartu penuh, dapat 1 voucher` : `${r.nama}: stempel +1 (${r.stempel} / ${L.MAKS_STEMPEL})`);
  } catch (e) { toast(e.message, true); }
}
function pasangVoucher() {
  $$('[data-voucher]').forEach(b => (b.onclick = async () => {
    try {
      const r = await db.rpc('pakai_voucher', { p_wa: b.dataset.voucher });
      riwayat = riwayat.map(h => (h.wa === b.dataset.voucher ? { ...h, voucher: r.voucher } : h));
      gambarHasil();
      toast(`Voucher ${r.nama} dipakai. Beri 1 porsi gratis.`);
    } catch (e) { toast(e.message === 'voucher habis' ? 'Voucher sudah habis atau kedaluwarsa' : e.message, true); }
  }));
}
function pasangStempel() {
  $$('[data-mode]').forEach(b => (b.onclick = () => { modeStempel = b.dataset.mode; tampil(); }));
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
    <div class="step"><button data-min="${esc(m.id)}" aria-label="Kurangi ${esc(m.nama)}">${ik('minus')}</button>
    <output>${porsi[m.id] || 0}</output>
    <button class="plus" data-plus="${esc(m.id)}" aria-label="Tambah ${esc(m.nama)}">${ik('plus')}</button></div></div>`).join('') || '<p class="mid">Semua menu sedang tidak tersedia. Atur di menu Atur.</p>'}
    <div class="total"><span>Total</span><span>${L.rupiah(L.totalHarga(pj().menu, porsi))}</span></div></div>
  <button class="btn sec" id="ulang">Hitung Ulang</button>`;
}
function pasangKalkulator() {
  $$('[data-plus]').forEach(b => (b.onclick = () => { porsi[b.dataset.plus] = (porsi[b.dataset.plus] || 0) + 1; tampil(); }));
  $$('[data-min]').forEach(b => (b.onclick = () => { porsi[b.dataset.min] = Math.max(0, (porsi[b.dataset.min] || 0) - 1); tampil(); }));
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
  <label for="waPenjual">Nomor WhatsApp (untuk tombol Chat Penjual)</label>
  <input id="waPenjual" type="tel" inputmode="tel" placeholder="0812 xxxx xxxx" value="${p.wa ? L.tampilWA(p.wa) : ''}">
  <h2>Titik mangkal rutin</h2>
  <div class="card list">${p.jadwal.map((t, i) => `<div class="row titik"><input type="time" data-jam="${i}" value="${t.jam}" aria-label="Jam">
    <input class="grow" type="text" data-titik="${i}" value="${esc(t.titik)}" aria-label="Nama titik">
    <button class="hapus ${t.lat != null ? 'on' : ''}" data-tandai="${i}" aria-label="Simpan posisi ${esc(t.titik)} dari lokasi HP sekarang">${ik('pin')}</button>
    <button class="hapus" data-hapus-titik="${i}" aria-label="Hapus titik">${ik('x')}</button></div>`).join('')}</div>
  <p class="mid" style="margin-top:6px">Saat berada di titik mangkal, ketuk ikon pin di titik itu. Posisinya tersimpan, jadi pembeli bisa diingatkan saat rombong mendekat.</p>
  <button class="btn sec" id="tambahTitik">${ik('plus')}Tambah Titik</button>
  <h2>Menu & harga</h2>
  <div class="card list">${p.menu.map((m, i) => `<div class="row menu-item"><input class="grow" type="text" data-nama="${i}" value="${esc(m.nama)}" aria-label="Nama menu">
    <input type="number" inputmode="numeric" min="0" step="500" data-harga="${i}" value="${m.harga}" aria-label="Harga">
    <button class="toggle" data-tersedia="${i}" aria-pressed="${m.tersedia}" aria-label="Tersedia"></button></div>`).join('')}</div>
  <p class="mid" style="margin-top:6px">Sakelar oranye = menu tersedia hari ini.</p>
  <button class="btn sec" id="tambahMenu">${ik('plus')}Tambah Menu</button>
  <h2>QRIS untuk pre-order</h2>
  <div class="card"><div id="qrisAtur" class="center"><p class="mid">Memuat...</p></div>
    <label class="btn sec" for="fileQris" style="margin-top:10px">${ik('qr')}Pilih Foto QRIS</label>
    <input id="fileQris" type="file" accept="image/*" hidden>
    <p class="mid" style="margin-top:6px">Foto stiker QRIS (misalnya GoPay) supaya pembeli bisa membayar pre-order lewat QRIS.</p></div>
  <a class="btn ghost" href="#/qr">${ik('qr')}QR Rombong</a>
  <button class="btn ghost" id="keluarPenjual">Keluar dari Akun Penjual</button>
  ${navPenjual('atur')}`;
}
// Foto QRIS diperkecil ke lebar 480 px supaya ringan disimpan di database.
async function kecilkanGambar(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 480 / img.width);
  const cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k;
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.85);
}
function pasangAtur() {
  const p = pj(), simpanJadwal = () => ubah({ jadwal: p.jadwal }), simpanMenu = () => ubah({ menu: p.menu });
  const on = (sel, ev, fn) => $$(sel).forEach(el => el.addEventListener(ev, () => fn(el)));
  $('#penjual').onchange = e => ubah({ nama: e.target.value.trim() || AWAL.penjual.nama });
  $('#waPenjual').onchange = e => {
    const isi = e.target.value.trim(), wa = isi ? L.normalisasiWA(isi) : null;
    if (isi && !wa) return toast('Nomor WhatsApp belum benar', true);
    ubah({ wa });
  };
  on('[data-jam]', 'change', el => { p.jadwal[el.dataset.jam].jam = el.value || '00:00'; simpanJadwal(); });
  on('[data-titik]', 'change', el => { p.jadwal[el.dataset.titik].titik = el.value.trim() || 'Titik'; simpanJadwal(); });
  on('[data-tandai]', 'click', el => navigator.geolocation?.getCurrentPosition(pos => {
    Object.assign(p.jadwal[el.dataset.tandai], { lat: pos.coords.latitude, lng: pos.coords.longitude });
    simpanJadwal(); tampil(); toast(`Posisi ${p.jadwal[el.dataset.tandai].titik} tersimpan`);
  }, () => toast('Lokasi HP belum didapat. Izinkan lokasi lalu coba lagi.', true), { enableHighAccuracy: true, timeout: 20000 }));
  on('[data-nama]', 'change', el => { p.menu[el.dataset.nama].nama = el.value.trim() || 'Menu'; simpanMenu(); });
  on('[data-harga]', 'change', el => { p.menu[el.dataset.harga].harga = Math.max(0, Math.round(+el.value || 0)); simpanMenu(); });
  on('[data-tersedia]', 'click', el => { const m = p.menu[el.dataset.tersedia]; m.tersedia = !m.tersedia; el.setAttribute('aria-pressed', m.tersedia); simpanMenu(); });
  on('[data-hapus-titik]', 'click', el => { p.jadwal.splice(el.dataset.hapusTitik, 1); simpanJadwal(); tampil(); });
  $('#tambahTitik').onclick = () => { p.jadwal.push({ jam: '15:00', titik: 'Titik baru' }); simpanJadwal(); tampil(); };
  $('#tambahMenu').onclick = () => { p.menu.push({ id: 'm' + Date.now(), nama: 'Menu baru', harga: 1000, tersedia: true }); simpanMenu(); tampil(); };
  $('#keluarPenjual').onclick = () => { hentiGPS(); db.keluar(); location.hash = '#/'; };
  const gambar = q => {
    const el = $('#qrisAtur'); if (!el) return;
    el.innerHTML = q ? `<img class="qris-img" src="${esc(q)}" alt="QRIS"><br><button class="link merah" id="hapusQris">Hapus QRIS</button>` : '<p class="mid">Belum ada QRIS.</p>';
    const h = $('#hapusQris');
    if (h) h.onclick = async () => { await db.ubahPenjual({ qris: null }); qris = ''; gambar(''); };
  };
  db.baca('penjual?id=eq.1&select=qris').then(r => gambar(r[0]?.qris)).catch(() => gambar(''));
  $('#fileQris').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const q = await kecilkanGambar(f); await db.ubahPenjual({ qris: q }); qris = q; gambar(q); toast('QRIS tersimpan'); }
    catch (err) { toast(err.message || 'Foto gagal dibaca', true); }
  };
}

function qrRombong() {
  return `${atas('QR Rombong', '#/atur')}
  <div class="qrcard"><b style="font-size:22px">Kartu Stempel</b><p>Pentol Barokah · ${esc(pj().nama)}</p>
    <div class="qrbox">${svgQR(urlApp()).svg}</div>
    <b>Scan untuk lihat posisi rombong, pesan duluan, dan kumpulkan stempel</b>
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
  g.fillStyle = '#FFFFFF'; g.font = '700 42px "Plus Jakarta Sans", sans-serif';
  ['Scan untuk lihat posisi rombong,', 'pesan duluan, dan kumpulkan stempel'].forEach((t, i) => g.fillText(t, W / 2, 1110 + i * 58));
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
      try { await navigator.share({ files: [file], text: 'Pentol Barokah: lihat posisi rombong, pesan duluan, dan kumpulkan stempel di ' + urlApp() }); } catch { /* batal */ }
    } else { toast('Browser ini belum bisa berbagi gambar, QR diunduh saja.'); unduh(); }
  };
}

// ---------- router ----------
// [tampilan, pasang, jenis, segarkan]. jenis 1 = pembeli yang sudah masuk, 2 = penjual.
// segarkan: ambil data terbaru, lalu layar digambar ulang tiap 20 detik (hanya layar tanpa isian).
const segarPembeli = () => Promise.all([muatPenjual(), muatPembeli()]);
const LAYAR = {
  '#/': [awal, () => data.akun && (location.hash = '#/beranda')], '#/masuk': [masuk, pasangMasuk],
  '#/beranda': [beranda, null, 1, segarPembeli], '#/lokasi': [lokasi, pasangLokasi, 1, segarPembeli],
  '#/pesan': [pesan, pasangPesan, 1], '#/checkout': [checkout, pasangCheckout, 1],
  '#/status': [statusPesanan, pasangStatus, 1, segarPembeli], '#/kartu': [kartu, null, 1, segarPembeli],
  '#/voucher': [voucher, null, 1], '#/usul': [usul, pasangUsul, 1], '#/akun': [akun, pasangAkun, 1, segarPembeli],
  '#/penjual': [masukPenjual, pasangMasukPenjual],
  '#/jualan': [jualan, pasangJualan, 2, muatPesanan], '#/pesanan': [daftarPenjual, pasangDaftar, 2, muatPesanan],
  '#/stempel': [beriStempel, pasangStempel, 2], '#/kalkulator': [kalkulator, pasangKalkulator, 2], '#/tutup': [tutup, pasangTutup, 2],
  '#/rekap': [rekap, pasangRekap, 2, muatRekap], '#/atur': [atur, pasangAtur, 2], '#/qr': [qrRombong, pasangQR, 2]
};
const pecah = () => { const [r, id] = location.hash.split(/\/(?=\d+$)/); return [r || '#/', id]; };
let timerSegar, versiLayar = 0;
function tampil() {
  const [rute, param] = pecah();
  const [html, pasang, jenis, segarkan] = LAYAR[rute] || LAYAR['#/'];
  if (jenis === 1 && !data.akun) { tujuanPembeli = location.hash; location.hash = '#/masuk'; return; }
  if (jenis === 2 && !db.adaSesi()) { tujuanPenjual = location.hash; location.hash = '#/penjual'; return; }
  hentiKamera();
  clearTimeout(timerSegar);
  const v = ++versiLayar, isi = html(param);
  if (pecah()[0] !== rute) return;   // layar ini mengalihkan ke rute lain
  $('#app').innerHTML = isi;
  pasang?.(param);
  if (!segarkan) return;
  const ulang = async () => {
    await segarkan();
    if (v !== versiLayar) return;
    $('#app').innerHTML = html(param); pasang?.(param);
    timerSegar = setTimeout(ulang, 20000);
  };
  ulang();
}
addEventListener('hashchange', () => { tampil(); scrollTo(0, 0); });
if (!db.siap) toast('Server belum diatur, data belum bisa disimpan.', true);
if (pj().jualan && db.adaSesi()) mulaiGPS();
tampil();
// Layar tanpa penyegaran berkala yang memakai data penjual: gambar ulang setelah data terbaru datang.
muatPenjual().then(ok => ok && ['#/', '#/pesan', '#/kalkulator', '#/voucher'].includes(pecah()[0]) && tampil());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
