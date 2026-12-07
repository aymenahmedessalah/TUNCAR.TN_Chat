-- TUNCAR logistics records, append-only shipment events and multilingual business-document drafts.
/* The live schema migration is applied through Supabase MCP. Keep this file in source control for reproducibility. */
create table if not exists public.shipment_records (
  id uuid primary key default gen_random_uuid(),
  shipment_number text not null unique,
  order_id uuid not null references public.orders(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  carrier_name text not null,
  carrier_tracking_number text,
  status text not null default 'created' check (status in ('created','pickup_scheduled','collected','quality_check','packed','in_transit','out_for_delivery','delivered','delivery_failed','return_requested','return_in_transit','returned','cancelled')),
  pickup_address jsonb not null default '{}'::jsonb,
  delivery_address jsonb not null default '{}'::jsonb,
  label_language text not null default 'fr' check (label_language in ('ar','fr','en')),
  created_by uuid not null references auth.users(id),
  collected_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shipment_records_order_id_idx on public.shipment_records(order_id);
create index if not exists shipment_records_buyer_id_idx on public.shipment_records(buyer_id);
create index if not exists shipment_records_seller_id_idx on public.shipment_records(seller_id);
create index if not exists shipment_records_status_idx on public.shipment_records(status);
create table if not exists public.shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipment_records(id) on delete restrict,
  event_code text not null,
  status text not null,
  description jsonb not null default '{}'::jsonb,
  location_label text,
  event_source text not null default 'tuncar_admin' check (event_source in ('tuncar_admin','carrier_api','driver_app','qr_scan','system')),
  actor_id uuid references auth.users(id),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists shipment_events_shipment_created_idx on public.shipment_events(shipment_id, created_at desc);
create table if not exists public.business_documents (
  id uuid primary key default gen_random_uuid(),
  document_number text not null unique,
  document_type text not null check (document_type in ('invoice','commission_invoice','settlement_statement','payment_receipt','credit_note','tax_summary','shipping_manifest','pickup_receipt','delivery_receipt','contract','other')),
  document_language text not null default 'fr' check (document_language in ('ar','fr','en')),
  status text not null default 'draft' check (status in ('draft','issued','void')),
  legal_status text not null default 'pending_legal_setup' check (legal_status in ('pending_legal_setup','non_fiscal_internal','legally_issued')),
  currency text not null default 'TND' check (currency in ('TND','EUR','USD')),
  subtotal_amount numeric(14,3) not null default 0 check (subtotal_amount >= 0),
  tax_rate numeric(7,4) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
  tax_amount numeric(14,3) not null default 0 check (tax_amount >= 0),
  total_amount numeric(14,3) not null default 0 check (total_amount >= 0),
  issuer_snapshot jsonb not null default '{}'::jsonb,
  recipient_snapshot jsonb not null default '{}'::jsonb,
  line_items jsonb not null default '[]'::jsonb,
  order_id uuid references public.orders(id) on delete restrict,
  shipment_id uuid references public.shipment_records(id) on delete restrict,
  notes text,
  created_by uuid not null references auth.users(id),
  issued_at timestamptz,
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists business_documents_created_idx on public.business_documents(created_at desc);
create index if not exists business_documents_order_idx on public.business_documents(order_id);
create index if not exists business_documents_type_idx on public.business_documents(document_type);
alter table public.shipment_records enable row level security;
alter table public.shipment_events enable row level security;
alter table public.business_documents enable row level security;
drop policy if exists "shipment staff manage records" on public.shipment_records;
create policy "shipment staff manage records" on public.shipment_records for all to authenticated
using (private.has_role(array['owner'::app_role,'super_admin'::app_role,'orders_admin'::app_role]))
with check (private.has_role(array['owner'::app_role,'super_admin'::app_role,'orders_admin'::app_role]));
drop policy if exists "buyers and sellers read own shipments" on public.shipment_records;
create policy "buyers and sellers read own shipments" on public.shipment_records for select to authenticated
using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()));
drop policy if exists "shipment participants read events" on public.shipment_events;
create policy "shipment participants read events" on public.shipment_events for select to authenticated
using (private.has_role(array['owner'::app_role,'super_admin'::app_role,'orders_admin'::app_role]) or exists (
  select 1 from public.shipment_records s where s.id = shipment_events.shipment_id and (s.buyer_id = (select auth.uid()) or s.seller_id = (select auth.uid()))
));
drop policy if exists "shipment staff append events" on public.shipment_events;
create policy "shipment staff append events" on public.shipment_events for insert to authenticated
with check (actor_id = (select auth.uid()) and private.has_role(array['owner'::app_role,'super_admin'::app_role,'orders_admin'::app_role]));
drop policy if exists "document administrators manage documents" on public.business_documents;
create policy "document administrators manage documents" on public.business_documents for all to authenticated
using (private.has_role(array['owner'::app_role,'super_admin'::app_role]))
with check (private.has_role(array['owner'::app_role,'super_admin'::app_role]));
drop policy if exists "order participants read linked documents" on public.business_documents;
create policy "order participants read linked documents" on public.business_documents for select to authenticated
using (order_id is not null and exists (
  select 1 from public.orders o where o.id = business_documents.order_id and (o.buyer_id = (select auth.uid()) or o.seller_id = (select auth.uid()))
));
revoke update, delete on public.shipment_events from anon, authenticated;
grant select, insert on public.shipment_events to authenticated;
grant select, insert, update on public.shipment_records to authenticated;
grant select, insert, update on public.business_documents to authenticated;
