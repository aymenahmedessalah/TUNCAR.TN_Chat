-- Require a verified TOTP second factor for all owner and super-admin database access.
-- Other authenticated roles keep their existing policies unchanged.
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
      'create policy %I on public.%I as restrictive for all to authenticated using ((not public.has_role(array[''owner'',''super_admin'']::public.app_role[])) or ((select auth.jwt()->>''aal'') = ''aal2'')) with check ((not public.has_role(array[''owner'',''super_admin'']::public.app_role[])) or ((select auth.jwt()->>''aal'') = ''aal2''))',
      'owner_mfa_required',
      target_table.tablename
    );
  end loop;
end;
$$;
