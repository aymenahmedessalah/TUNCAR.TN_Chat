-- Order tracking, seller warranty snapshots and private invoice storage.
alter table public.seller_listings
  add column if not exists warranty_months smallint,
  add column if not exists warranty_terms text;
alter table public.seller_listings drop constraint if exists seller_listings_warranty_months_check;
alter table public.seller_listings add constraint seller_listings_warranty_months_check
  check (warranty_months is null or warranty_months between 1 and 120);

alter table public.order_items
  add column if not exists warranty_months smallint,
  add column if not exists warranty_terms_snapshot text;

create or replace function public.snapshot_listing_warranty()
returns trigger language plpgsql set search_path = '' as $$
begin
  select l.warranty_months, l.warranty_terms
    into new.warranty_months, new.warranty_terms_snapshot
  from public.seller_listings l where l.id = new.listing_id;
  return new;
end;
$$;
drop trigger if exists order_items_snapshot_warranty on public.order_items;
create trigger order_items_snapshot_warranty before insert on public.order_items
for each row execute function public.snapshot_listing_warranty();

alter table public.orders add column if not exists delivered_at timestamptz;
create or replace function public.set_order_delivered_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'delivered' and old.status is distinct from new.status then
    new.delivered_at = coalesce(new.delivered_at, now());
  end if;
  return new;
end;
$$;
drop trigger if exists orders_set_delivered_at on public.orders;
create trigger orders_set_delivered_at before update on public.orders
for each row execute function public.set_order_delivered_at();

create table if not exists public.order_invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  seller_id uuid not null references public.profiles(id),
  buyer_id uuid not null references public.profiles(id),
  invoice_number text not null,
  storage_path text not null,
  issued_at timestamptz not null default now(),
  total_tnd numeric(12,3) not null check (total_tnd >= 0),
  created_at timestamptz not null default now(),
  unique(order_id, invoice_number),
  unique(storage_path)
);
alter table public.order_invoices enable row level security;
drop policy if exists "order participants read invoices" on public.order_invoices;
create policy "order participants read invoices" on public.order_invoices
for select to authenticated using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()));
drop policy if exists "seller issues invoice for own order" on public.order_invoices;
create policy "seller issues invoice for own order" on public.order_invoices
for insert to authenticated with check (
  seller_id = (select auth.uid()) and exists (
    select 1 from public.orders o where o.id = order_id
      and o.seller_id = (select auth.uid()) and o.buyer_id = buyer_id
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-invoices', 'order-invoices', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];

drop policy if exists "order participants read invoice files" on storage.objects;
create policy "order participants read invoice files" on storage.objects for select to authenticated
using (bucket_id = 'order-invoices' and exists (
  select 1 from public.orders o where o.id::text = (storage.foldername(name))[1]
    and (o.buyer_id = (select auth.uid()) or o.seller_id = (select auth.uid()))
));
drop policy if exists "seller uploads own order invoice files" on storage.objects;
create policy "seller uploads own order invoice files" on storage.objects for insert to authenticated
with check (bucket_id = 'order-invoices' and exists (
  select 1 from public.orders o where o.id::text = (storage.foldername(name))[1]
    and o.seller_id = (select auth.uid())
));
