-- Proposed N1 migration. Apply and verify independently before deploying the caller.
BEGIN;

CREATE FUNCTION public.noor_scheduler_personal_day_boundaries_n1(
  p_now text,
  p_after_user_id text
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'user_id', owner.user_id,
    'personal_days', CASE
      WHEN jsonb_typeof(owner.days) IS DISTINCT FROM 'array' THEN NULL
      -- An unusually large overlap goes through the existing authoritative
      -- recheck instead of returning a potentially misleading partial list.
      WHEN active.total >= 8 THEN '[]'::jsonb
      ELSE active.days
    END
  ) ORDER BY owner.user_id), '[]'::jsonb)
  FROM (
    SELECT user_id, state->'personalDays' AS days
    FROM public.noor_personal_foundations
    -- A null instant probes RPC availability without selecting any owner.
    WHERE p_now IS NOT NULL AND (p_after_user_id IS NULL OR user_id > p_after_user_id)
    ORDER BY user_id
    LIMIT 100
  ) AS owner
  CROSS JOIN LATERAL (
    SELECT count(*) AS total, COALESCE(jsonb_agg(jsonb_build_object(
      'boundary', jsonb_build_object(
        'startAt', boundary->'startAt',
        'endAt', boundary->'endAt',
        'localDate', boundary->'localDate',
        'timeZone', boundary->'timeZone'
      )
    )), '[]'::jsonb) AS days
    FROM (
      SELECT day->'boundary' AS boundary
      FROM jsonb_array_elements(CASE
        WHEN jsonb_typeof(owner.days) = 'array' THEN owner.days
        ELSE '[]'::jsonb
      END) AS days(day)
      -- Match the scheduler's original half-open ISO string comparison.
      -- Keep the civil-date comparison in the runtime's Intl implementation.
      WHERE jsonb_typeof(day #> '{boundary,startAt}') = 'string'
        AND jsonb_typeof(day #> '{boundary,endAt}') = 'string'
        AND (day #>> '{boundary,startAt}') COLLATE "C" <= p_now
        AND p_now < (day #>> '{boundary,endAt}') COLLATE "C"
      LIMIT 8
    ) AS matching
  ) AS active;
$function$;

REVOKE ALL ON FUNCTION public.noor_scheduler_personal_day_boundaries_n1(text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.noor_scheduler_personal_day_boundaries_n1(text, text)
  TO service_role;

-- Reject unexpected direct/default grants before exposing the RPC.
DO $acl$
DECLARE
  rpc regprocedure := 'public.noor_scheduler_personal_day_boundaries_n1(text,text)'::regprocedure;
BEGIN
  IF has_function_privilege('anon', rpc, 'EXECUTE')
    OR has_function_privilege('authenticated', rpc, 'EXECUTE')
    OR EXISTS (
    SELECT 1
    FROM pg_proc AS fn
    CROSS JOIN LATERAL aclexplode(fn.proacl) AS acl
    WHERE fn.oid = rpc
      AND acl.privilege_type = 'EXECUTE'
      AND (acl.grantee NOT IN (fn.proowner, 'service_role'::regrole::oid)
        OR (acl.grantee = 'service_role'::regrole::oid AND acl.is_grantable))
  ) THEN
    RAISE EXCEPTION 'N1_UNEXPECTED_SCHEDULER_RPC_ACL';
  END IF;
END;
$acl$;

COMMIT;
