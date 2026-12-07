-- Security hardening for TUNCAR logistics and business documents.
-- Tighten privileged access and keep document reads in one explicit policy.
drop policy if exists "shipment privileged MFA gate" on public.shipment_records;
create policy "shipment privileged MFA gate" on public.shipment_records
as restrictive for all to authenticated
using ((not private.is_privileged_user()) or ((select auth.jwt() ->> 'aal') = 'aal2'))
with check ((not private.is_privileged_user()) or ((select auth.jwt() ->> 'aal') = 'aal2'));

drop policy if exists "shipment events privileged MFA gate" on public.shipment_events;
create policy "shipment events privileged MFA gate" on public.shipment_events
as restrictive for all to authenticated
using ((not private.is_privileged_user()) or ((select auth.jwt() ->> 'aal') = 'aal2'))
with check ((not private.is_privileged_user()) or ((select auth.jwt() ->> 'aal') = 'aal2'));

drop policy if exists "document administrators manage documents" on public.business_documents;
drop policy if exists "order participants read linked documents" on public.business_documents;
create policy "read documents admin or order participants" on public.business_documents
for select to authenticated
using (
  private.has_role(array['owner'::app_role,'super_admin'::app_role])
  or (order_id is not null and exists (
    select 1 from public.orders o
    where o.id = business_documents.order_id
      and (o.buyer_id = (select auth.uid()) or o.seller_id = (select auth.uid()))
  ))
);
create policy "admins insert business documents" on public.business_documents
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_role(array['owner'::app_role,'super_admin'::app_role])
);
create policy "admins update business documents" on public.business_documents
for update to authenticated
using (private.has_role(array['owner'::app_role,'super_admin'::app_role]))
with check (private.has_role(array['owner'::app_role,'super_admin'::app_role]));

drop policy if exists "documents privileged MFA gate" on public.business_documents;
create policy "documents privileged MFA gate" on public.business_documents
as restrictive for all to authenticated
using ((not private.is_privileged_user()) or ((select auth.jwt() ->> 'aal') = 'aal2'))
with check ((not private.is_privileged_user()) or ((select auth.jwt() ->> 'aal') = 'aal2'));
