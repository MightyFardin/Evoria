-- Optional Database-Level Security Lockdown (run AFTER creating an admin email/password user in Supabase Auth).
-- Go to: Supabase Dashboard -> Authentication -> Users -> Add user
-- Once created, run this SQL to block anonymous writes directly against the REST API.
-- Note: Public storefront reading (SELECT) stays open for all customers.

-- Products: public read, authenticated write only
drop policy if exists "Allow insert products" on public.products;
drop policy if exists "Allow update products" on public.products;
drop policy if exists "Allow delete products" on public.products;

create policy "Authenticated can insert products"
  on public.products for insert
  to authenticated
  with check (true);

create policy "Authenticated can update products"
  on public.products for update
  to authenticated
  using (true);

create policy "Authenticated can delete products"
  on public.products for delete
  to authenticated
  using (true);

-- Combos: public read, authenticated write only
drop policy if exists "Allow insert combos" on public.combos;
drop policy if exists "Allow update combos" on public.combos;
drop policy if exists "Allow delete combos" on public.combos;

create policy "Authenticated can insert combos"
  on public.combos for insert
  to authenticated
  with check (true);

create policy "Authenticated can update combos"
  on public.combos for update
  to authenticated
  using (true);

create policy "Authenticated can delete combos"
  on public.combos for delete
  to authenticated
  using (true);

-- Site settings: public read, authenticated write only
drop policy if exists "Allow insert site_settings" on public.site_settings;
drop policy if exists "Allow update site_settings" on public.site_settings;

create policy "Authenticated can insert site_settings"
  on public.site_settings for insert
  to authenticated
  with check (true);

create policy "Authenticated can update site_settings"
  on public.site_settings for update
  to authenticated
  using (true);

-- Remove anonymous write grants (keep SELECT public)
revoke insert, update, delete on table public.products from anon;
revoke insert, update, delete on table public.combos from anon;
revoke insert, update, delete on table public.site_settings from anon;
