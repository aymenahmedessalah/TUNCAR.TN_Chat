-- TUNCAR My Garage + AI Mechanic
-- Apply once to the linked Supabase project after reviewing the migration.
create extension if not exists pgcrypto;

create table if not exists public.user_vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  make text not null,
  model text not null,
  generation text,
  year integer check (year is null or year between 1900 and 2200),
  engine text,
  engine_code text,
  fuel text,
  transmission text,
  vin text,
  nickname text,
  mileage_km integer not null default 0 check (mileage_km >= 0),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_vehicles_vin_length check (vin is null or length(vin) = 17)
);

create index if not exists user_vehicles_user_id_idx on public.user_vehicles(user_id);
create unique index if not exists user_vehicles_one_default_idx on public.user_vehicles(user_id) where is_default;

create or replace function public.enforce_user_vehicle_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  vehicle_count integer;
begin
  if auth.uid() is null or new.user_id <> auth.uid() then
    raise exception 'Vehicle ownership must match the signed-in user';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  select count(*) into vehicle_count from public.user_vehicles where user_id = new.user_id;
  if vehicle_count >= 5 then
    raise exception 'A maximum of five vehicles is allowed per user';
  end if;
  return new;
end;
$$;

drop trigger if exists user_vehicles_limit_before_insert on public.user_vehicles;
create trigger user_vehicles_limit_before_insert
before insert on public.user_vehicles
for each row execute function public.enforce_user_vehicle_limit();

create table if not exists public.mechanic_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vehicle_id uuid references public.user_vehicles(id) on delete set null,
  title text not null default 'New diagnosis',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mechanic_conversations_user_updated_idx on public.mechanic_conversations(user_id, updated_at desc);

create table if not exists public.mechanic_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.mechanic_conversations(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);
create index if not exists mechanic_messages_conversation_created_idx on public.mechanic_messages(conversation_id, created_at);

alter table public.user_vehicles enable row level security;
alter table public.mechanic_conversations enable row level security;
alter table public.mechanic_messages enable row level security;

revoke all on public.user_vehicles, public.mechanic_conversations, public.mechanic_messages from anon, authenticated;
grant select, insert, update, delete on public.user_vehicles to authenticated;
grant select, insert, update, delete on public.mechanic_conversations to authenticated;
grant select, insert, delete on public.mechanic_messages to authenticated;

drop policy if exists "Users read own vehicles" on public.user_vehicles;
create policy "Users read own vehicles" on public.user_vehicles for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own vehicles" on public.user_vehicles;
create policy "Users insert own vehicles" on public.user_vehicles for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own vehicles" on public.user_vehicles;
create policy "Users update own vehicles" on public.user_vehicles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own vehicles" on public.user_vehicles;
create policy "Users delete own vehicles" on public.user_vehicles for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users read own mechanic conversations" on public.mechanic_conversations;
create policy "Users read own mechanic conversations" on public.mechanic_conversations for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users create own mechanic conversations" on public.mechanic_conversations;
create policy "Users create own mechanic conversations" on public.mechanic_conversations for insert to authenticated with check ((select auth.uid()) = user_id and (vehicle_id is null or exists (select 1 from public.user_vehicles v where v.id = vehicle_id and v.user_id = (select auth.uid()))));
drop policy if exists "Users update own mechanic conversations" on public.mechanic_conversations;
create policy "Users update own mechanic conversations" on public.mechanic_conversations for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own mechanic conversations" on public.mechanic_conversations;
create policy "Users delete own mechanic conversations" on public.mechanic_conversations for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users read own mechanic messages" on public.mechanic_messages;
create policy "Users read own mechanic messages" on public.mechanic_messages for select to authenticated using ((select auth.uid()) = user_id and exists (select 1 from public.mechanic_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));
drop policy if exists "Users add own mechanic messages" on public.mechanic_messages;
create policy "Users add own mechanic messages" on public.mechanic_messages for insert to authenticated with check ((select auth.uid()) = user_id and exists (select 1 from public.mechanic_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));
drop policy if exists "Users delete own mechanic messages" on public.mechanic_messages;
create policy "Users delete own mechanic messages" on public.mechanic_messages for delete to authenticated using ((select auth.uid()) = user_id and exists (select 1 from public.mechanic_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));
