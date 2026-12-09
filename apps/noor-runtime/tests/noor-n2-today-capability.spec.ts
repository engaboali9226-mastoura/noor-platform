import assert from "node:assert/strict";
import test from "node:test";

import {
  AuthorizationDeniedError,
  InvalidSessionError,
  UserId,
} from "@worktracker/core";

import { IntlTimeZoneAdapter } from "@noor/personal";

import {
  PersonalTodayOperation,
} from "../src/personal-today-operation.js";

function prototypeError<
  ErrorType extends Error,
>(
  prototype:
    object,
):
ErrorType {
  const error =
    new Error(
      "test",
    ) as ErrorType;

  Object.setPrototypeOf(
    error,
    prototype,
  );

  return error;
}

function baseDependencies() {
  return {
    isRuntimeRunning:
      () =>
        true,

    resolveSession: {
      async execute() {
        return {
          accountId:
            "account-1",
        };
      },
    },

    authorize: {
      async execute() {
      },
    },

    accountUserResolver: {
      async resolve() {
        return new UserId(
          "user-1",
        );
      },
    },

    foundation: {
      async openOperation() {
        return {
          locations: {
            async getEffective() {
              return null;
            },
          },

          prayerPolicies: {
            async getEffective() {
              throw new Error(
                "should not be reached",
              );
            },
          },

          transaction: {
            async runInTransaction() {
              throw new Error(
                "should not be reached",
              );
            },
          },
        };
      },
    },

    ensureToday: {
      clock: {
        now() {
          return "2026-08-22T09:00:00.000Z";
        },
      },

      idGenerator: {
        next(
          prefix:
            string,
        ) {
          return `${prefix}-1`;
        },
      },

      timeZone: {
        localDateForInstant() {
          return "2026-08-22";
        },

        addLocalDays(
          date:
            string,
        ) {
          return date;
        },

        weekday() {
          return 6;
        },
      },

      prayerCalculator: {
        async calculate() {
          throw new Error(
            "should not be reached",
          );
        },
      },

      hijriCalculator: {
        async calculate() {
          throw new Error(
            "should not be reached",
          );
        },
      },

      historyCatalog: {
        async findApprovedForHijriDate() {
          return [];
        },
      },
    },
  };
}

import {createRouteAccessHttpServer,PERSONAL_TODAY_HTTP_PATH} from "../src/route-access-http-server.js";

test("N2 Today setup-required advertises only authenticated selected cohort",async()=>{
 for(const selected of [false,true]){
  const d=baseDependencies();let cohorts=0,legacy=0,reconciles=0;
  const original=d.foundation.openOperation;
  d.foundation.openOperation=async()=>{legacy++;return original();};
  const op=new PersonalTodayOperation({...d,atomicSaveCandidate:{
   async useForOwner(input){cohorts++;assert.equal(input.ownerId,"user-1");assert.equal(input.trustedNoorSessionId,"session-1");return selected;},
   async reconcile(){reconciles++;throw Error("ACTIVE_LOCATION_REQUIRED");},
  }});
  const server=createRouteAccessHttpServer({async execute(){return {kind:"authentication-required" as const,appKey:"noor-personal",pathname:"/personal"};}},{personalToday:op});
  await server.listen({host:"127.0.0.1",port:0});
  try{const addr=server.address();assert.ok(addr&&typeof addr!=="string");const response=await fetch(`http://127.0.0.1:${addr.port}${PERSONAL_TODAY_HTTP_PATH}`,{method:"POST",headers:{"Content-Type":"application/json",Cookie:"noor_session=session-1"},body:"{}"});
   assert.equal(response.status,409);assert.equal(response.headers.get("X-Noor-Atomic-Save"),selected?"r386":null);assert.equal(cohorts,1);assert.equal(legacy,selected?0:1);assert.equal(reconciles,selected?1:0);
  }finally{await server.close();}
 }
});

for(const selected of [false,true])test(
  `N2 actual Today projection advertises only selected cohort (${selected})`,
  async () => {
    const dependencies =
      baseDependencies();
    const personalDay = {
      id: "day-1",
      userId: "user-1",
      boundary: {
        key: "personal-day:user-1:2026-08-22T05:00:00.000Z",
        localDate: "2026-08-22",
        startAt: "2026-08-22T05:00:00.000Z",
        endAt: "2026-08-23T05:00:00.000Z",
        calculatedFajrAt: "2026-08-22T05:00:00.000Z",
        nextCalculatedFajrAt: "2026-08-23T05:00:00.000Z",
        fajrAdjustmentMinutes: 0,
        personalDayOffsetMinutes: 0,
        locationRevisionId: "location-1",
        prayerPolicyRevisionId: "policy-1",
        timeZone: "Asia/Riyadh",
        calculationMethod: "MuslimWorldLeague",
        calculationSource: "test",
        calculationEngineVersion: "test-1",
      },
      state: "Closed",
      version: 1,
      createdAt: "2026-08-22T05:00:00.000Z",
      updatedAt: "2026-08-22T05:00:00.000Z",
    };
    const context = {
      id: "context-1",
      key: "context-key",
      personalDayId: "day-1",
      prayerTimes: {
        localDate: "2026-08-22",
        fajr: "2026-08-22T05:00:00.000Z",
        sunrise: "2026-08-22T06:00:00.000Z",
        dhuhr: "2026-08-22T12:00:00.000Z",
        asr: "2026-08-22T15:00:00.000Z",
        maghrib: "2026-08-22T18:00:00.000Z",
        isha: "2026-08-22T19:00:00.000Z",
        nextFajr: "2026-08-23T05:00:00.000Z",
        source: "test",
        engineVersion: "test-1",
      },
      hijriDate: {
        day: 9,
        month: 3,
        monthName: "Umm al-Qura month 3",
        year: 1448,
        source: "test",
        method: "UmmAlQura",
        adjustmentDays: 0,
        calculatedAt: "2026-08-22T09:00:00.000Z",
      },
      approvedHistoryEventIds: [],
      fastingWindowMinutes: 780,
      ishaToNextFajrMinutes: 600,
      version: 1,
      createdAt: "2026-08-22T05:00:00.000Z",
    };

    dependencies.foundation = {
      async openOperation() {
        return {
          snapshot: {
            listDefinitions() { return []; },
            listPersonalDays() { return [personalDay]; },
            listDailyExecutionForUser() { return []; },
          },
          locations: {
            async getEffective() {
              return {
                id: "location-1",
                userId: "user-1",
                name: "Riyadh",
                latitude: 24.7,
                longitude: 46.7,
                timeZone: "Asia/Riyadh",
                effectiveFrom: "2026-08-01T00:00:00.000Z",
              };
            },
          },
          prayerPolicies: {
            async getEffective() {
              return {
                id: "policy-1",
                userId: "user-1",
                calculationMethod: "MuslimWorldLeague",
                fajrAdjustmentMinutes: 0,
                personalDayOffsetMinutes: 0,
                effectiveFrom: "2026-08-01T00:00:00.000Z",
              };
            },
          },
          transaction: {
            async runInTransaction(operation) {
              return operation({
                findOpenPersonalDayContaining() {
                  return null;
                },
                findPersonalDayByKey() {
                  return personalDay;
                },
                findDailyIslamicContextByPersonalDayId() {
                  return context;
                },
                listDailyExecution() {
                  return [];
                },
                countPendingOutbox() {
                  return 0;
                },
              });
            },
          },
        };
      },
    } as never;
    dependencies.ensureToday.prayerCalculator = {
      async calculate(
        _location,
        _policy,
        localDate,
      ) {
        return {
          ...context.prayerTimes,
          localDate,
          fajr: `${localDate}T05:00:00.000Z`,
          sunrise: `${localDate}T06:00:00.000Z`,
          dhuhr: `${localDate}T12:00:00.000Z`,
          asr: `${localDate}T15:00:00.000Z`,
          maghrib: `${localDate}T18:00:00.000Z`,
          isha: `${localDate}T19:00:00.000Z`,
        };
      },
    };
    dependencies.ensureToday.timeZone = new IntlTimeZoneAdapter();

    const original=dependencies.foundation.openOperation;
    const scope=await original();let cohorts=0,legacy=0,reconciles=0;
    dependencies.foundation.openOperation=async()=>{legacy++;return scope;};
    const op=new PersonalTodayOperation({...dependencies,atomicSaveCandidate:{
      async useForOwner(input){cohorts++;assert.equal(input.ownerId,"user-1");assert.equal(input.trustedNoorSessionId,"session-1");return selected;},
      async reconcile(input){reconciles++;return {status:200 as const,value:await input.evaluate(scope),scope};},
    }});
    const server=createRouteAccessHttpServer({async execute(){return {kind:"authentication-required" as const,appKey:"noor-personal",pathname:"/personal"};}},{personalToday:op});
    await server.listen({host:"127.0.0.1",port:0});
    let result:any;
    try{const addr=server.address();assert.ok(addr&&typeof addr!=="string");
      const r=await fetch(`http://127.0.0.1:${addr.port}${PERSONAL_TODAY_HTTP_PATH}`,{method:"POST",headers:{"Content-Type":"application/json",Cookie:"noor_session=session-1"},body:"{}"});
      assert.equal(r.status,200);assert.equal(r.headers.get("X-Noor-Atomic-Save"),selected?"r386":null);
      assert.equal(cohorts,1);assert.equal(legacy,selected?0:1);assert.equal(reconciles,selected?1:0);
      result={status:r.status,body:await r.json()};
    }finally{await server.close();}

    assert.equal(
      result.status,
      200,
    );
    assert.deepEqual(
      (({workspace,...dashboard})=>dashboard)(result.body as any),
      {
        personalDay,
        islamicContext: context,
        location: {name:"Riyadh",revisionId:"location-1",latitude:24.7,longitude:46.7,timeZone:"Asia/Riyadh"},
        nextPrayer: {
          name: "Dhuhr",
          at: "2026-08-22T12:00:00.000Z",
          secondsRemaining: 10_800,
        },
        tasks: [],
        habits: [],
        automationPending: 0,
      },
    );
    const workspace=(result.body as any).workspace;
    assert.deepEqual(workspace.definitions,[]);
    assert.equal(workspace.finance.userId,"user-1");
    assert.equal(workspace.insights.periods.week.scheduled,0);
  },
);
