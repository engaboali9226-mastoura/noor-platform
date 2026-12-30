import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { Pool } from "pg";
import { createR386HostedComposition } from "../../../tools/data-foundation/r386/r386-hosted-composition.mjs";

test("R386 hosted composition remains disabled when the release flag is absent", async () => {
  assert.equal(await createR386HostedComposition({}), undefined);
});

test("R386 hosted composition remains disabled when explicitly disabled", async () => {
  assert.equal(await createR386HostedComposition({ NOOR_R386_RUNTIME: "disabled" }), undefined);
});

test("R386 hosted composition rejects unknown release flag values", async () => {
  await assert.rejects(
    createR386HostedComposition({ NOOR_R386_RUNTIME: "true" }),
    /R386_HOSTED_CONFIGURATION_DENIED/,
  );
});

test("R386 hosted composition fails closed when enabled without its protected credentials", async () => {
  await assert.rejects(
    createR386HostedComposition({ NOOR_R386_RUNTIME: "enabled" }),
    /R386_HOSTED_CONFIGURATION_DENIED/,
  );
});

const writerRole = "noor_r386_g1_writer";
const schedulerRole = "noor_r386_g234_scheduler";
const ownerId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ownerSession = { ownerId, trustedNoorSessionId: "fixture-owner-session" };
const proofVersion = "pg17-jsonb-text-utf8-sha256-v1";
const stateSha256 = "a".repeat(64);
const instant = "2026-12-14T12:00:00.000Z";

function hostedEnvironment(host = "db.fixture.supabase.co") {
  return {
    NOOR_R386_RUNTIME: "enabled",
    NOOR_R386_WRITER_DATABASE_URL: `postgresql://${writerRole}:fixture@${host}/postgres`,
    NOOR_R386_SCHEDULER_DATABASE_URL: `postgresql://${schedulerRole}:fixture@${host}/postgres`,
    NOOR_R386_RECEIPT_KEYS: JSON.stringify({ fixture: "ab".repeat(32) }),
    NOOR_R386_ACTIVE_RECEIPT_KEY_ID: "fixture",
  };
}

function mockHostedDatabase(t: TestContext) {
  const calls: string[] = [];
  const reads: string[] = [];
  const receipts = new Map<string, { revision: number; keyId: unknown; digest: unknown }>();
  let revision = 0;
  let state = {
    historicalEvents: [], notificationHistory: [], fridayMosqueVisits: [], locations: [],
    prayerPolicies: [], personalDays: [], islamicContexts: [], definitions: [],
    dailyExecution: [], outbox: [],
  };
  let commits = 0;
  let deniedRole: string | undefined;

  t.mock.method(Pool.prototype, "connect", function (this: Pool) {
    const { connectionString } = (this as unknown as { options: { connectionString: string } }).options;
    const role = new URL(connectionString).username;
    let pending: (() => void) | undefined;
    return Promise.resolve({
      release() {},
      async query(sql: string, parameters: unknown[] = []) {
        calls.push(sql);
        if (sql.includes("FROM pg_roles") || sql.includes("FROM pg_catalog.pg_roles")) {
          const actualRole = role === deniedRole ? "unexpected_fixture_role" : role;
          return { rows: [{ role: actualRole, role_name: actualRole,
            rolsuper: false, rolbypassrls: false, is_superuser: false, bypass_rls: false }] };
        }
        if (sql.includes("g234_runtime_readiness()")) {
          return { rows: [{ value: { active: true, keyIds: ["fixture"] } }] };
        }
        if (sql.includes("g234_session_cohort(")) {
          assert.equal(role, writerRole);
          return { rows: [{ value: parameters[0] === ownerSession.trustedNoorSessionId && parameters[1] === ownerId }] };
        }
        if (sql === "BEGIN" || sql === "ROLLBACK") {
          pending = undefined;
          return { rows: [] };
        }
        if (sql === "COMMIT") {
          pending?.();
          pending = undefined;
          return { rows: [] };
        }
        assert.equal(role, writerRole);
        assert.deepEqual(parameters.slice(0, 2), [ownerSession.trustedNoorSessionId, ownerId]);

        const loaded = { existed: revision !== 0, revision, state: structuredClone(state) };
        if (sql.includes("g1_authorized_load(")) {
          if (sql.includes("AS proof_version")) {
            reads.push("proof-load");
            return { rows: [{ loaded, proof_version: proofVersion, state_sha256: stateSha256 }] };
          }
          if (sql.startsWith("SELECT matched,")) {
            reads.push("proof-confirm");
            assert.deepEqual(parameters.slice(2), [loaded.existed, revision, stateSha256, proofVersion]);
            return { rows: [{ matched: true, loaded: null }] };
          }
          reads.push("legacy-load");
          return { rows: [{ loaded }] };
        }
        if (sql.includes("g1_authorized_lookup(")) {
          return { rows: [{ receipt: receipts.get(String(parameters[2])) ?? null }] };
        }
        if (sql.includes("g1_authorized_commit(")) {
          const requestId = String(parameters[2]);
          assert.equal(receipts.has(requestId), false);
          assert.equal(parameters[3], loaded.existed);
          assert.equal(parameters[4], revision);
          assert.deepEqual(JSON.parse(String(parameters[5])), state);
          const next = JSON.parse(String(parameters[6])) as typeof state;
          const receipt = { revision: revision + 1, keyId: parameters[7], digest: parameters[8] };
          pending = () => {
            state = next;
            revision = receipt.revision;
            receipts.set(requestId, receipt);
            commits++;
          };
          return { rows: [{ outcome: { kind: "committed", receipt } }] };
        }
        throw Error("Unexpected query in hosted switch fixture");
      },
    });
  });
  return {
    calls, reads, receipts,
    commits: () => commits,
    denyRole(role: string) { deniedRole = role; },
  };
}

async function expectTodayRoute(
  composition: NonNullable<Awaited<ReturnType<typeof createR386HostedComposition>>>,
  db: ReturnType<typeof mockHostedDatabase>,
  expected: string[],
) {
  const candidate = composition.options.atomicSaveCandidate;
  assert.equal(await candidate.useForOwner(ownerSession), true);
  const start = db.reads.length;
  const result = await candidate.reconcile({ ...ownerSession, instant, evaluate: async () => "projection" });
  assert.equal(result.status, 200);
  assert.equal(result.value, "projection");
  assert.deepEqual(db.reads.slice(start), expected);
}

test("E2 hosted switch defaults off, validates input, and preserves the isolated opt-in", async t => {
  const db = mockHostedDatabase(t);
  const env = hostedEnvironment();
  for (const runtime of [{}, { NOOR_R386_RUNTIME: "disabled" }]) {
    assert.equal(await createR386HostedComposition({
      ...runtime, NOOR_R386_TODAY_PROOF: "invalid",
    }), undefined);
  }
  await assert.rejects(createR386HostedComposition({ ...env, NOOR_R386_TODAY_PROOF: "true" }),
    /R386_HOSTED_CONFIGURATION_DENIED/);
  await assert.rejects(createR386HostedComposition(env, { todayProof: true }),
    /R386_HOSTED_CONFIGURATION_DENIED/);
  assert.deepEqual(db.calls, []);

  const full = ["legacy-load", "legacy-load"];
  const proof = ["proof-load", "proof-confirm"];
  const localEnv = hostedEnvironment("127.0.0.1");
  for (const { config, options, route } of [
    { config: env, options: {}, route: full },
    { config: { ...env, NOOR_R386_TODAY_PROOF: "disabled" }, options: {}, route: full },
    { config: { ...env, NOOR_R386_TODAY_PROOF: "enabled" }, options: {}, route: proof },
    { config: localEnv, options: { local: true, todayProof: true }, route: proof },
    { config: { ...localEnv, NOOR_R386_TODAY_PROOF: "disabled" },
      options: { local: true, todayProof: true }, route: full },
  ]) {
    const composition = await createR386HostedComposition(config, options);
    assert.ok(composition);
    try {
      await expectTodayRoute(composition, db, route);
    } finally {
      await composition.close();
    }
  }
});

test("E2 hosted switch preserves role checks and cohort denial", async t => {
  const db = mockHostedDatabase(t);
  const config = { ...hostedEnvironment(), NOOR_R386_TODAY_PROOF: "enabled" };
  for (const role of [writerRole, schedulerRole]) {
    db.denyRole(role);
    await assert.rejects(createR386HostedComposition(config), /R386_HOSTED_STARTUP_DENIED/);
    assert.deepEqual(db.reads, []);
  }
  db.denyRole("");
  const composition = await createR386HostedComposition(config);
  assert.ok(composition);
  try {
    assert.equal(await composition.options.atomicSaveCandidate.useForOwner({
      ...ownerSession, ownerId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    }), false);
    assert.deepEqual(db.reads, []);
  } finally {
    await composition.close();
  }
});

test("E2 hosted switch rollback reads the legacy route and retains an existing receipt without a duplicate save", async t => {
  const db = mockHostedDatabase(t);
  const env = hostedEnvironment();
  const initialize = { ...ownerSession, requestId: "e2-switch-save", city: "riyadh", calculationMethod: "UmmAlQura" };
  const enabled = await createR386HostedComposition({ ...env, NOOR_R386_TODAY_PROOF: "enabled" });
  assert.ok(enabled);
  try {
    await expectTodayRoute(enabled, db, ["proof-load", "proof-confirm"]);
    assert.deepEqual(await enabled.options.atomicSaveCandidate.initialize(initialize), { status: 204 });
    assert.equal(db.commits(), 1);
  } finally {
    await enabled.close();
  }

  const receipt = db.receipts.get(initialize.requestId);
  assert.equal(receipt?.revision, 1);
  const rolledBack = await createR386HostedComposition({ ...env, NOOR_R386_TODAY_PROOF: "disabled" });
  assert.ok(rolledBack);
  try {
    await expectTodayRoute(rolledBack, db, ["legacy-load", "legacy-load"]);
    const candidate = rolledBack.options.atomicSaveCandidate;
    const start = db.calls.length;
    assert.deepEqual(await candidate.initialize(initialize), { status: 204 });
    assert.ok(db.calls.slice(start).some(sql => sql.includes("g1_authorized_lookup(")));
    assert.ok(db.calls.slice(start).every(sql => !sql.includes("g1_authorized_commit(")));
    assert.equal(db.commits(), 1);
    assert.equal(db.receipts.size, 1);
    assert.deepEqual(db.receipts.get(initialize.requestId), receipt);
  } finally {
    await rolledBack.close();
  }
});
