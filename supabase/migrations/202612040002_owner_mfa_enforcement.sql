-- Require a verified TOTP second factor for all owner and super-admin database access.
-- The helper takes no user-supplied ID and checks only the current auth.uid().
create or replace function public.is_privileged_user()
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

revoke all on function public.is_privileged_user() from public, anon;
grant execute on function public.is_privileged_user() to authenticated;

do $$
declare
  target_table record;
begin
  for target_table in
    select tablename
    from pg_tables
    where schemaname = 'public'
      and rowsecurity = true
  loop
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated using ((not public.is_privileged_user()) or ((select auth.jwt()->>''aal'') = ''aal2'')) with check ((not public.is_privileged_user()) or ((select auth.jwt()->>''aal'') = ''aal2''))',
      'owner_mfa_required',
      target_table.tablename
    );
  end loop;
end;
$$;
