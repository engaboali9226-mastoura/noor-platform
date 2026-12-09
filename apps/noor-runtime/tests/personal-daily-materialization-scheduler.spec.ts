import assert from "node:assert/strict";
import test from "node:test";
import { evaluateR386InitializationCandidate } from "@noor/personal";
import { createR386ScheduledSaveCandidate } from "../../../tools/data-foundation/r386/g234-scheduler-candidate.mjs";

import {
  PersonalDailyMaterializationScheduler,
} from "../src/personal-daily-materialization-scheduler.js";

function personalDay(
  startAt = "2026-10-24T01:37:00.000Z",
  endAt = "2026-10-25T01:37:00.000Z",
) {
  return {
    id: "day-1",
    userId: "user-1",
    boundary: {
      key: "day-key",
      localDate: "2026-10-24",
      startAt,
      endAt,
      calculatedFajrAt: startAt,
      nextCalculatedFajrAt: endAt,
      fajrAdjustmentMinutes: 0,
      personalDayOffsetMinutes: 0,
      locationRevisionId: "location-1",
      prayerPolicyRevisionId: "policy-1",
      timeZone: "Asia/Riyadh",
      calculationMethod: "UmmAlQura",
      calculationSource: "adhan",
      calculationEngineVersion: "4.4.4",
    },
    state: "Open",
    version: 1,
    createdAt: startAt,
    updatedAt: startAt,
  } as const;
}

test(
  "daily scheduler does not open a transaction while any current Personal Day still contains now",
  async () => {
    let transactionRuns = 0;
    let operationOpens = 0;

    const scheduler =
      new PersonalDailyMaterializationScheduler({
        clock: {
          now() {
            return "2026-10-24T12:00:00.000Z";
          },
        },
        idGenerator: {
          next(prefix: string) {
            return `${prefix}-1`;
          },
        },
        foundation: {
          async listKnownUsersWithPersonalDays() {
            return [{ userId: "user-1", personalDays: [personalDay()] }];
          },
          async openOperation() {
            operationOpens += 1;
            return {
              locations: {
                async getEffective() {
                  throw new Error("must not be called");
                },
              },
              prayerPolicies: {
                async getEffective() {
                  throw new Error("must not be called");
                },
              },
              snapshot: {
                listDefinitions() {
                  return [];
                },
                listPersonalDays() {
                  return [personalDay()];
                },
                listDailyExecutionForUser() {
                  return [];
                },
              },
              transaction: {
                async runInTransaction() {
                  transactionRuns += 1;
                  throw new Error("must not run");
                },
              },
            } as never;
          },
        },
      });

    await scheduler.tick();

    assert.equal(transactionRuns, 0);
    assert.equal(operationOpens, 0);
  },
);

test(
  "daily scheduler rechecks the full snapshot when the narrow projection is stale",
  async () => {
    let operationOpens = 0;
    let locationReads = 0;

    const scheduler =
      new PersonalDailyMaterializationScheduler({
        clock: {
          now() {
            return "2026-10-24T12:00:00.000Z";
          },
        },
        idGenerator: {
          next(prefix: string) {
            return `${prefix}-1`;
          },
        },
        foundation: {
          async listKnownUsersWithPersonalDays() {
            return [{ userId: "user-1", personalDays: [] }];
          },
          async openOperation() {
            operationOpens += 1;
            return {
              locations: {
                async getEffective() {
                  locationReads += 1;
                  throw new Error("must not calculate a duplicate day");
                },
              },
              prayerPolicies: {
                async getEffective() {
                  throw new Error("must not be called");
                },
              },
              snapshot: {
                listDefinitions() {
                  return [];
                },
                listPersonalDays() {
                  return [personalDay()];
                },
                listDailyExecutionForUser() {
                  return [];
                },
              },
              transaction: {
                async runInTransaction() {
                  throw new Error("must not run");
                },
              },
            } as never;
          },
        },
      });

    await scheduler.tick();

    assert.equal(operationOpens, 1);
    assert.equal(locationReads, 0);
  },
);

test(
  "daily scheduler catches up after the Personal Day boundary passes",
  async () => {
    let locationReads = 0;
    let operationOpens = 0;

    const scheduler =
      new PersonalDailyMaterializationScheduler({
        clock: {
          now() {
            return "2026-10-25T02:00:00.000Z";
          },
        },
        idGenerator: {
          next(prefix: string) {
            return `${prefix}-1`;
          },
        },
        foundation: {
          async listKnownUsersWithPersonalDays() {
            return [{ userId: "user-1", personalDays: [personalDay()] }];
          },
          async openOperation() {
            operationOpens += 1;
            return {
              locations: {
                async getEffective() {
                  locationReads += 1;
                  return null;
                },
              },
              prayerPolicies: {
                async getEffective() {
                  return null;
                },
              },
              snapshot: {
                listDefinitions() {
                  return [];
                },
                listPersonalDays() {
                  return [personalDay()];
                },
                listDailyExecutionForUser() {
                  return [];
                },
              },
              transaction: {
                async runInTransaction() {
                  throw new Error("not reached without location");
                },
              },
            } as never;
          },
        },
      });

    await scheduler.tick();

    assert.equal(locationReads, 1);
    assert.equal(operationOpens, 1);
  },
);

test("R386 uses one snapshot for materialization and skips a racing no-op", async () => {
  const now = "2026-10-24T12:00:00.000Z";
  let legacyReads = 0;
  let atomicLoads = 0;
  let commits = 0;
  const before = evaluateR386InitializationCandidate(
    "user-1", {
      personalDays: [], definitions: [], dailyExecution: [],
      locations: [], prayerPolicies: [], islamicContexts: [], outbox: [],
    }, "riyadh", "UmmAlQura", "2026-10-23T12:00:00.000Z", "location-1", "policy-1",
  ) as { personalDays: ReturnType<typeof personalDay>[] };
  before.personalDays = [personalDay()];
  const { candidate } = createR386ScheduledSaveCandidate({
    keys: new Map([["fixture", Buffer.alloc(32, 1)]]),
    activeKeyId: "fixture",
    pool: {
      async connect() {
        return {
          async query(sql: string, args: string[]) {
            if (sql.includes("FROM pg_roles")) {
              return { rows: [{ name: "noor_r386_g234_scheduler", rolsuper: false, rolbypassrls: false }] };
            }
            if (sql.includes("g234_scheduler_lookup")) {
              assert.equal(args[1], "scheduler-202610241200");
              return { rows: [{ value: null }] };
            }
            if (sql.includes("g234_scheduler_load")) {
              atomicLoads += 1;
              assert.equal(args[0], "user-1");
              return { rows: [{ value: {
                existed: true, revision: 1, state: before,
              } }] };
            }
            if (sql.includes("g234_scheduler_commit")) {
              assert.equal(args[1], "scheduler-202610241200");
              const after = JSON.parse(args[5]);
              assert.equal(after.personalDays.length, 1);
              assert.equal(after.personalDays[0].boundary.localDate, "2026-10-24");
              commits += 1;
              return { rows: [{ value: {
                kind: "committed", receipt: { revision: 2, keyId: args[6], digest: args[7] },
              } }] };
            }
            return { rows: [] };
          },
          release() {},
        };
      },
    },
  });
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock: { now: () => now },
    foundation: {
      async listKnownUsersWithPersonalDays(instant) {
        assert.equal(instant, now);
        return [{ userId: "user-1", personalDays: [] }];
      },
      async openOperation() {
        legacyReads += 1;
        throw new Error("R386 must use its own snapshot");
      },
    },
    atomicSaveCandidate: { ...candidate, async useForOwner() { return true; } },
  });

  await scheduler.tick();
  assert.equal(legacyReads, 0);
  assert.equal(atomicLoads, 1);
  assert.equal(commits, 0);

  before.personalDays = [];
  await scheduler.tick();
  assert.equal(legacyReads, 0);
  assert.equal(atomicLoads, 2);
  assert.equal(commits, 1);
});

test("a failed projection can retry after sleep using the new tick instant", async () => {
  let now = "2026-10-24T12:00:00.000Z";
  const reads: string[] = [];
  const opens: string[] = [];
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock: { now: () => now },
    foundation: {
      async listKnownUsersWithPersonalDays(instant) {
        reads.push(instant);
        if (reads.length === 1) throw new Error("synthetic transport failure");
        return [
          { userId: "due", personalDays: [] },
          { userId: "current", personalDays: [{ boundary: {
            startAt: "2026-10-26T01:37:00.000Z",
            endAt: "2026-10-27T01:37:00.000Z",
            localDate: "2026-10-26",
            timeZone: "Asia/Riyadh",
          } }] },
        ];
      },
      async openOperation(ownerId) {
        opens.push(ownerId);
        throw new Error("no writes in this fixture");
      },
    },
  });

  const first = scheduler.tick();
  assert.equal(scheduler.tick(), first);
  await first;
  assert.deepEqual(opens, []);
  now = "2026-10-26T12:00:00.000Z";
  await scheduler.tick();
  assert.deepEqual(reads, ["2026-10-24T12:00:00.000Z", now]);
  assert.deepEqual(opens, ["due"]);
});

test("both instants in London's repeated DST hour use the same civil day", async () => {
  let now = "2026-10-25T00:30:00.000Z";
  let legacyReads = 0;
  const scheduler = new PersonalDailyMaterializationScheduler({
    clock: { now: () => now },
    foundation: {
      async listKnownUsersWithPersonalDays() {
        return [{ userId: "london-owner", personalDays: [{ boundary: {
          startAt: "2026-10-24T23:00:00.000Z",
          endAt: "2026-10-26T00:00:00.000Z",
          localDate: "2026-10-25",
          timeZone: "Europe/London",
        } }] }];
      },
      async openOperation() {
        legacyReads += 1;
        throw new Error("test doesn't read full Foundation");
      },
    },
  });

  await scheduler.tick();
  await scheduler.stop();
  now = "2026-10-25T01:30:00.000Z";
  scheduler.start();
  try {
    await scheduler.tick();
    assert.equal(legacyReads, 0);
  } finally {
    await scheduler.stop();
  }
});
