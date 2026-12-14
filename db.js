// Klien kecil untuk Supabase (REST + Auth) memakai fetch, tanpa library tambahan.
import { SUPABASE_URL as URL_, SUPABASE_KEY as KEY } from './config.js';
export { VAPID_PUBLIK } from './config.js';

const SESI = 'pentol-barokah-sesi';
let sesi = null;
try { sesi = JSON.parse(localStorage.getItem(SESI)); } catch { /* sesi rusak, anggap belum masuk */ }

export const siap = Boolean(URL_ && KEY);
export const adaSesi = () => Boolean(sesi);
const simpanSesi = s => { sesi = s; localStorage.setItem(SESI, JSON.stringify(s)); };
export function keluar() { sesi = null; localStorage.removeItem(SESI); }

async function auth(grant, isi) {
  const r = await fetch(`${URL_}/auth/v1/token?grant_type=${grant}`, {
    method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(isi)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || 'Gagal masuk');
  simpanSesi({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at });
}
export const masuk = (email, password) => auth('password', { email, password });

// Tanpa sesi penjual, header Authorization tidak dikirim. Supabase lalu memakai peran anon dari apikey
// (berlaku untuk anon key lama maupun publishable key baru).
async function token() {
  if (!sesi) return null;
  if (Date.now() / 1000 > sesi.expires_at - 60) {
    try { await auth('refresh_token', { refresh_token: sesi.refresh_token }); }
    catch { keluar(); throw new Error('Sesi penjual habis, silakan masuk lagi'); }
  }
  return sesi.access_token;
}

async function minta(path, opsi = {}) {
  if (!siap) throw new Error('Server belum diatur (config.js)');
  const t = await token();
  const r = await fetch(URL_ + path, {
    ...opsi, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}), ...opsi.headers }
  });
  const j = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message || 'Gagal terhubung ke server');
  return j;
}

export const rpc = async (fn, args = {}) => {
  const j = await minta('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(args) });
  return Array.isArray(j) ? j[0] : j;
};
// Gambar QRIS tidak ikut diambil di sini (dibaca terpisah saat Checkout) supaya data yang diambil tiap 30 detik tetap kecil.
export const bacaPenjual = async () => (await minta('/rest/v1/penjual?id=eq.1&select=id,nama,jualan,lat,lng,akurasi,lokasi_at,jadwal,menu,wa'))[0];
export const baca = path => minta('/rest/v1/' + path);
export const rpcSemua = (fn, args = {}) => minta('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(args) });
export const fungsi = (nama, isi) => minta('/functions/v1/' + nama, { method: 'POST', body: JSON.stringify(isi) });
export const ubahPenjual = isi => minta('/rest/v1/penjual?id=eq.1', { method: 'PATCH', body: JSON.stringify(isi), headers: { Prefer: 'return=minimal' } });
