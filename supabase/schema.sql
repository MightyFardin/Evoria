-- Run this in your Supabase SQL Editor to set up the Evoria products table.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  brand text not null,
  name text not null,
  category text not null,
  volume text not null default '30 ml',
  price_bdt numeric not null default 0,
  compare_price_bdt numeric,
  price_usd numeric not null default 0,
  status text not null default 'In Stock',
  is_new boolean not null default false,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  key_active text not null default '',
  skin_types text[] not null default '{}',
  routine text not null default 'AM / PM',
  description text not null default '',
  image text not null default '',
  variants jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on table public.products to anon, authenticated, service_role;

-- Public read access for the Evoria price list
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  using (true);

-- Catalog management policies (tighten to authenticated users in production)
drop policy if exists "Allow insert products" on public.products;
create policy "Allow insert products"
  on public.products for insert
  with check (true);

drop policy if exists "Allow update products" on public.products;
create policy "Allow update products"
  on public.products for update
  using (true);

drop policy if exists "Allow delete products" on public.products;
create policy "Allow delete products"
  on public.products for delete
  using (true);

-- Combo offers / bundles
create table if not exists public.combos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tag text not null default 'Bundle',
  items text[] not null default '{}',
  price_bdt numeric not null default 0,
  compare_price_bdt numeric not null default 0,
  description text not null default '',
  image text not null default '',
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.combos enable row level security;
grant select, insert, update, delete on table public.combos to anon, authenticated, service_role;

drop policy if exists "Public can read combos" on public.combos;
create policy "Public can read combos" on public.combos for select using (true);
drop policy if exists "Allow insert combos" on public.combos;
create policy "Allow insert combos" on public.combos for insert with check (true);
drop policy if exists "Allow update combos" on public.combos;
create policy "Allow update combos" on public.combos for update using (true);
drop policy if exists "Allow delete combos" on public.combos;
create policy "Allow delete combos" on public.combos for delete using (true);

-- Site customization & contact settings (single row id = 'default')
create table if not exists public.site_settings (
  id text primary key default 'default',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
grant select, insert, update, delete on table public.site_settings to anon, authenticated, service_role;

drop policy if exists "Public can read site_settings" on public.site_settings;
create policy "Public can read site_settings" on public.site_settings for select using (true);
drop policy if exists "Allow insert site_settings" on public.site_settings;
create policy "Allow insert site_settings" on public.site_settings for insert with check (true);
drop policy if exists "Allow update site_settings" on public.site_settings;
create policy "Allow update site_settings" on public.site_settings for update using (true);

insert into public.site_settings (id, config)
values ('default', '{}'::jsonb)
on conflict (id) do nothing;

-- Admin passcode verification (bcrypt hash stored privately, never readable by anon)
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admin_secrets (
  id text primary key default 'default',
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_secrets enable row level security;
revoke all on table public.admin_secrets from anon, authenticated;

-- Replace YOUR_PASSCODE_HERE before running in SQL Editor:
-- insert into public.admin_secrets (id, pin_hash)
-- values ('default', extensions.crypt('YOUR_PASSCODE_HERE', extensions.gen_salt('bf')))
-- on conflict (id) do update set pin_hash = excluded.pin_hash, updated_at = now();

create or replace function public.verify_admin_pin(pin_input text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1
    from public.admin_secrets
    where id = 'default'
      and pin_hash = extensions.crypt(coalesce(pin_input, ''), pin_hash)
  );
$$;

grant execute on function public.verify_admin_pin(text) to anon, authenticated;
