import { readFile } from "node:fs/promises";

// Load a pinned PGlite installation supplied separately from project dependencies.
const { PGlite } = await import(process.argv[2]);
const db = new PGlite();
const instant = "2026-12-09T12:00:00.000Z";
const oldQuery = "SELECT user_id, state->'personalDays' AS personal_days FROM public.noor_personal_foundations";
const explain = "EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ";

async function measure(query, args) {
  const executionMs = [];
  let lastPlan;
  for (let run = 0; run < 8; run += 1) {
    const result = await db.query(explain + query, args);
    const plan = result.rows[0]["QUERY PLAN"][0];
    lastPlan = plan.Plan;
    if (run > 0) executionMs.push(plan["Execution Time"]);
  }
  executionMs.sort((left, right) => left - right);
  return {
    medianMs: executionMs[3],
    rangeMs: [executionMs[0], executionMs[6]],
    sharedHits: lastPlan["Shared Hit Blocks"],
    sharedReads: lastPlan["Shared Read Blocks"],
    temporaryReads: lastPlan["Temp Read Blocks"],
    temporaryWrites: lastPlan["Temp Written Blocks"],
  };
}

try {
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role BYPASSRLS;
    CREATE TABLE public.noor_personal_foundations(user_id text PRIMARY KEY, state jsonb NOT NULL);
    GRANT SELECT ON public.noor_personal_foundations TO service_role;
  `);
  const migration = await readFile(new URL("./scheduler-personal-day-boundaries.sql", import.meta.url), "utf8");
  await db.exec(migration);
  const { rows: [{ prosrc }] } = await db.query(`
    SELECT prosrc FROM pg_proc
    WHERE oid = 'public.noor_scheduler_personal_day_boundaries_n1(text,text)'::regprocedure
  `);
  const rpcBody = prosrc.replaceAll("p_now", "$1::text").replaceAll("p_after_user_id", "NULL::text");

  for (const historyDays of [365, 1095, 1825]) {
    await db.exec("TRUNCATE public.noor_personal_foundations");
    await db.query(`
      INSERT INTO public.noor_personal_foundations
      SELECT '00000000-0000-4000-8000-000000000001', jsonb_build_object(
        'personalDays', (
          SELECT jsonb_agg(jsonb_build_object(
            'id', md5(d::text),
            'boundary', jsonb_build_object(
              'startAt', to_char(d, 'YYYY-MM-DD') || 'T02:00:00.000Z',
              'endAt', to_char(d + 1, 'YYYY-MM-DD') || 'T02:00:00.000Z',
              'localDate', to_char(d, 'YYYY-MM-DD'),
              'timeZone', 'Asia/Riyadh'
            ),
            'fixtureMetadata', (SELECT string_agg(md5(d::text || ':' || j), '') FROM generate_series(1, 24) AS j)
          ) ORDER BY d)
          FROM generate_series($1::int - 1, 0, -1) AS i
          CROSS JOIN LATERAL (SELECT date '2026-12-09' - i AS d) AS dates
        ),
        'otherState', (SELECT string_agg(md5(j::text), '') FROM generate_series(1, 146875) AS j)
      )
    `, [historyDays]);
    await db.exec("ANALYZE public.noor_personal_foundations; SET ROLE service_role");
    const { rows: [bytes] } = await db.query(`
      SELECT octet_length(state::text) AS foundation_json_bytes,
             pg_column_size(state) AS stored_state_bytes,
             octet_length(row_to_json(old_result)::text) AS old_response_bytes,
             octet_length(public.noor_scheduler_personal_day_boundaries_n1($1, NULL)::text) AS rpc_response_bytes
      FROM public.noor_personal_foundations
      CROSS JOIN LATERAL (
        SELECT noor_personal_foundations.user_id, state->'personalDays' AS personal_days
      ) AS old_result
    `, [instant]);
    // EXPLAIN can discard SELECT output without forcing detoast or serialization.
    // Force serialization on both response paths, as a JSON HTTP response would.
    const oldResponse = "SELECT octet_length(row_to_json(r)::text) FROM (" + oldQuery + ") AS r";
    const rpcResponse = "SELECT octet_length(public.noor_scheduler_personal_day_boundaries_n1($1::text, NULL::text)::text)";
    console.log(JSON.stringify({
      historyDays, ...bytes,
      oldProjection: await measure(oldQuery, []),
      oldWithJson: await measure(oldResponse, []),
      rpcWithJson: await measure(rpcResponse, [instant]),
      rpcBody: await measure(rpcBody, [instant]),
    }));
    await db.exec("RESET ROLE");
  }
} finally {
  await db.close();
}
