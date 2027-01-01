-- Let an owner read only their own role/profile at AAL1 so the app can
-- identify that MFA enrollment is mandatory; all other profile access stays AAL2-only.
drop policy if exists owner_mfa_required on public.profiles;

create policy owner_mfa_required_select on public.profiles
as restrictive for select to authenticated
using (
  (not private.is_privileged_user())
  or ((select auth.jwt()->>'aal') = 'aal2')
  or id = (select auth.uid())
);

create policy owner_mfa_required_insert on public.profiles
as restrictive for insert to authenticated
with check (
  (not private.is_privileged_user())
  or ((select auth.jwt()->>'aal') = 'aal2')
);

create policy owner_mfa_required_update on public.profiles
as restrictive for update to authenticated
using (
  (not private.is_privileged_user())
  or ((select auth.jwt()->>'aal') = 'aal2')
)
with check (
  (not private.is_privileged_user())
  or ((select auth.jwt()->>'aal') = 'aal2')
);

create policy owner_mfa_required_delete on public.profiles
as restrictive for delete to authenticated
using (
  (not private.is_privileged_user())
  or ((select auth.jwt()->>'aal') = 'aal2')
);
