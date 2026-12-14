-- Skema database Pentol Barokah (Sprint 2).
-- Jalankan sekali di Supabase: SQL Editor > New query > tempel > Run.
-- Hanya ada satu penjual (ayah). Akun penjual dibuat manual di Authentication > Users,
-- dan pendaftaran akun baru dimatikan, jadi role "authenticated" = penjual.

create table if not exists penjual (
  id int primary key default 1 check (id = 1),
  nama text not null default 'Pak Harun',
  jualan boolean not null default false,
  lat double precision,
  lng double precision,
  akurasi real,
  lokasi_at timestamptz,
  jadwal jsonb not null default '[]',
  menu jsonb not null default '[]'
);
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

create table if not exists stempel_log (
  id bigint generated always as identity primary key,
  wa text not null references pembeli (wa),
  jenis text not null default 'stempel' check (jenis in ('stempel', 'voucher')),
  waktu timestamptz not null default now()
);

-- Proyek Supabase baru tidak memberi izin tabel ke anon/authenticated secara otomatis.
grant select on penjual to anon, authenticated;
grant update on penjual to authenticated;
grant select on pembeli, stempel_log to authenticated;

alter table penjual enable row level security;
alter table pembeli enable row level security;
alter table stempel_log enable row level security;

drop policy if exists penjual_baca on penjual;
create policy penjual_baca on penjual for select using (true);
drop policy if exists penjual_ubah on penjual;
create policy penjual_ubah on penjual for update to authenticated using (true) with check (true);
drop policy if exists pembeli_baca on pembeli;
create policy pembeli_baca on pembeli for select to authenticated using (true);
drop policy if exists log_baca on stempel_log;
create policy log_baca on stempel_log for select to authenticated using (true);

-- Pembeli mendaftar tanpa kode. Nama baru boleh diganti selama kartu belum pernah di-scan penjual.
create or replace function daftar(p_wa text, p_nama text)
returns table (wa text, nama text, stempel int, voucher int)
language sql security definer set search_path = public as $$
  insert into pembeli as p (wa, nama) values (p_wa, p_nama)
  on conflict (wa) do update set nama = case when p.terverifikasi then p.nama else excluded.nama end
  returning p.wa, p.nama, p.stempel, p.voucher;
$$;

-- ponytail: siapa pun yang tahu nomor bisa melihat jumlah stempelnya; tambah token rahasia per kartu kalau ini jadi masalah.
create or replace function kartu(p_wa text)
returns table (wa text, nama text, stempel int, voucher int)
language sql stable security definer set search_path = public as $$
  select p.wa, p.nama, p.stempel, p.voucher from pembeli p where p.wa = p_wa;
$$;

-- Satu scan = satu stempel. Kartu yang sama dalam 1 menit tidak dihitung lagi (dobel = true).
-- Stempel ke-10 berubah jadi 1 voucher dan hitungan stempel kembali ke 0.
create or replace function beri_stempel(p_wa text, p_nama text default null)
returns table (nama text, stempel int, voucher int, dobel boolean)
language plpgsql security definer set search_path = public as $$
declare r pembeli;
begin
  if auth.role() is distinct from 'authenticated' then raise exception 'khusus penjual'; end if;
  insert into pembeli as p (wa, nama, terverifikasi) values (p_wa, coalesce(p_nama, 'Pembeli'), true)
  on conflict (wa) do update set terverifikasi = true, nama = coalesce(p_nama, p.nama);
  if exists (select 1 from stempel_log l where l.wa = p_wa and l.jenis = 'stempel'
             and l.waktu > now() - interval '1 minute') then
    select * into r from pembeli p where p.wa = p_wa;
    return query select r.nama, r.stempel, r.voucher, true;
    return;
  end if;
  insert into stempel_log (wa) values (p_wa);
  update pembeli p set
    stempel = case when p.stempel + 1 >= 10 then 0 else p.stempel + 1 end,
    voucher = p.voucher + case when p.stempel + 1 >= 10 then 1 else 0 end
  where p.wa = p_wa returning * into r;
  return query select r.nama, r.stempel, r.voucher, false;
end $$;

create or replace function pakai_voucher(p_wa text)
returns table (nama text, stempel int, voucher int)
language plpgsql security definer set search_path = public as $$
declare r pembeli;
begin
  if auth.role() is distinct from 'authenticated' then raise exception 'khusus penjual'; end if;
  update pembeli p set voucher = p.voucher - 1 where p.wa = p_wa and p.voucher > 0 returning * into r;
  if r.wa is null then raise exception 'voucher habis'; end if;
  insert into stempel_log (wa, jenis) values (p_wa, 'voucher');
  return query select r.nama, r.stempel, r.voucher;
end $$;

-- Ringkasan hari ini untuk penjual (zona waktu WIB).
create or replace function ringkasan_hari()
returns table (stempel bigint, pelanggan bigint, voucher bigint)
language sql stable security definer set search_path = public as $$
  select count(*) filter (where jenis = 'stempel'),
         count(distinct wa) filter (where jenis = 'stempel'),
         count(*) filter (where jenis = 'voucher')
  from stempel_log
  where auth.role() = 'authenticated'
    and (waktu at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date;
$$;

revoke execute on function beri_stempel(text, text), pakai_voucher(text), ringkasan_hari() from public, anon;
grant execute on function beri_stempel(text, text), pakai_voucher(text), ringkasan_hari() to authenticated;
grant execute on function daftar(text, text), kartu(text) to anon, authenticated;
