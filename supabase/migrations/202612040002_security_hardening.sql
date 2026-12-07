-- Follow-up security hardening applied to the live TUNCAR-TN project.
-- Keep authorization helpers outside exposed Data API schemas.
create schema if not exists private;
alter function public.has_role(public.app_role[]) set schema private;
grant usage on schema private to anon, authenticated;
revoke all on function private.has_role(public.app_role[]) from public;
grant execute on function private.has_role(public.app_role[]) to anon, authenticated;

-- Only authenticated users may call these order RPCs; each function validates auth.uid().
revoke execute on function public.place_order(uuid,integer,uuid,text,text,text,text,numeric) from anon, public;
grant execute on function public.place_order(uuid,integer,uuid,text,text,text,text,numeric) to authenticated;
revoke execute on function public.seller_update_order_status(uuid,public.order_status) from anon, public;
grant execute on function public.seller_update_order_status(uuid,public.order_status) to authenticated;

alter function public.set_updated_at() set search_path = '';
