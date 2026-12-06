-- Customer profile details and reusable delivery addresses.
alter table public.profiles
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists alternate_phone text,
  add column if not exists city text,
  add column if not exists postal_code text;

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  alternate_phone text,
  governorate text not null,
  city text not null,
  postal_code text,
  address_line text not null,
  additional_directions text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_addresses_label_check check (length(trim(label)) between 1 and 40),
  constraint customer_addresses_recipient_check check (length(trim(recipient_name)) >= 2),
  constraint customer_addresses_phone_check check (length(regexp_replace(phone, '[^0-9]', '', 'g')) >= 8),
  constraint customer_addresses_governorate_check check (length(trim(governorate)) >= 2),
  constraint customer_addresses_city_check check (length(trim(city)) >= 2),
  constraint customer_addresses_address_check check (length(trim(address_line)) >= 5)
);

create index if not exists customer_addresses_user_idx
  on public.customer_addresses(user_id, is_default desc, created_at desc);
create unique index if not exists customer_addresses_one_default_per_user
  on public.customer_addresses(user_id) where is_default;

create or replace function public.set_customer_address_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists customer_addresses_updated_at on public.customer_addresses;
create trigger customer_addresses_updated_at
before update on public.customer_addresses
for each row execute function public.set_customer_address_updated_at();

alter table public.customer_addresses enable row level security;

drop policy if exists "customers read own addresses" on public.customer_addresses;
create policy "customers read own addresses"
on public.customer_addresses for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "customers add own addresses" on public.customer_addresses;
create policy "customers add own addresses"
on public.customer_addresses for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "customers update own addresses" on public.customer_addresses;
create policy "customers update own addresses"
on public.customer_addresses for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "customers delete own addresses" on public.customer_addresses;
create policy "customers delete own addresses"
on public.customer_addresses for delete to authenticated
using (user_id = (select auth.uid()));

-- Data API privileges are limited to authenticated users; RLS scopes rows to the owner.
grant select, insert, update, delete on public.customer_addresses to authenticated;
