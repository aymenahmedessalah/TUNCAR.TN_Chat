-- TUNCAR database hardening and FK index coverage.
-- The transactional order RPCs intentionally remain SECURITY DEFINER because
-- they atomically reserve stock and enforce the seller order state machine.
-- Their ACLs exclude PUBLIC and anon; only authenticated and service_role may execute.

REVOKE EXECUTE ON FUNCTION public.place_order(uuid, integer, uuid, text, text, text, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(uuid, integer, uuid, text, text, text, text, numeric) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.seller_update_order_status(uuid, public.order_status) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seller_update_order_status(uuid, public.order_status) TO authenticated, service_role;

COMMENT ON FUNCTION public.place_order(uuid, integer, uuid, text, text, text, text, numeric)
IS 'Intentional SECURITY DEFINER RPC. Requires auth.uid(), validates listing ownership, stock, fitment and shipping fields, and atomically creates the order and reserves stock. EXECUTE is restricted to authenticated and service_role.';
COMMENT ON FUNCTION public.seller_update_order_status(uuid, public.order_status)
IS 'Intentional SECURITY DEFINER RPC. Requires auth.uid(), verifies the caller owns the order and enforces allowed seller status transitions. EXECUTE is restricted to authenticated and service_role.';

-- Cache the privileged-user MFA check once per statement rather than once per row.
DO $migration$
DECLARE
  p record;
  v_using text;
  v_check text;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        coalesce(qual, '') LIKE '%private.is_privileged_user()%'
        OR coalesce(with_check, '') LIKE '%private.is_privileged_user()%'
      )
  LOOP
    v_using := CASE WHEN p.qual IS NULL THEN NULL
      ELSE replace(p.qual, 'private.is_privileged_user()', '(SELECT private.is_privileged_user())') END;
    v_check := CASE WHEN p.with_check IS NULL THEN NULL
      ELSE replace(p.with_check, 'private.is_privileged_user()', '(SELECT private.is_privileged_user())') END;

    IF v_using IS NOT NULL AND v_check IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I USING (%s) WITH CHECK (%s)',
        p.policyname, p.schemaname, p.tablename, v_using, v_check);
    ELSIF v_using IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I USING (%s)',
        p.policyname, p.schemaname, p.tablename, v_using);
    ELSIF v_check IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON %I.%I WITH CHECK (%s)',
        p.policyname, p.schemaname, p.tablename, v_check);
    END IF;
  END LOOP;
END
$migration$;

-- Add a leading-column index for every public foreign-key column missing one.
DO $migration$
DECLARE
  fk record;
  index_name text;
BEGIN
  FOR fk IN
    SELECT n.nspname AS schema_name, c.relname AS table_name, a.attname AS column_name
    FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN unnest(con.conkey) AS key_col(attnum) ON true
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = key_col.attnum
    WHERE con.contype = 'f'
      AND n.nspname = 'public'
      AND NOT EXISTS (
        SELECT 1
        FROM pg_index i
        WHERE i.indrelid = c.oid
          AND i.indisvalid
          AND i.indkey[0] = a.attnum
      )
    ORDER BY c.relname, a.attname
  LOOP
    index_name := left('idx_' || fk.table_name || '_' || fk.column_name || '_fk', 63);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I.%I (%I)',
      index_name, fk.schema_name, fk.table_name, fk.column_name);
  END LOOP;
END
$migration$;
