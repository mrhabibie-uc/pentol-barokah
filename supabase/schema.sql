-- Skema database Pentol Barokah.
-- Jalankan di Supabase: SQL Editor > New query > tempel > Run. Aman dijalankan ulang.
-- Hanya ada satu penjual (ayah). Akun penjual dibuat manual di Authentication > Users,
-- dan pendaftaran akun baru dimatikan, jadi role "authenticated" = penjual.

-- ---------- tabel ----------
create table if not exists penjual (
  id int primary key default 1 check (id = 1),
  nama text not null default 'Pak Harun',
  jualan boolean not null default false,
  lat double precision,
  lng double precision,
  akurasi real,
  lokasi_at timestamptz,
  jadwal jsonb not null default '[]',   -- [{jam:'06:30', titik:'Depan SDN', lat?, lng?}]
  menu jsonb not null default '[]'      -- [{id, nama, harga, tersedia}]
);
alter table penjual add column if not exists wa text;      -- nomor WhatsApp ayah untuk tombol Chat Penjual
alter table penjual add column if not exists qris text;    -- gambar QRIS ayah (data URL, kecil)
insert into penjual (id, jadwal, menu) values (1,
  '[{"jam":"06:30","titik":"Depan SDN"},{"jam":"09:30","titik":"Keliling Perum Griya"},{"jam":"12:00","titik":"Depan SDN"},{"jam":"14:00","titik":"Warung langganan"}]',
  '[{"id":"kecil","nama":"Pentol kecil","harga":1000,"tersedia":true},{"id":"besar","nama":"Pentol besar","harga":3000,"tersedia":true},{"id":"tahu","nama":"Tahu isi","harga":2000,"tersedia":true},{"id":"paket","nama":"Paket hemat","harga":10000,"tersedia":true}]'
) on conflict do nothing;

create table if not exists pembeli (
  wa text primary key check (wa ~ '^628[0-9]{7,11}$'),
  nama text not null check (char_length(nama) between 1 and 40),
  stempel int not null default 0,
  voucher int not null default 0,
  terverifikasi boolean not null default false,
  dibuat timestamptz not null default now()
);
-- ponytail: semua voucher seorang pembeli hangus bersamaan, 30 hari setelah voucher terakhir didapat.
-- Ganti jadi tabel voucher per baris kalau pembeli sering punya lebih dari satu voucher.
alter table pembeli add column if not exists voucher_sampai timestamptz;

create table if not exists stempel_log (
  id bigint generated always as identity primary key,
  wa text not null references pembeli (wa),
  jenis text not null default 'stempel' check (jenis in ('stempel', 'voucher')),
  waktu timestamptz not null default now()
);
alter table stempel_log add column if not exists keterangan text;

create table if not exists pesanan (
  id bigint generated always as identity primary key,
  wa text not null references pembeli (wa),
  isi jsonb not null,                    -- [{id, nama, harga, jumlah}]
  porsi int not null,
  total int not null,
  titik text not null,
  jam text not null,
  tanggal date not null,
  bayar text not null check (bayar in ('qris', 'tunai')),
  lunas boolean not null default false,
  catatan text check (char_length(catatan) <= 120),
  status text not null default 'baru' check (status in ('baru', 'disiapkan', 'siap', 'selesai', 'ditolak', 'batal')),
  stempel_diberi boolean not null default false,
  dibuat timestamptz not null default now(),
  diubah timestamptz not null default now()
);

create table if not exists usulan (
  id bigint generated always as identity primary key,
  wa text not null references pembeli (wa),
  isi text not null check (char_length(isi) between 3 and 200),
  dibuat timestamptz not null default now()
);

-- Catatan sekali sehari saat Tutup Jualan. Semua kolom boleh kosong.
create table if not exists tutup_harian (
  tanggal date primary key,
  bawa int check (bawa >= 0),
  sisa int check (sisa >= 0),
  uang int check (uang >= 0),
  diubah timestamptz not null default now()
);

-- Langganan notifikasi (Web Push) per HP pembeli, dengan satu titik favorit.
create table if not exists langganan (
  endpoint text primary key,
  wa text not null references pembeli (wa),
  p256dh text not null,
  auth text not null,
  titik text,                            -- 'HH:MM|Nama titik'
  dibuat timestamptz not null default now()
);
create table if not exists notif_log (kunci text primary key, waktu timestamptz not null default now());

-- ---------- izin ----------
-- Proyek Supabase baru tidak memberi izin tabel ke anon/authenticated secara otomatis.
grant select on penjual to anon, authenticated;
grant update on penjual to authenticated;
grant select on pembeli, stempel_log, pesanan, usulan, tutup_harian to authenticated;

alter table penjual enable row level security;
alter table pembeli enable row level security;
alter table stempel_log enable row level security;
alter table pesanan enable row level security;
alter table usulan enable row level security;
alter table tutup_harian enable row level security;
alter table langganan enable row level security;   -- tanpa policy: hanya lewat fungsi dan server
alter table notif_log enable row level security;

drop policy if exists penjual_baca on penjual;
create policy penjual_baca on penjual for select using (true);
drop policy if exists penjual_ubah on penjual;
create policy penjual_ubah on penjual for update to authenticated using (true) with check (true);
drop policy if exists pembeli_baca on pembeli;
create policy pembeli_baca on pembeli for select to authenticated using (true);
drop policy if exists log_baca on stempel_log;
create policy log_baca on stempel_log for select to authenticated using (true);
drop policy if exists pesanan_baca on pesanan;
create policy pesanan_baca on pesanan for select to authenticated using (true);
drop policy if exists usulan_baca on usulan;
create policy usulan_baca on usulan for select to authenticated using (true);
drop policy if exists tutup_baca on tutup_harian;
create policy tutup_baca on tutup_harian for select to authenticated using (true);

-- ---------- bantuan ----------
create or replace function hari_ini() returns date language sql stable as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

create or replace function khusus_penjual() returns void language plpgsql stable as $$
begin
  if auth.role() is distinct from 'authenticated' then raise exception 'khusus penjual'; end if;
end $$;

-- Voucher yang lewat 30 hari dihapus sebelum kartu dibaca atau dipakai.
create or replace function hanguskan_voucher(p_wa text) returns void
language sql security definer set search_path = public as $$
  update pembeli set voucher = 0 where wa = p_wa and voucher > 0 and voucher_sampai < now();
$$;

-- Tambah 1 stempel. Stempel ke-10 berubah jadi 1 voucher (berlaku 30 hari) dan hitungan kembali ke 0.
create or replace function tambah_stempel(p_wa text, p_ket text) returns pembeli
language plpgsql security definer set search_path = public as $$
declare r pembeli;
begin
  perform hanguskan_voucher(p_wa);
  insert into stempel_log (wa, keterangan) values (p_wa, p_ket);
  update pembeli p set
    stempel = case when p.stempel + 1 >= 10 then 0 else p.stempel + 1 end,
    voucher = p.voucher + case when p.stempel + 1 >= 10 then 1 else 0 end,
    voucher_sampai = case when p.stempel + 1 >= 10 then now() + interval '30 days' else p.voucher_sampai end
  where p.wa = p_wa returning * into r;
  return r;
end $$;

-- ---------- pembeli ----------
-- Pembeli mendaftar tanpa kode. Nama boleh diganti selama kartu belum pernah di-scan penjual.
create or replace function daftar(p_wa text, p_nama text)
returns table (wa text, nama text, stempel int, voucher int)
language sql security definer set search_path = public as $$
  insert into pembeli as p (wa, nama) values (p_wa, p_nama)
  on conflict (wa) do update set nama = case when p.terverifikasi then p.nama else excluded.nama end
  returning p.wa, p.nama, p.stempel, p.voucher;
$$;

-- ponytail: siapa pun yang tahu nomor bisa melihat kartu dan pesanannya; tambah token rahasia per kartu kalau ini jadi masalah.
drop function if exists kartu(text);
create function kartu(p_wa text)
returns table (wa text, nama text, stempel int, voucher int, voucher_sampai timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform hanguskan_voucher(p_wa);
  return query select p.wa, p.nama, p.stempel, p.voucher, p.voucher_sampai from pembeli p where p.wa = p_wa;
end $$;

create or replace function riwayat_stempel(p_wa text)
returns table (waktu timestamptz, jenis text, keterangan text)
language sql stable security definer set search_path = public as $$
  select l.waktu, l.jenis, l.keterangan from stempel_log l where l.wa = p_wa order by l.waktu desc limit 15;
$$;

create or replace function usul(p_wa text, p_isi text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from usulan u where u.wa = p_wa and u.dibuat > now() - interval '1 day') >= 3 then
    raise exception 'Maksimal 3 usulan per hari';
  end if;
  insert into usulan (wa, isi) values (p_wa, trim(p_isi));
end $$;

-- Pre-order. Harga dihitung ulang di server dari menu penjual, jadi tidak bisa diakali dari HP pembeli.
-- p_porsi: {"kecil": 5, "besar": 2}. Ambil hari ini (kalau jamnya belum lewat) atau besok.
create or replace function buat_pesanan(p_wa text, p_porsi jsonb, p_titik text, p_jam text, p_tanggal date, p_bayar text, p_catatan text default null)
returns pesanan
language plpgsql security definer set search_path = public as $$
declare pj penjual; isi jsonb; n_porsi int; n_total int; r pesanan;
begin
  select * into pj from penjual where id = 1;
  if not exists (select 1 from pembeli where wa = p_wa) then raise exception 'Masuk dulu sebelum memesan'; end if;
  if not exists (select 1 from jsonb_array_elements(pj.jadwal) t where t->>'titik' = p_titik and t->>'jam' = p_jam) then
    raise exception 'Titik ambil tidak ada di jadwal';
  end if;
  if p_tanggal not in (hari_ini(), hari_ini() + 1) or (p_tanggal + p_jam::time) < (now() at time zone 'Asia/Jakarta') then
    raise exception 'Jam ambil sudah lewat, pilih titik lain';
  end if;
  if (select count(*) from pesanan where wa = p_wa and status in ('baru', 'disiapkan', 'siap')) >= 3 then
    raise exception 'Masih ada 3 pesanan yang belum selesai';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m->>'id', 'nama', m->>'nama', 'harga', (m->>'harga')::int, 'jumlah', (p_porsi->>(m->>'id'))::int)), '[]'),
         coalesce(sum((p_porsi->>(m->>'id'))::int), 0), coalesce(sum((p_porsi->>(m->>'id'))::int * (m->>'harga')::int), 0)
    into isi, n_porsi, n_total
  from jsonb_array_elements(pj.menu) m
  where (m->>'tersedia')::boolean and coalesce((p_porsi->>(m->>'id'))::int, 0) between 1 and 50;
  if n_porsi = 0 then raise exception 'Pilih menu dulu'; end if;
  if n_porsi > 100 then raise exception 'Pesanan terlalu banyak, hubungi penjual'; end if;
  insert into pesanan (wa, isi, porsi, total, titik, jam, tanggal, bayar, catatan)
  values (p_wa, isi, n_porsi, n_total, p_titik, p_jam, p_tanggal, p_bayar, nullif(trim(p_catatan), ''))
  returning * into r;
  return r;
end $$;

create or replace function pesanan_saya(p_wa text)
returns setof pesanan
language sql stable security definer set search_path = public as $$
  select * from pesanan where wa = p_wa order by dibuat desc limit 10;
$$;

create or replace function batal_pesanan(p_wa text, p_id bigint) returns pesanan
language plpgsql security definer set search_path = public as $$
declare r pesanan;
begin
  update pesanan set status = 'batal', diubah = now() where id = p_id and wa = p_wa and status = 'baru' returning * into r;
  if r.id is null then raise exception 'Pesanan sudah diproses penjual, tidak bisa dibatalkan'; end if;
  return r;
end $$;

create or replace function langganan_simpan(p_wa text, p_endpoint text, p_p256dh text, p_auth text, p_titik text) returns void
language sql security definer set search_path = public as $$
  insert into langganan (endpoint, wa, p256dh, auth, titik) values (p_endpoint, p_wa, p_p256dh, p_auth, p_titik)
  on conflict (endpoint) do update set wa = excluded.wa, p256dh = excluded.p256dh, auth = excluded.auth, titik = excluded.titik;
$$;
create or replace function langganan_hapus(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from langganan where endpoint = p_endpoint; $$;

-- ---------- penjual ----------
-- Satu scan = satu stempel. Kartu yang sama dalam 1 menit tidak dihitung lagi (dobel = true).
drop function if exists beri_stempel(text, text);
create or replace function beri_stempel(p_wa text, p_nama text default null, p_ket text default 'Beli di rombong')
returns table (nama text, stempel int, voucher int, dobel boolean)
language plpgsql security definer set search_path = public as $$
declare r pembeli;
begin
  perform khusus_penjual();
  insert into pembeli as p (wa, nama, terverifikasi) values (p_wa, coalesce(p_nama, 'Pembeli'), true)
  on conflict (wa) do update set terverifikasi = true, nama = coalesce(p_nama, p.nama);
  perform hanguskan_voucher(p_wa);
  if exists (select 1 from stempel_log l where l.wa = p_wa and l.jenis = 'stempel' and l.waktu > now() - interval '1 minute') then
    select * into r from pembeli p where p.wa = p_wa;
    return query select r.nama, r.stempel, r.voucher, true;
    return;
  end if;
  r := tambah_stempel(p_wa, p_ket);
  return query select r.nama, r.stempel, r.voucher, false;
end $$;

create or replace function pakai_voucher(p_wa text)
returns table (nama text, stempel int, voucher int)
language plpgsql security definer set search_path = public as $$
declare r pembeli;
begin
  perform khusus_penjual();
  perform hanguskan_voucher(p_wa);
  update pembeli p set voucher = p.voucher - 1 where p.wa = p_wa and p.voucher > 0 returning * into r;
  if r.wa is null then raise exception 'voucher habis'; end if;
  insert into stempel_log (wa, jenis, keterangan) values (p_wa, 'voucher', 'Tukar 1 porsi gratis');
  return query select r.nama, r.stempel, r.voucher;
end $$;

-- Ubah status pre-order. Selesai = sudah diserahkan dan dibayar, stempel pembeli otomatis +1 sekali.
create or replace function ubah_pesanan(p_id bigint, p_status text default null, p_lunas boolean default null)
returns pesanan
language plpgsql security definer set search_path = public as $$
declare r pesanan;
begin
  perform khusus_penjual();
  update pesanan set
    status = coalesce(p_status, status),
    lunas = coalesce(p_lunas, lunas) or coalesce(p_status, status) = 'selesai',
    diubah = now()
  where id = p_id returning * into r;
  if r.id is null then raise exception 'Pesanan tidak ditemukan'; end if;
  if r.status = 'selesai' and not r.stempel_diberi then
    perform tambah_stempel(r.wa, 'Pre-order ' || case when r.bayar = 'qris' then 'QRIS' else 'tunai' end);
    update pesanan set stempel_diberi = true where id = r.id returning * into r;
  end if;
  return r;
end $$;

-- Ringkasan hari ini untuk Mode Jualan (zona waktu WIB).
drop function if exists ringkasan_hari();
create function ringkasan_hari()
returns table (stempel bigint, pelanggan bigint, voucher bigint, pesanan bigint)
language sql stable security definer set search_path = public as $$
  select count(*) filter (where jenis = 'stempel'),
         count(distinct wa) filter (where jenis = 'stempel'),
         count(*) filter (where jenis = 'voucher'),
         (select count(*) from pesanan where tanggal = hari_ini() and status not in ('ditolak', 'batal'))
  from stempel_log
  where auth.role() = 'authenticated' and (waktu at time zone 'Asia/Jakarta')::date = hari_ini();
$$;

create or replace function tutup_hari(p_bawa int, p_sisa int, p_uang int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform khusus_penjual();
  insert into tutup_harian (tanggal, bawa, sisa, uang) values (hari_ini(), p_bawa, p_sisa, p_uang)
  on conflict (tanggal) do update set bawa = excluded.bawa, sisa = excluded.sisa, uang = excluded.uang, diubah = now();
end $$;

-- Rekap per hari untuk p_hari terakhir (termasuk hari ini), ditambah besok untuk pre-order yang sudah masuk.
create or replace function rekap(p_hari int)
returns table (tanggal date, stempel bigint, pelanggan bigint, pesanan bigint, porsi_pesanan bigint, uang_pesanan bigint, bawa int, sisa int, uang int)
language sql stable security definer set search_path = public as $$
  select d::date,
    (select count(*) from stempel_log l where l.jenis = 'stempel' and (l.waktu at time zone 'Asia/Jakarta')::date = d::date),
    (select count(distinct l.wa) from stempel_log l where l.jenis = 'stempel' and (l.waktu at time zone 'Asia/Jakarta')::date = d::date),
    (select count(*) from pesanan p where p.tanggal = d::date and p.status not in ('ditolak', 'batal')),
    (select coalesce(sum(p.porsi), 0) from pesanan p where p.tanggal = d::date and p.status not in ('ditolak', 'batal')),
    (select coalesce(sum(p.total), 0) from pesanan p where p.tanggal = d::date and p.status not in ('ditolak', 'batal')),
    t.bawa, t.sisa, t.uang
  from generate_series((hari_ini() - (least(greatest(p_hari, 1), 60) - 1))::timestamp, (hari_ini() + 1)::timestamp, interval '1 day') d
  left join tutup_harian t on t.tanggal = d::date
  where auth.role() = 'authenticated'
  order by 1;
$$;

create or replace function pelanggan_setia(p_hari int)
returns table (wa text, nama text, kali bigint, stempel int, voucher int)
language sql stable security definer set search_path = public as $$
  select p.wa, p.nama, count(*), p.stempel, p.voucher
  from stempel_log l join pembeli p on p.wa = l.wa
  where auth.role() = 'authenticated' and l.jenis = 'stempel'
    and (l.waktu at time zone 'Asia/Jakarta')::date > hari_ini() - least(greatest(p_hari, 1), 60)
  group by p.wa order by 3 desc, p.stempel desc limit 5;
$$;

-- ---------- hak jalankan fungsi ----------
revoke execute on function hanguskan_voucher(text), tambah_stempel(text, text), khusus_penjual() from public, anon, authenticated;
revoke execute on function beri_stempel(text, text, text), pakai_voucher(text), ubah_pesanan(bigint, text, boolean), ringkasan_hari(),
  tutup_hari(int, int, int), rekap(int), pelanggan_setia(int) from public, anon;
grant execute on function beri_stempel(text, text, text), pakai_voucher(text), ubah_pesanan(bigint, text, boolean), ringkasan_hari(),
  tutup_hari(int, int, int), rekap(int), pelanggan_setia(int) to authenticated;
grant execute on function daftar(text, text), kartu(text), riwayat_stempel(text), usul(text, text),
  buat_pesanan(text, jsonb, text, text, date, text, text), pesanan_saya(text), batal_pesanan(text, bigint),
  langganan_simpan(text, text, text, text, text), langganan_hapus(text) to anon, authenticated;
