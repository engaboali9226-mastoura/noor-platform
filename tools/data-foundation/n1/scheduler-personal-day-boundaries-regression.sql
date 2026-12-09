-- Run only in a disposable, empty PostgreSQL database.
-- psql -X -v ON_ERROR_STOP=1 -f scheduler-personal-day-boundaries-regression.sql
DO $$
BEGIN
  IF to_regclass('public.noor_personal_foundations') IS NOT NULL THEN
    RAISE EXCEPTION 'N1_REGRESSION_REQUIRES_EMPTY_DATABASE';
  END IF;
END;
$$;

CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE TABLE public.noor_personal_foundations (
  user_id text PRIMARY KEY,
  state jsonb NOT NULL
);
ALTER TABLE public.noor_personal_foundations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.noor_personal_foundations FORCE ROW LEVEL SECURITY;
GRANT SELECT ON public.noor_personal_foundations TO service_role;

-- Model the defaults that can otherwise expose new functions through PostgREST.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;

INSERT INTO public.noor_personal_foundations
VALUES ('00000000-0000-4000-8000-000000000001', jsonb_build_object(
  'personalDays', (
    SELECT jsonb_agg(jsonb_build_object('internal', repeat('x', 840), 'boundary',
      jsonb_build_object(
        'startAt', to_char(d, 'YYYY-MM-DD') || 'T02:00:00.000Z',
        'endAt', to_char(d + 1, 'YYYY-MM-DD') || 'T02:00:00.000Z',
        'localDate', to_char(d, 'YYYY-MM-DD'),
        'timeZone', 'Asia/Riyadh',
        'locationRevisionId', 'private-fixture'
      )))
    FROM generate_series(0, 44) AS days(i)
    CROSS JOIN LATERAL (SELECT date '2026-09-17' + i AS d) AS dates
  ),
  'outbox', jsonb_build_array(repeat('x', 4740000))
));

\ir scheduler-personal-day-boundaries.sql

DO $$
DECLARE
  role_name text;
  rpc regprocedure := 'public.noor_scheduler_personal_day_boundaries_n1(text,text)'::regprocedure;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF has_function_privilege(role_name, rpc, 'EXECUTE') THEN
      RAISE EXCEPTION 'N1_UNEXPECTED_EXECUTE_GRANT';
    END IF;
  END LOOP;
  IF (SELECT prosecdef FROM pg_proc WHERE oid = rpc) THEN
    RAISE EXCEPTION 'N1_MUST_USE_EXISTING_CALLER_PRIVILEGES';
  END IF;
END;
$$;

SET ROLE service_role;

DO $$
DECLARE
  source_bytes integer;
  full_bytes integer;
  projected jsonb;
  matching_day jsonb;
BEGIN
  SELECT octet_length((state->'personalDays')::text), octet_length(state::text)
  INTO source_bytes, full_bytes
  FROM public.noor_personal_foundations;
  SELECT public.noor_scheduler_personal_day_boundaries_n1('2026-10-31T02:00:00.000Z', NULL) INTO projected;
  matching_day := projected #> '{0,personal_days,0}';
  IF jsonb_array_length(projected) <> 1 OR jsonb_array_length(projected #> '{0,personal_days}') <> 1
    OR matching_day IS DISTINCT FROM '{"boundary":{"startAt":"2026-10-31T02:00:00.000Z","endAt":"2026-11-01T02:00:00.000Z","localDate":"2026-10-31","timeZone":"Asia/Riyadh"}}'::jsonb THEN
    RAISE EXCEPTION 'N1_START_INCLUSIVE_AND_NARROW_PROJECTION';
  END IF;

  IF public.noor_scheduler_personal_day_boundaries_n1('2026-11-01T02:00:00.000Z', NULL)
      #> '{0,personal_days}' IS DISTINCT FROM '[]'::jsonb THEN
    RAISE EXCEPTION 'N1_END_EXCLUSIVE_WITH_OWNER_RETAINED';
  END IF;

  IF public.noor_scheduler_personal_day_boundaries_n1(NULL, NULL) IS DISTINCT FROM '[]'::jsonb THEN
    RAISE EXCEPTION 'N1_READINESS_PROBE_MUST_RETURN_NO_OWNERS';
  END IF;

  -- One owner, one full catch-up per day, and a narrow response every minute.
  -- Leave at least 40 MB of the 200 MB target outside fixture JSON payloads.
  IF octet_length(projected::text) > 256 OR source_bytes < 44000
    OR 43200 * octet_length(projected::text) + 30 * full_bytes > 160000000 THEN
    RAISE EXCEPTION 'N1_SYNTHETIC_PROJECTION_BUDGET';
  END IF;
END;
$$;

SELECT octet_length((state->'personalDays')::text) AS old_days_bytes,
       octet_length(public.noor_scheduler_personal_day_boundaries_n1('2026-10-31T02:00:00.000Z', NULL)::text) AS new_response_bytes,
       octet_length(state::text) AS fixture_foundation_bytes
FROM public.noor_personal_foundations;

RESET ROLE;

INSERT INTO public.noor_personal_foundations
SELECT 'owner-' || lpad(i::text, 3, '0'), '{"personalDays":[]}'::jsonb
FROM generate_series(1, 120) AS owners(i);

INSERT INTO public.noor_personal_foundations
SELECT 'zz-overlap', jsonb_build_object('personalDays', jsonb_agg(day))
FROM public.noor_personal_foundations
CROSS JOIN LATERAL jsonb_array_elements(state->'personalDays') AS days(day)
CROSS JOIN generate_series(1, 8)
WHERE user_id = '00000000-0000-4000-8000-000000000001'
  AND day #>> '{boundary,localDate}' = '2026-10-31';

SET ROLE service_role;
DO $$
DECLARE
  page jsonb;
  next_page jsonb;
BEGIN
  page := public.noor_scheduler_personal_day_boundaries_n1('2026-10-31T02:00:00.000Z', NULL);
  next_page := public.noor_scheduler_personal_day_boundaries_n1('2026-10-31T02:00:00.000Z', page #>> '{99,user_id}');
  IF jsonb_array_length(page) <> 100 OR jsonb_array_length(next_page) <> 22
    OR page #>> '{99,user_id}' IS DISTINCT FROM 'owner-099'
    OR next_page #>> '{0,user_id}' IS DISTINCT FROM 'owner-100'
    OR next_page #>> '{21,user_id}' IS DISTINCT FROM 'zz-overlap'
    OR next_page #> '{21,personal_days}' IS DISTINCT FROM '[]'::jsonb
    OR public.noor_scheduler_personal_day_boundaries_n1('2026-10-31T02:00:00.000Z', 'zz-overlap')
        IS DISTINCT FROM '[]'::jsonb THEN
    RAISE EXCEPTION 'N1_PAGINATION_AND_OVERLAP_FALLBACK';
  END IF;
END;
$$;
RESET ROLE;
