-- Keep the owner-role lookup outside the exposed public Data API schema.
do $$
declare target_table record;
begin
  for target_table in
    select tablename from pg_tables
    where schemaname = 'public' and rowsecurity = true
  loop
    execute format('drop policy if exists owner_mfa_required on public.%I', target_table.tablename);
  end loop;
end;
$$;

drop function if exists public.is_privileged_user();
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_privileged_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('owner'::public.app_role, 'super_admin'::public.app_role)
      and not p.is_suspended
  );
$$;
revoke all on function private.is_privileged_user() from public, anon;
grant execute on function private.is_privileged_user() to authenticated;

do $$
declare target_table record;
begin
  for target_table in
    select tablename from pg_tables
    where schemaname = 'public' and rowsecurity = true
  loop
    execute format(
      'create policy owner_mfa_required on public.%I as restrictive for all to authenticated using ((not private.is_privileged_user()) or ((select auth.jwt()->>''aal'') = ''aal2'')) with check ((not private.is_privileged_user()) or ((select auth.jwt()->>''aal'') = ''aal2''))',
      target_table.tablename
    );
  end loop;
end;
$$;
