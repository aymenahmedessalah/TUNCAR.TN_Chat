-- TUNCAR.TN production data foundation
-- Apply in Supabase SQL Editor. Never expose the service_role key in the browser.

create extension if not exists pgcrypto;

create type public.app_role as enum ('customer','seller','catalog_admin','orders_admin','super_admin','owner');
create type public.listing_condition as enum ('new','used','refurbished','for_parts');
create type public.listing_status as enum ('draft','pending_review','active','paused','sold','rejected');
create type public.order_status as enum ('pending','accepted','preparing','shipped','delivered','completed','cancelled','disputed','refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  phone text,
  governorate text,
  role public.app_role not null default 'customer',
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicle_makes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true
);
create table public.vehicle_models (
  id uuid primary key default gen_random_uuid(),
  make_id uuid not null references public.vehicle_makes(id),
  name text not null,
  slug text not null,
  unique(make_id,slug)
);
create table public.vehicle_generations (
  id uuid primary key default gen_random_uuid(),
  model_id uuid not null references public.vehicle_models(id),
  name text not null,
  chassis_code text,
  year_from smallint not null,
  year_to smallint,
  check(year_to is null or year_to >= year_from)
);
create table public.vehicle_engines (
  id uuid primary key default gen_random_uuid(),
  generation_id uuid not null references public.vehicle_generations(id),
  engine_code text,
  display_name text not null,
  displacement_cc integer,
  fuel text not null,
  power_kw numeric(7,2),
  gearbox text,
  production_from smallint,
  production_to smallint
);

create table public.part_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.part_categories(id),
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0
);
create table public.parts (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.part_categories(id),
  name text not null,
  description text,
  oem_references text[] not null default '{}',
  brand text,
  created_at timestamptz not null default now()
);
create index parts_oem_refs_gin on public.parts using gin(oem_references);
create index parts_name_search on public.parts using gin(to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(brand,'')));

create table public.part_fitments (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references public.parts(id) on delete cascade,
  engine_id uuid not null references public.vehicle_engines(id) on delete cascade,
  notes text,
  verification_source text,
  verified_at timestamptz,
  unique(part_id,engine_id)
);

create table public.seller_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id),
  part_id uuid not null references public.parts(id),
  title text not null,
  description text,
  reference_code text,
  brand text,
  condition public.listing_condition not null,
  price_tnd numeric(12,3) not null check(price_tnd > 0),
  quantity integer not null default 1 check(quantity >= 0),
  governorate text,
  status public.listing_status not null default 'pending_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index active_listing_part_price on public.seller_listings(part_id,price_tnd) where status='active';
create index seller_listing_owner on public.seller_listings(seller_id,status);

create table public.listing_fitments (
  listing_id uuid not null references public.seller_listings(id) on delete cascade,
  engine_id uuid not null references public.vehicle_engines(id),
  verification_note text,
  primary key(listing_id,engine_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity unique,
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  status public.order_status not null default 'pending',
  subtotal_tnd numeric(12,3) not null check(subtotal_tnd >= 0),
  shipping_tnd numeric(12,3) not null default 0 check(shipping_tnd >= 0),
  total_tnd numeric(12,3) generated always as (subtotal_tnd + shipping_tnd) stored,
  shipping_name text not null,
  shipping_phone text not null,
  shipping_governorate text not null,
  shipping_address text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  listing_id uuid not null references public.seller_listings(id),
  part_id uuid not null references public.parts(id),
  title_snapshot text not null,
  reference_snapshot text,
  condition_snapshot public.listing_condition not null,
  unit_price_tnd numeric(12,3) not null check(unit_price_tnd > 0),
  quantity integer not null check(quantity > 0)
);
create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  event_type text not null,
  note text,
  created_at timestamptz not null default now()
);

create table public.listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.seller_listings(id) on delete cascade,
  storage_path text not null,
  sort_order integer not null default 0
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger listings_updated_at before update on public.seller_listings for each row execute function public.set_updated_at();
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

-- New accounts are always customers. Elevated roles must be assigned by a trusted admin process.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.vehicle_makes enable row level security;
alter table public.vehicle_models enable row level security;
alter table public.vehicle_generations enable row level security;
alter table public.vehicle_engines enable row level security;
alter table public.part_categories enable row level security;
alter table public.parts enable row level security;
alter table public.part_fitments enable row level security;
alter table public.seller_listings enable row level security;
alter table public.listing_fitments enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.listing_media enable row level security;

create or replace function public.has_role(allowed public.app_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = any(allowed) and not p.is_suspended);
$$;

create policy "profiles read self or admins" on public.profiles for select
using (id = (select auth.uid()) or public.has_role(array['owner','super_admin']::public.app_role[]));
create policy "profiles update self" on public.profiles for update
using (id = (select auth.uid()) and not is_suspended)
with check (id = (select auth.uid()) and role = (select role from public.profiles where id = (select auth.uid())));

create policy "public read active makes" on public.vehicle_makes for select using (is_active);
create policy "public read models" on public.vehicle_models for select using (true);
create policy "public read generations" on public.vehicle_generations for select using (true);
create policy "public read engines" on public.vehicle_engines for select using (true);
create policy "public read categories" on public.part_categories for select using (true);
create policy "public read parts" on public.parts for select using (true);
create policy "public read fitments" on public.part_fitments for select using (true);

create policy "public read active listings" on public.seller_listings for select using (status='active' or seller_id=(select auth.uid()) or public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "seller create own listings" on public.seller_listings for insert
with check (seller_id=(select auth.uid()) and public.has_role(array['seller']::public.app_role[]));
create policy "seller update own draft listings" on public.seller_listings for update
using (seller_id=(select auth.uid()) and status in ('draft','pending_review','paused') or public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (seller_id=(select auth.uid()) or public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "public read listing fitments" on public.listing_fitments for select using (true);
create policy "seller manage own listing fitments" on public.listing_fitments for all
using (exists(select 1 from public.seller_listings l where l.id=listing_id and l.seller_id=(select auth.uid())))
with check (exists(select 1 from public.seller_listings l where l.id=listing_id and l.seller_id=(select auth.uid())));

create policy "buyers and sellers read own orders" on public.orders for select
using (buyer_id=(select auth.uid()) or seller_id=(select auth.uid()) or public.has_role(array['owner','super_admin','orders_admin']::public.app_role[]));
create policy "buyers create orders" on public.orders for insert
with check (buyer_id=(select auth.uid()) and status='pending');
create policy "order participants read items" on public.order_items for select
using (exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=(select auth.uid()) or o.seller_id=(select auth.uid()) or public.has_role(array['owner','super_admin','orders_admin']::public.app_role[]))));
create policy "order participants read events" on public.order_events for select
using (exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=(select auth.uid()) or o.seller_id=(select auth.uid()) or public.has_role(array['owner','super_admin','orders_admin']::public.app_role[]))));
create policy "order participants add events" on public.order_events for insert
with check (actor_id=(select auth.uid()) and exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=(select auth.uid()) or o.seller_id=(select auth.uid()))));

create policy "public read listing media" on public.listing_media for select
using (exists(select 1 from public.seller_listings l where l.id=listing_id and l.status='active') or exists(select 1 from public.seller_listings l where l.id=listing_id and l.seller_id=(select auth.uid())));
create policy "seller manage own listing media" on public.listing_media for all
using (exists(select 1 from public.seller_listings l where l.id=listing_id and l.seller_id=(select auth.uid())))
with check (exists(select 1 from public.seller_listings l where l.id=listing_id and l.seller_id=(select auth.uid())));

-- No browser client can grant itself owner/admin roles. Use Supabase SQL Editor as project owner
-- to promote the first owner after creating the account:
-- update public.profiles set role='owner' where id='AUTH_USER_UUID';


-- Seller onboarding: accounts cannot self-assign the seller role.
create table public.seller_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  business_name text not null,
  tax_identifier text,
  contact_phone text not null,
  governorate text not null,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.seller_applications enable row level security;
create policy "seller application owner and admins read" on public.seller_applications for select
using (user_id=(select auth.uid()) or public.has_role(array['owner','super_admin']::public.app_role[]));
create policy "customer submits seller application" on public.seller_applications for insert
with check (user_id=(select auth.uid()) and status='pending');
create policy "admins review seller applications" on public.seller_applications for update
using (public.has_role(array['owner','super_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin']::public.app_role[]));

-- Atomic single-listing checkout. Price, seller, stock and fitment are read from the database,
-- never trusted from browser-submitted totals.
create or replace function public.place_order(
  p_listing_id uuid,
  p_quantity integer,
  p_engine_id uuid,
  p_shipping_name text,
  p_shipping_phone text,
  p_shipping_governorate text,
  p_shipping_address text,
  p_shipping_tnd numeric default 0
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer uuid := (select auth.uid());
  v_listing public.seller_listings%rowtype;
  v_order_id uuid;
begin
  if v_buyer is null then raise exception 'Authentication required'; end if;
  if p_quantity is null or p_quantity < 1 then raise exception 'Invalid quantity'; end if;
  if p_shipping_tnd is null or p_shipping_tnd < 0 then raise exception 'Invalid shipping amount'; end if;
  if length(trim(coalesce(p_shipping_name,''))) < 2
     or length(trim(coalesce(p_shipping_phone,''))) < 6
     or length(trim(coalesce(p_shipping_governorate,''))) < 2
     or length(trim(coalesce(p_shipping_address,''))) < 5 then
    raise exception 'Complete shipping details are required';
  end if;

  select * into v_listing
  from public.seller_listings
  where id=p_listing_id and status='active'
  for update;

  if not found then raise exception 'Listing is unavailable'; end if;
  if v_listing.seller_id=v_buyer then raise exception 'You cannot buy your own listing'; end if;
  if v_listing.quantity < p_quantity then raise exception 'Insufficient stock'; end if;
  if not exists (
    select 1 from public.listing_fitments
    where listing_id=p_listing_id and engine_id=p_engine_id
  ) then raise exception 'Vehicle compatibility is not confirmed for this listing'; end if;

  insert into public.orders(
    buyer_id,seller_id,status,subtotal_tnd,shipping_tnd,
    shipping_name,shipping_phone,shipping_governorate,shipping_address
  ) values (
    v_buyer,v_listing.seller_id,'pending',v_listing.price_tnd*p_quantity,p_shipping_tnd,
    trim(p_shipping_name),trim(p_shipping_phone),trim(p_shipping_governorate),trim(p_shipping_address)
  ) returning id into v_order_id;

  insert into public.order_items(
    order_id,listing_id,part_id,title_snapshot,reference_snapshot,condition_snapshot,unit_price_tnd,quantity
  ) values (
    v_order_id,v_listing.id,v_listing.part_id,v_listing.title,v_listing.reference_code,
    v_listing.condition,v_listing.price_tnd,p_quantity
  );

  update public.seller_listings set quantity=quantity-p_quantity,
    status=case when quantity-p_quantity=0 then 'sold'::public.listing_status else status end
  where id=p_listing_id;

  insert into public.order_events(order_id,actor_id,event_type,note)
  values(v_order_id,v_buyer,'order_placed','Order created and stock reserved atomically.');
  return v_order_id;
end;
$$;
revoke all on function public.place_order(uuid,integer,uuid,text,text,text,text,numeric) from public;
grant execute on function public.place_order(uuid,integer,uuid,text,text,text,text,numeric) to authenticated;

-- Seller status transitions are limited to the seller who owns the order.
create or replace function public.seller_update_order_status(p_order_id uuid,p_new_status public.order_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_actor uuid := (select auth.uid()); v_order public.orders%rowtype;
begin
  if v_actor is null then raise exception 'Authentication required'; end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found or v_order.seller_id<>v_actor then raise exception 'Order not found'; end if;
  if not (
    (v_order.status='pending' and p_new_status='accepted') or
    (v_order.status='accepted' and p_new_status='preparing') or
    (v_order.status='preparing' and p_new_status='shipped')
  ) then raise exception 'Invalid seller status transition'; end if;
  update public.orders set status=p_new_status where id=p_order_id;
  insert into public.order_events(order_id,actor_id,event_type) values(p_order_id,v_actor,'status_'||p_new_status::text);
end;
$$;
revoke all on function public.seller_update_order_status(uuid,public.order_status) from public;
grant execute on function public.seller_update_order_status(uuid,public.order_status) to authenticated;


-- Security hardening and catalogue administration.
revoke update on public.profiles from authenticated;
grant update(display_name,phone,governorate) on public.profiles to authenticated;

drop policy if exists "seller update own draft listings" on public.seller_listings;
create policy "seller update own nonpublished listings" on public.seller_listings for update
using (seller_id=(select auth.uid()) and status in ('draft','pending_review','paused'))
with check (seller_id=(select auth.uid()) and status in ('draft','pending_review','paused'));
create policy "catalog admins manage listings" on public.seller_listings for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));

create policy "catalog admins manage makes" on public.vehicle_makes for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "catalog admins manage models" on public.vehicle_models for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "catalog admins manage generations" on public.vehicle_generations for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "catalog admins manage engines" on public.vehicle_engines for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "catalog admins manage categories" on public.part_categories for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "catalog admins manage parts" on public.parts for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));
create policy "catalog admins manage part fitments" on public.part_fitments for all
using (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]))
with check (public.has_role(array['owner','super_admin','catalog_admin']::public.app_role[]));

-- Public listing images; uploads are restricted to a seller's own folder.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('listing-images','listing-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy "public read listing images" on storage.objects for select
using (bucket_id='listing-images');
create policy "seller upload own listing images" on storage.objects for insert to authenticated
with check (bucket_id='listing-images' and (storage.foldername(name))[1]=(select auth.uid())::text and public.has_role(array['seller']::public.app_role[]));
create policy "seller delete own listing images" on storage.objects for delete to authenticated
using (bucket_id='listing-images' and (storage.foldername(name))[1]=(select auth.uid())::text and public.has_role(array['seller']::public.app_role[]));


-- Explicit Data API privileges for this project. RLS remains the row-level boundary.
grant usage on schema public to anon, authenticated;
grant select on public.vehicle_makes, public.vehicle_models, public.vehicle_generations,
  public.vehicle_engines, public.part_categories, public.parts, public.part_fitments,
  public.seller_listings, public.listing_fitments, public.listing_media
to anon, authenticated;
grant select, update(display_name, phone, governorate) on public.profiles to authenticated;
grant select, insert, update, delete on public.seller_listings, public.listing_fitments,
  public.listing_media, public.seller_applications to authenticated;
grant select on public.orders, public.order_items, public.order_events to authenticated;
grant insert on public.order_events to authenticated;
revoke insert, update, delete on public.orders from anon, authenticated;
revoke insert, update, delete on public.order_items from anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.has_role(public.app_role[]) from public;
grant execute on function public.has_role(public.app_role[]) to anon, authenticated;
revoke execute on function public.place_order(uuid,integer,uuid,text,text,text,text,numeric) from anon, public;
grant execute on function public.place_order(uuid,integer,uuid,text,text,text,text,numeric) to authenticated;
revoke execute on function public.seller_update_order_status(uuid,public.order_status) from anon, public;
grant execute on function public.seller_update_order_status(uuid,public.order_status) to authenticated;
drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self" on public.profiles for update
to authenticated
using (id = (select auth.uid()) and not is_suspended)
with check (id = (select auth.uid()) and not is_suspended);
