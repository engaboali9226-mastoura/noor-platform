import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import {
  evaluateR386InitializationCandidate,
  evaluateR386PersonalFoundationCandidate,
  type PersonalDay,
} from "@noor/personal";

import { PersonalDailyMaterializationScheduler } from "../src/personal-daily-materialization-scheduler.js";

const now = "2026-10-24T12:00:00.000Z";
const intervalMs = 60_000;
const clock = { now: () => now };
const day = { boundary: {
  startAt: "2026-10-24T00:00:00.000Z", endAt: "2026-10-25T00:00:00.000Z",
  timeZone: "UTC", localDate: "2026-10-24",
} };

function captureStatus(t: TestContext) {
  const events: Record<string, unknown>[] = [];
  const record = (tag: string, json: string) => {
    assert.equal(tag, "NOOR_PERSONAL_SCHEDULER_STATUS");
    events.push(JSON.parse(json));
  };
  t.mock.method(console, "warn", record);
  t.mock.method(console, "info", record);
  return events;
}

test("reports consecutive projection failures only on transition and records recovery", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(now) });
  const events = captureStatus(t);
  let fail = false;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock, intervalMs,
    foundation: {
      async listKnownUsersWithPersonalDays() {
        if (fail) throw new Error("private synthetic failure");
        return [];
      },
      async openOperation() { throw new Error("unreachable"); },
    },
  });

  await scheduler.tick();
  fail = true;
  for (let i = 0; i < 2; i++) await scheduler.tick();
  assert.deepEqual(events, []);
  await scheduler.tick();
  await scheduler.tick();
  assert.deepEqual(events, [{
    state: "degraded", reason: "projection-failed", lastSuccessfulAt: now,
    consecutiveFailures: 3, owners: { succeeded: 0, failed: 0, unconfigured: 0 },
  }]);

  fail = false;
  t.mock.timers.setTime(Date.parse(now) + 4 * intervalMs);
  await scheduler.tick();
  await scheduler.tick();
  assert.deepEqual(events[1], {
    state: "healthy", reason: "success", lastSuccessfulAt: "2026-10-24T12:04:00.000Z",
    consecutiveFailures: 0, owners: { succeeded: 0, failed: 0, unconfigured: 0 },
  });
  assert.equal(events.length, 2);
});

test("reports stale success with partial failures and continues with other owners", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(now) });
  const events = captureStatus(t);
  let fail = false;
  let laterOwnerRuns = 0;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock, intervalMs,
    foundation: {
      async listKnownUsersWithPersonalDays() {
        return ["atomic-owner", "unconfigured-owner", "later-owner"].map(userId => ({
          userId, personalDays: [],
        }));
      },
      async openOperation(userId) {
        if (userId === "later-owner") laterOwnerRuns += 1;
        return {
          snapshot: { listPersonalDays: () => userId === "later-owner" ? [day] : [] },
          locations: { getEffective: async () => null },
        } as never;
      },
    },
    atomicSaveCandidate: {
      async useForOwner(id) { return id === "atomic-owner"; },
      async run() { return { status: fail ? 503 : 204 }; },
    },
  });

  await scheduler.tick();
  fail = true;
  await scheduler.tick();
  t.mock.timers.setTime(Date.parse(now) + 3 * intervalMs);
  await scheduler.tick();
  assert.equal(laterOwnerRuns, 3);
  assert.deepEqual(events, [{
    state: "degraded", reason: "owners-failed", lastSuccessfulAt: now,
    consecutiveFailures: 2, owners: { succeeded: 1, failed: 1, unconfigured: 1 },
  }]);
});

test("detects an unresolved request without starting a concurrent tick", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = captureStatus(t);
  const pending = Promise.withResolvers<readonly []>();
  let requests = 0;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock, intervalMs,
    foundation: {
      async listKnownUsersWithPersonalDays() {
        requests += 1;
        return pending.promise;
      },
      async openOperation() { throw new Error("unreachable"); },
    },
  });

  const tick = scheduler.tick();
  t.mock.timers.tick(3 * intervalMs - 1);
  assert.deepEqual(events, []);
  t.mock.timers.tick(1);
  assert.equal(events[0].reason, "stalled");
  assert.equal(scheduler.tick(), tick);
  assert.equal(requests, 1);
  t.mock.timers.tick(10 * intervalMs);
  assert.equal(events.length, 1);

  pending.resolve([]);
  await tick;
  assert.equal(events[1].state, "healthy");
  await scheduler.stop();
});

test("an authoritative R386 snapshot with an already current day counts as success", async t => {
  const events = captureStatus(t);
  let evaluations = 0;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock, intervalMs,
    foundation: {
      async listKnownUsersWithPersonalDays() {
        return [{ userId: "synthetic-owner", personalDays: [] }];
      },
      async openOperation() { throw new Error("unreachable"); },
    },
    atomicSaveCandidate: {
      async run({ evaluate }) {
        evaluations += 1;
        await evaluate({ snapshot: { listPersonalDays: () => [day] } } as never);
        assert.fail("the race must abort before commit");
      },
    },
  });

  for (let i = 0; i < 4; i++) await scheduler.tick();
  assert.equal(evaluations, 4);
  assert.deepEqual(events, []);
});

test("scheduled projection retries back off to eight minutes and resume at one minute", async t => {
  t.mock.timers.enable({ apis: ["Date", "setInterval", "setTimeout"], now: 0 });
  captureStatus(t);
  const attempts: number[] = [];
  let fail = false;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock,
    foundation: {
      async listKnownUsersWithPersonalDays() {
        attempts.push(Date.now() / 1_000);
        if (fail) throw new Error("synthetic connection failure");
        return [];
      },
      async openOperation() { assert.fail("no owner operations are expected"); },
    },
  });

  async function advanceOneInterval() {
    t.mock.timers.tick(intervalMs);
    await new Promise<void>(resolve => setImmediate(resolve));
  }

  scheduler.start();
  try {
    t.mock.timers.tick(1_000);
    await new Promise<void>(resolve => setImmediate(resolve));
    t.mock.timers.tick(intervalMs - 1_000);
    await new Promise<void>(resolve => setImmediate(resolve));
    await advanceOneInterval();
    assert.deepEqual(attempts, [1, 60, 120]);

    fail = true;
    for (let minute = 3; minute <= 26; minute++) {
      await advanceOneInterval();
    }
    assert.deepEqual(attempts, [1, 60, 120, 180, 240, 360, 600, 1080, 1560]);

    fail = false;
    for (let minute = 27; minute <= 36; minute++) {
      await advanceOneInterval();
    }
    assert.deepEqual(attempts.slice(-3), [2040, 2100, 2160]);
  } finally {
    await scheduler.stop();
  }
  await advanceOneInterval();
  assert.equal(attempts.at(-1), 2160);
});

test("scheduled retry and explicit tick share the same in-flight projection", async t => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  captureStatus(t);
  const pending = Promise.withResolvers<readonly []>();
  let attempts = 0;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock,
    foundation: {
      async listKnownUsersWithPersonalDays() {
        attempts += 1;
        if (attempts <= 2) throw new Error("synthetic connection failure");
        return pending.promise;
      },
      async openOperation() { assert.fail("no owner operations are expected"); },
    },
  });

  scheduler.start();
  try {
    t.mock.timers.tick(1_000);
    await new Promise<void>(resolve => setImmediate(resolve));
    t.mock.timers.tick(intervalMs - 1_000);
    await new Promise<void>(resolve => setImmediate(resolve));
    t.mock.timers.tick(intervalMs);
    assert.equal(attempts, 2);

    t.mock.timers.tick(intervalMs);
    assert.equal(attempts, 3);
    const activeTick = scheduler.tick();
    t.mock.timers.tick(intervalMs);
    assert.equal(scheduler.tick(), activeTick);
    assert.equal(attempts, 3);
  } finally {
    pending.resolve([]);
    await scheduler.stop();
  }
});

test("scheduled recovery at maximum backoff materializes the new civil day once", async t => {
  const midnight = "2026-10-24T21:00:00.000Z";
  const start = Date.parse(midnight) - 11 * intervalMs;
  const clock = { now: () => new Date().toISOString() };
  t.mock.timers.enable({ apis: ["Date", "setInterval", "setTimeout"], now: start });
  captureStatus(t);

  const dueOwner = "synthetic-due";
  const currentOwner = "synthetic-current";
  function seed(userId: string, localDate: string, startAt: string, endAt: string) {
    const locationId = `${userId}-location`;
    const policyId = `${userId}-policy`;
    const state = evaluateR386InitializationCandidate(
      userId, {
        personalDays: [], definitions: [], dailyExecution: [],
        locations: [], prayerPolicies: [], islamicContexts: [], outbox: [],
      }, "riyadh", "UmmAlQura", "2026-10-22T00:00:00.000Z", locationId, policyId,
    ) as { personalDays: PersonalDay[] };
    state.personalDays.push({
      id: `${userId}-existing-day`, userId,
      boundary: {
        key: `${userId}-${localDate}`, localDate, startAt, endAt,
        calculatedFajrAt: startAt, nextCalculatedFajrAt: endAt,
        fajrAdjustmentMinutes: 0, personalDayOffsetMinutes: 0,
        locationRevisionId: locationId, prayerPolicyRevisionId: policyId,
        timeZone: "Asia/Riyadh", calculationMethod: "UmmAlQura",
        calculationSource: "adhan", calculationEngineVersion: "4.4.4",
      },
      state: "Open", version: 1, createdAt: startAt, updatedAt: startAt,
    });
    return state;
  }

  const nextMidnight = "2026-10-25T21:00:00.000Z";
  const states = new Map([
    [dueOwner, seed(dueOwner, "2026-10-24", "2026-10-23T21:00:00.000Z", midnight)],
    [currentOwner, seed(currentOwner, "2026-10-25", midnight, nextMidnight)],
  ]);
  const previouslyCurrent = structuredClone(states.get(currentOwner));
  const attempts: number[] = [];
  const saves: { ownerId: string; at: string }[] = [];
  const evaluations: string[] = [];
  const legacyOpens: string[] = [];
  let offline = true;
  let nextId = 0;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock,
    idGenerator: { next: prefix => `${prefix}-synthetic-${++nextId}` },
    foundation: {
      async listKnownUsersWithPersonalDays(instant) {
        attempts.push((Date.parse(instant) - start) / 1_000);
        if (offline) throw new Error("synthetic connection failure");
        return [...states].map(([userId, state]) => ({ userId, personalDays: state.personalDays }));
      },
      async openOperation(ownerId) {
        legacyOpens.push(ownerId);
        throw new Error("synthetic fixture uses atomic evaluation");
      },
    },
    atomicSaveCandidate: {
      async run({ ownerId, evaluate }) {
        evaluations.push(ownerId);
        const candidate = await evaluateR386PersonalFoundationCandidate(
          ownerId, states.get(ownerId), evaluate,
        ) as { personalDays: PersonalDay[] };
        states.set(ownerId, candidate);
        saves.push({ ownerId, at: clock.now() });
        return { status: 204 };
      },
    },
  });

  async function advance(ms: number) {
    t.mock.timers.tick(ms);
    await new Promise<void>(resolve => setImmediate(resolve));
  }

  scheduler.start();
  try {
    await advance(1_000);
    await advance(intervalMs - 1_000);
    for (let minute = 2; minute <= 12; minute++) await advance(intervalMs);
    const reconnectedAt = Date.now();
    offline = false;
    await advance(intervalMs);
    await advance(intervalMs);
    await advance(intervalMs - 1);
    assert.deepEqual(attempts, [1, 60, 180, 420]);
    assert.deepEqual(evaluations, []);
    assert.deepEqual(saves, []);
    assert.equal(states.get(dueOwner)?.personalDays.length, 1);

    await advance(1);
    const recoveryAt = "2026-10-24T21:04:00.000Z";
    assert.equal(Date.now() - reconnectedAt, 3 * intervalMs);
    assert.deepEqual(attempts, [1, 60, 180, 420, 900]);
    assert.deepEqual(saves, [{ ownerId: dueOwner, at: recoveryAt }]);
    const days = states.get(dueOwner)?.personalDays;
    assert.equal(days?.length, 2);
    const created = days?.find(day => day.boundary.localDate === "2026-10-25");
    assert.ok(created);
    assert.equal(created.userId, dueOwner);
    assert.equal(created.state, "Open");
    assert.equal(created.boundary.timeZone, "Asia/Riyadh");
    assert.equal(created.boundary.startAt, midnight);
    assert.equal(created.boundary.endAt, nextMidnight);
    assert.equal(created.createdAt, recoveryAt);

    await advance(intervalMs - 1);
    assert.equal(attempts.at(-1), 900);
    await advance(1);
    await advance(intervalMs);
    assert.deepEqual(attempts, [1, 60, 180, 420, 900, 960, 1020]);
    assert.deepEqual(evaluations, [dueOwner]);
    assert.deepEqual(saves, [{ ownerId: dueOwner, at: recoveryAt }]);
    assert.deepEqual(legacyOpens, []);
    assert.deepEqual(states.get(currentOwner), previouslyCurrent);
    assert.equal(states.get(dueOwner)?.personalDays.length, 2);
  } finally {
    await scheduler.stop();
  }
});
