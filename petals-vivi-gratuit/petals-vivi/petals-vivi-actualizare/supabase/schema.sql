-- =====================================================================
-- Petals.vivi – baza de date Supabase
-- 1) Schimbă emailul de mai jos cu emailul contului tău de admin
-- 2) Copiază tot și rulează în Supabase → SQL Editor → Run
-- =====================================================================

create table if not exists admins (email text primary key);
insert into admins (email) values ('EMAILUL-TAU@exemplu.ro') on conflict do nothing;   -- <== SCHIMBĂ AICI

create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create table if not exists offers        (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists reviews       (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists questions     (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists subscribers   (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists site_errors   (id bigserial primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists events        (id bigserial primary key, t bigint not null, vid text, type text, page text, product text, q text, n int, device text, ref text);
create table if not exists clicks        (id bigserial primary key, page text, x real, y int, h int, created_at timestamptz default now());
create table if not exists live          (vid text primary key, data jsonb not null, last_seen bigint not null);
create table if not exists chat_messages (id bigserial primary key, sid text not null, role text, content text, links jsonb, handoff boolean default false, page text, t bigint);
create table if not exists chat_flags    (sid text primary key, seen boolean default false);
create table if not exists settings      (id int primary key default 1, data jsonb not null default '{}'::jsonb);
create table if not exists overrides     (id text primary key, data jsonb not null default '{}'::jsonb);

create index if not exists events_t on events (t);
create index if not exists clicks_page on clicks (page);
create index if not exists chat_sid on chat_messages (sid);
create index if not exists live_seen on live (last_seen);

do $$ declare t text; begin
  foreach t in array array['admins','offers','reviews','questions','subscribers','site_errors','events','clicks','live','chat_messages','chat_flags','settings','overrides'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists admin_all on %I', t);
    execute format('create policy admin_all on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

-- vizitatorii pot DOAR să trimită (nu pot citi datele altora)
drop policy if exists pub_insert on offers;        create policy pub_insert on offers        for insert to anon with check (data->>'status' = 'nou');
drop policy if exists pub_insert on subscribers;   create policy pub_insert on subscribers   for insert to anon with check (true);
drop policy if exists pub_insert on site_errors;   create policy pub_insert on site_errors   for insert to anon with check (true);
drop policy if exists pub_insert on events;        create policy pub_insert on events        for insert to anon with check (true);
drop policy if exists pub_insert on clicks;        create policy pub_insert on clicks        for insert to anon with check (true);
drop policy if exists pub_insert on chat_messages; create policy pub_insert on chat_messages for insert to anon with check (true);
drop policy if exists pub_insert on reviews;       create policy pub_insert on reviews       for insert to anon with check (data->>'status' = 'în așteptare' and coalesce((data->>'verified')::boolean, false) = false);
drop policy if exists pub_insert on questions;     create policy pub_insert on questions     for insert to anon with check (coalesce(data->>'answer', '') = '');
-- prezență live
drop policy if exists pub_ins on live; create policy pub_ins on live for insert to anon with check (true);
drop policy if exists pub_upd on live; create policy pub_upd on live for update to anon using (true) with check (true);
drop policy if exists pub_sel on live; create policy pub_sel on live for select to anon using (true);
-- ce poate citi oricine
drop policy if exists pub_read on reviews;   create policy pub_read on reviews   for select to anon using (data->>'status' = 'aprobat');
drop policy if exists pub_read on questions; create policy pub_read on questions for select to anon using (coalesce(data->>'answer', '') <> '' and coalesce(data->>'status', '') <> 'ascuns');
drop policy if exists pub_read on settings;  create policy pub_read on settings  for select to anon using (true);
drop policy if exists pub_read on overrides; create policy pub_read on overrides for select to anon using (true);

insert into settings (id, data) values (1, '{}'::jsonb) on conflict do nothing;
