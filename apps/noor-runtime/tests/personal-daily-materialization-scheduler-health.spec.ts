import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";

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
