-- TUNCAR.TN marketplace foundation
-- Apply through Supabase migrations after reviewing environment-specific policies.
create extension if not exists pgcrypto;

create type public.app_role as enum ('customer','seller','admin','owner');
create type public.listing_condition as enum ('new','used','refurbished');
create type public.price_signal as enum ('best_deal','low','normal','high','insufficient_data');
create type public.order_status as enum ('placed','availability_confirmed','processing','packed','shipped','delivered','receipt_confirmed','completed','cancelled','disputed','refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  preferred_language text not null default 'fr' check (preferred_language in ('fr','en','ar')),
  preferred_currency text not null default 'TND' check (preferred_currency in ('TND','EUR','USD')),
  status text not null default 'active' check (status in ('active','suspended','banned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'customer',
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  primary key(user_id, role)
);

create table public.vehicle_makes (id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique);
create table public.vehicle_models (id uuid primary key default gen_random_uuid(), make_id uuid not null references public.vehicle_makes(id), name text not null, unique(make_id,name));
create table public.vehicle_generations (id uuid primary key default gen_random_uuid(), model_id uuid not null references public.vehicle_models(id), name text not null, year_from int, year_to int, unique(model_id,name));
create table public.engine_variants (id uuid primary key default gen_random_uuid(), generation_id uuid not null references public.vehicle_generations(id), engine_code text, fuel text, displacement_cc int, power_kw int);
create table public.vehicle_configurations (id uuid primary key default gen_random_uuid(), generation_id uuid not null references public.vehicle_generations(id), engine_variant_id uuid references public.engine_variants(id), transmission text, trim text, market_code text not null default 'TN', year_from int, year_to int);

create table public.systems (id uuid primary key default gen_random_uuid(), parent_id uuid references public.systems(id), name text not null, slug text not null unique);
create table public.components (id uuid primary key default gen_random_uuid(), system_id uuid references public.systems(id), name text not null, description text, image_path text, created_at timestamptz not null default now());
create table public.component_translations (component_id uuid not null references public.components(id) on delete cascade, language_code text not null check(language_code in ('fr','en','ar')), name text not null, synonyms text[] not null default '{}', description text, primary key(component_id,language_code));
create table public.part_references (id uuid primary key default gen_random_uuid(), manufacturer text not null, part_number text not null, normalized_number text not null, unique(manufacturer,normalized_number));
create table public.component_references (component_id uuid not null references public.components(id) on delete cascade, reference_id uuid not null references public.part_references(id) on delete cascade, reference_type text not null check(reference_type in ('oem','aftermarket','superseded')), primary key(component_id,reference_id));
create table public.component_fitments (id uuid primary key default gen_random_uuid(), component_id uuid not null references public.components(id), vehicle_configuration_id uuid not null references public.vehicle_configurations(id), verification_status text not null default 'unverified' check(verification_status in ('verified','conditional','unverified')), notes text, verified_by uuid references auth.users(id), unique(component_id,vehicle_configuration_id));

create table public.diagrams (id uuid primary key default gen_random_uuid(), generation_id uuid not null references public.vehicle_generations(id), system_id uuid references public.systems(id), view_type text not null check(view_type in ('2d','3d')), asset_path text not null, title text not null, is_published boolean not null default false);
create table public.diagram_items (id uuid primary key default gen_random_uuid(), diagram_id uuid not null references public.diagrams(id) on delete cascade, component_id uuid not null references public.components(id), item_key text not null, label_number text, mesh_name text, hotspot jsonb, unique(diagram_id,item_key));

create table public.garage_vehicles (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, vehicle_configuration_id uuid not null references public.vehicle_configurations(id), nickname text, vin_encrypted text, created_at timestamptz not null default now());
create table public.vin_decode_cache (vin_hash text primary key, decoded_data jsonb not null, source text, confidence text, decoded_at timestamptz not null default now());

create table public.seller_profiles (id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id), business_name text not null, governorate text, address_public text, verified boolean not null default false, created_at timestamptz not null default now());
create table public.subscription_plans (id uuid primary key default gen_random_uuid(), code text not null unique, name text not null, monthly_price numeric(12,3) not null check(monthly_price>=0), annual_price numeric(12,3), commission_rate numeric(5,4) not null check(commission_rate between 0 and 0.30), listing_limit int not null, active boolean not null default true);
insert into public.subscription_plans(code,name,monthly_price,commission_rate,listing_limit) values ('starter','Starter',0,0.08,20),('professional','Professional',39,0.06,300),('business','Business',99,0.04,2000) on conflict(code) do nothing;
create table public.seller_subscriptions (id uuid primary key default gen_random_uuid(), seller_id uuid not null references public.seller_profiles(id), plan_id uuid not null references public.subscription_plans(id), status text not null default 'active' check(status in ('trialing','active','past_due','cancelled','expired')), billing_period text not null default 'monthly' check(billing_period in ('monthly','annual')), started_at timestamptz not null default now(), current_period_end timestamptz, provider_subscription_id text);
create table public.listings (id uuid primary key default gen_random_uuid(), seller_id uuid not null references public.seller_profiles(id), component_id uuid references public.components(id), title text not null, description text, condition public.listing_condition not null, price numeric(12,3) not null check(price>=0), currency text not null default 'TND' check(currency in ('TND','EUR','USD')), quantity int not null default 1 check(quantity>=0), status text not null default 'draft' check(status in ('draft','active','paused','sold','removed')), created_at timestamptz not null default now());
create table public.listing_references (listing_id uuid not null references public.listings(id) on delete cascade, reference_id uuid not null references public.part_references(id), primary key(listing_id,reference_id));
create table public.price_comparisons (listing_id uuid primary key references public.listings(id) on delete cascade, comparable_count int not null default 0, median_price numeric(12,3), signal public.price_signal not null default 'insufficient_data', calculated_at timestamptz not null default now(), methodology_version text not null default 'v1');

create table public.orders (id uuid primary key default gen_random_uuid(), order_number text not null unique, buyer_id uuid not null references auth.users(id), seller_id uuid not null references public.seller_profiles(id), currency text not null default 'TND' check(currency in ('TND','EUR','USD')), subtotal numeric(12,3) not null, shipping_amount numeric(12,3) not null default 0, total numeric(12,3) not null, status public.order_status not null default 'placed', commission_rate_snapshot numeric(5,4) not null, commission_amount numeric(12,3) not null, payment_status text not null default 'pending', carrier text, tracking_number text, placed_at timestamptz not null default now(), delivered_at timestamptz, receipt_confirmed_at timestamptz);
create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id), listing_id uuid references public.listings(id), title_snapshot text not null, reference_snapshot text, condition_snapshot public.listing_condition not null, quantity int not null check(quantity>0), unit_price numeric(12,3) not null);
create table public.order_events (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, actor_id uuid references auth.users(id), status public.order_status not null, note text, evidence_path text, source text not null default 'platform', created_at timestamptz not null default now());
create table public.order_evidence (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, uploaded_by uuid not null references auth.users(id), evidence_type text not null check(evidence_type in ('packing_photo','shipping_photo','delivery_photo','unboxing_photo','unboxing_video','other')), storage_path text not null, created_at timestamptz not null default now());
create table public.disputes (id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders(id), opened_by uuid not null references auth.users(id), reason text not null, description text, status text not null default 'open' check(status in ('open','under_review','resolved_buyer','resolved_seller','refunded','closed')), resolution text, created_at timestamptz not null default now(), resolved_at timestamptz);
create table public.warranty_claims (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id), buyer_id uuid not null references auth.users(id), claim_type text not null, description text not null, status text not null default 'submitted', created_at timestamptz not null default now());

create table public.transactions (id uuid primary key default gen_random_uuid(), order_id uuid references public.orders(id), payer_id uuid references auth.users(id), seller_id uuid references public.seller_profiles(id), provider text, provider_reference text unique, amount numeric(12,3) not null, currency text not null check(currency in ('TND','EUR','USD')), transaction_type text not null check(transaction_type in ('charge','refund','payout','subscription','commission')), status text not null, created_at timestamptz not null default now());
create table public.order_commissions (id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders(id), seller_id uuid not null references public.seller_profiles(id), rate_snapshot numeric(5,4) not null, gross_amount numeric(12,3) not null, commission_amount numeric(12,3) not null, reversed_amount numeric(12,3) not null default 0, created_at timestamptz not null default now());
create table public.seller_payouts (id uuid primary key default gen_random_uuid(), seller_id uuid not null references public.seller_profiles(id), amount numeric(12,3) not null, currency text not null default 'TND', status text not null default 'pending', provider_reference text, created_at timestamptz not null default now());
create table public.invoices (id uuid primary key default gen_random_uuid(), invoice_number text not null unique, issuer_id uuid references auth.users(id), recipient_id uuid references auth.users(id), order_id uuid references public.orders(id), currency text not null check(currency in ('TND','EUR','USD')), subtotal numeric(12,3) not null, tax_amount numeric(12,3) not null default 0, total numeric(12,3) not null, status text not null default 'issued', storage_path text, issued_at timestamptz not null default now());
create table public.invoice_items (id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.invoices(id) on delete restrict, description text not null, quantity numeric(12,3) not null, unit_price numeric(12,3) not null, line_total numeric(12,3) not null);
create table public.refunds (id uuid primary key default gen_random_uuid(), transaction_id uuid not null references public.transactions(id), amount numeric(12,3) not null, reason text, status text not null default 'requested', created_at timestamptz not null default now());
create table public.exchange_rates (base_currency text not null, quote_currency text not null, rate numeric(18,8) not null check(rate>0), source text not null, observed_at timestamptz not null, primary key(base_currency,quote_currency,observed_at));

create table public.user_bans (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), action text not null check(action in ('suspend','ban','restore')), reason text not null, expires_at timestamptz, actor_id uuid not null references auth.users(id), created_at timestamptz not null default now());
create table public.audit_logs (id bigint generated always as identity primary key, actor_id uuid references auth.users(id), action text not null, target_type text, target_id text, metadata jsonb not null default '{}', created_at timestamptz not null default now());
create table public.api_request_logs (id bigint generated always as identity primary key, request_id text not null, route text not null, method text not null, status_code int not null, duration_ms int not null check(duration_ms>=0), created_at timestamptz not null default now());
create table public.system_health_checks (id bigint generated always as identity primary key, service text not null, status text not null, latency_ms int, checked_at timestamptz not null default now());
create table public.search_events (id bigint generated always as identity primary key, query_hash text not null, search_kind text not null, result_count int not null default 0, governorate text, created_at timestamptz not null default now());
create table public.regional_sales_daily (sale_date date not null, governorate text not null, order_count int not null default 0, gmv numeric(14,3) not null default 0, platform_revenue numeric(14,3) not null default 0, primary key(sale_date,governorate));

create index listings_component_idx on public.listings(component_id);
create index listings_status_price_idx on public.listings(status,price);
create index orders_buyer_date_idx on public.orders(buyer_id,placed_at desc);
create index orders_seller_date_idx on public.orders(seller_id,placed_at desc);
create index order_events_order_date_idx on public.order_events(order_id,created_at);
create index api_request_logs_date_route_idx on public.api_request_logs(created_at desc,route);
create index search_events_date_region_idx on public.search_events(created_at desc,governorate);
create index fitments_vehicle_idx on public.component_fitments(vehicle_configuration_id,verification_status);
create index references_normalized_idx on public.part_references(normalized_number);

-- Security baseline: enable RLS everywhere. Add narrowly scoped policies before exposing tables to clients.
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;

create or replace function public.has_role(required_role public.app_role)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.user_roles ur where ur.user_id=auth.uid() and ur.role=required_role) $$;
revoke all on function public.has_role(public.app_role) from public;
grant execute on function public.has_role(public.app_role) to authenticated;

-- Only owners may read/write the global control-plane and financial/monitoring records.
create policy owner_all_user_roles on public.user_roles for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_audit_logs on public.audit_logs for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_api_logs on public.api_request_logs for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_health on public.system_health_checks for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_transactions on public.transactions for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_commissions on public.order_commissions for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_payouts on public.seller_payouts for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_refunds on public.refunds for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_invoices on public.invoices for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_invoice_items on public.invoice_items for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_bans on public.user_bans for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_rates on public.exchange_rates for all to authenticated using (public.has_role('owner')) with check (public.has_role('owner'));
create policy owner_all_regional_sales on public.regional_sales_daily for select to authenticated using (public.has_role('owner'));
create policy owner_all_request_logs on public.search_events for select to authenticated using (public.has_role('owner'));

-- Public catalog reads are limited to published/active records. Administrative writes are owner/admin only.
create policy catalog_read_makes on public.vehicle_makes for select to anon,authenticated using (true);
create policy catalog_read_models on public.vehicle_models for select to anon,authenticated using (true);
create policy catalog_read_generations on public.vehicle_generations for select to anon,authenticated using (true);
create policy catalog_read_engines on public.engine_variants for select to anon,authenticated using (true);
create policy catalog_read_configs on public.vehicle_configurations for select to anon,authenticated using (true);
create policy catalog_read_systems on public.systems for select to anon,authenticated using (true);
create policy catalog_read_components on public.components for select to anon,authenticated using (true);
create policy catalog_read_translations on public.component_translations for select to anon,authenticated using (true);
create policy catalog_read_refs on public.part_references for select to anon,authenticated using (true);
create policy catalog_read_component_refs on public.component_references for select to anon,authenticated using (true);
create policy catalog_read_fitments on public.component_fitments for select to anon,authenticated using (verification_status='verified' or auth.role()='authenticated');
create policy catalog_read_diagrams on public.diagrams for select to anon,authenticated using (is_published or public.has_role('admin') or public.has_role('owner'));
create policy catalog_read_diagram_items on public.diagram_items for select to anon,authenticated using (exists(select 1 from public.diagrams d where d.id=diagram_id and (d.is_published or public.has_role('admin') or public.has_role('owner'))));
create policy owner_write_catalog_makes on public.vehicle_makes for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_models on public.vehicle_models for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_generations on public.vehicle_generations for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_engines on public.engine_variants for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_configs on public.vehicle_configurations for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_systems on public.systems for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_components on public.components for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_translations on public.component_translations for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_refs on public.part_references for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_component_refs on public.component_references for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));
create policy owner_write_catalog_fitments on public.component_fitments for all to authenticated using (public.has_role('admin') or public.has_role('owner')) with check (public.has_role('admin') or public.has_role('owner'));

-- Private profile and garage access.
create policy profile_read_self on public.profiles for select to authenticated using (id=auth.uid() or public.has_role('owner') or public.has_role('admin'));
create policy profile_update_self on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy profile_insert_self on public.profiles for insert to authenticated with check (id=auth.uid());
create policy garage_owner_all on public.garage_vehicles for all to authenticated using (user_id=auth.uid() or public.has_role('owner')) with check (user_id=auth.uid() or public.has_role('owner'));

-- Listings are public when active; sellers control only their own listings.
create policy active_listings_read on public.listings for select to anon,authenticated using (status='active' or exists(select 1 from public.seller_profiles sp where sp.id=seller_id and sp.user_id=auth.uid()) or public.has_role('owner'));
create policy seller_manage_listings on public.listings for all to authenticated using (exists(select 1 from public.seller_profiles sp where sp.id=seller_id and sp.user_id=auth.uid()) or public.has_role('owner')) with check (exists(select 1 from public.seller_profiles sp where sp.id=seller_id and sp.user_id=auth.uid()) or public.has_role('owner'));
create policy seller_profile_read on public.seller_profiles for select to authenticated using (user_id=auth.uid() or public.has_role('owner') or public.has_role('admin'));
create policy seller_profile_manage on public.seller_profiles for update to authenticated using (user_id=auth.uid() or public.has_role('owner')) with check (user_id=auth.uid() or public.has_role('owner'));
create policy plans_read on public.subscription_plans for select to anon,authenticated using (active or public.has_role('owner'));
create policy subscriptions_self_read on public.seller_subscriptions for select to authenticated using (exists(select 1 from public.seller_profiles sp where sp.id=seller_id and sp.user_id=auth.uid()) or public.has_role('owner'));
create policy price_comparison_read on public.price_comparisons for select to anon,authenticated using (true);

-- Orders visible only to buyer, seller, and owner. Sensitive writes should be routed through trusted server functions.
create policy order_parties_read on public.orders for select to authenticated using (buyer_id=auth.uid() or exists(select 1 from public.seller_profiles sp where sp.id=seller_id and sp.user_id=auth.uid()) or public.has_role('owner'));
create policy order_items_parties_read on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.seller_profiles sp where sp.id=o.seller_id and sp.user_id=auth.uid()) or public.has_role('owner'))));
create policy order_events_parties_read on public.order_events for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.seller_profiles sp where sp.id=o.seller_id and sp.user_id=auth.uid()) or public.has_role('owner'))));
create policy evidence_parties_read on public.order_evidence for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.seller_profiles sp where sp.id=o.seller_id and sp.user_id=auth.uid()) or public.has_role('owner'))));
create policy evidence_party_upload on public.order_evidence for insert to authenticated with check (uploaded_by=auth.uid() and exists(select 1 from public.orders o where o.id=order_id and (o.buyer_id=auth.uid() or exists(select 1 from public.seller_profiles sp where sp.id=o.seller_id and sp.user_id=auth.uid()))));
create policy disputes_parties_read on public.disputes for select to authenticated using (opened_by=auth.uid() or public.has_role('owner') or exists(select 1 from public.orders o join public.seller_profiles sp on sp.id=o.seller_id where o.id=order_id and sp.user_id=auth.uid()));
create policy disputes_buyer_insert on public.disputes for insert to authenticated with check (opened_by=auth.uid() and exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid()));

-- Default-deny RLS for finance, monitoring and support tables without explicit client policies.
