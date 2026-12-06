-- TUNCAR Automotive Knowledge Library
-- Private per-user source registry and document storage. Import is allowed only
-- after the user records a redistribution permission basis for that source.
create extension if not exists pgcrypto;

create table if not exists public.automotive_library_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(name) between 2 and 120),
  base_url text not null,
  allowed_domains text[] not null default '{}',
  rights_status text not null default 'pending' check (rights_status in ('pending','approved','catalog_only')),
  rights_evidence text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint automotive_library_source_domains check (cardinality(allowed_domains) between 1 and 20)
);
create index if not exists automotive_library_sources_user_idx on public.automotive_library_sources(user_id);

create table if not exists public.automotive_library_documents (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.automotive_library_sources(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  source_url text not null,
  storage_path text not null unique,
  content_type text not null,
  file_size_bytes bigint not null check (file_size_bytes between 1 and 15728640),
  sha256 text not null,
  make text,
  model text,
  generation text,
  year_from integer,
  year_to integer,
  engine text,
  subsystem text,
  language text,
  created_at timestamptz not null default now(),
  constraint automotive_library_document_years check (
    (year_from is null or year_from between 1900 and 2200) and
    (year_to is null or year_to between 1900 and 2200) and
    (year_from is null or year_to is null or year_to >= year_from)
  )
);
create index if not exists automotive_library_documents_vehicle_idx
  on public.automotive_library_documents(make, model, year_from, year_to, engine, subsystem);
create index if not exists automotive_library_documents_user_idx
  on public.automotive_library_documents(user_id, created_at desc);

alter table public.automotive_library_sources enable row level security;
alter table public.automotive_library_documents enable row level security;
revoke all on public.automotive_library_sources, public.automotive_library_documents from anon, authenticated;
grant select, insert, update, delete on public.automotive_library_sources to authenticated;
grant select, insert, delete on public.automotive_library_documents to authenticated;

drop policy if exists "Users manage own library sources" on public.automotive_library_sources;
create policy "Users manage own library sources" on public.automotive_library_sources
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users read own library documents" on public.automotive_library_documents;
create policy "Users read own library documents" on public.automotive_library_documents
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users add own library documents" on public.automotive_library_documents;
create policy "Users add own library documents" on public.automotive_library_documents
  for insert to authenticated with check (
    (select auth.uid()) = user_id and
    exists (select 1 from public.automotive_library_sources s
      where s.id = source_id and s.user_id = (select auth.uid()) and s.rights_status = 'approved')
  );
drop policy if exists "Users delete own library documents" on public.automotive_library_documents;
create policy "Users delete own library documents" on public.automotive_library_documents
  for delete to authenticated using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('automotive-library', 'automotive-library', false, 15728640,
  array['application/pdf','text/html','text/plain','application/xhtml+xml'])
on conflict (id) do update set public = false, file_size_limit = 15728640,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users read own automotive library files" on storage.objects;
create policy "Users read own automotive library files" on storage.objects
  for select to authenticated using (bucket_id = 'automotive-library' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users upload own automotive library files" on storage.objects;
create policy "Users upload own automotive library files" on storage.objects
  for insert to authenticated with check (bucket_id = 'automotive-library' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own automotive library files" on storage.objects;
create policy "Users delete own automotive library files" on storage.objects
  for delete to authenticated using (bucket_id = 'automotive-library' and (storage.foldername(name))[1] = (select auth.uid())::text);
