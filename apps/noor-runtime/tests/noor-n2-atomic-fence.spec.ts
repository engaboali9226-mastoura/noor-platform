import assert from "node:assert/strict";
import test from "node:test";

import {
  UserId,
} from "@worktracker/core";

import {
  PersonalControlOperation,
} from "../src/personal-control-operation.js";

function dependencies() {
  const state = {
    definitions: [] as any[],
    execution: [] as any[],
    outbox: [] as any[],
    initialized: [] as Array<{userId:string;city:string;method:string}>,
    allowInitialization: true,
  };

  const personalDay = {
    id: "day-1",
    userId: "user-1",
    boundary: {
      key: "day-key",
      localDate: "2026-10-24",
      startAt: "2026-10-24T01:37:00.000Z",
      endAt: "2026-10-25T01:37:00.000Z",
      calculatedFajrAt: "2026-10-24T01:37:00.000Z",
      nextCalculatedFajrAt: "2026-10-25T01:37:00.000Z",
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
    createdAt: "2026-10-24T02:00:00.000Z",
    updatedAt: "2026-10-24T02:00:00.000Z",
  } as const;

  const transaction = {
    findOpenPersonalDayContaining() {
      return personalDay;
    },
    findPersonalDayByKey() {
      return null;
    },
    savePersonalDay() {},
    findDailyIslamicContextByKey() {
      return null;
    },
    findDailyIslamicContextByPersonalDayId() {
      return null;
    },
    saveDailyIslamicContext() {},
    listDefinitions() {
      return state.definitions;
    },
    findDefinitionById(
      _userId: string,
      definitionId: string,
    ) {
      return state.definitions.find(
        value => value.id === definitionId,
      ) ?? null;
    },
    saveDefinition(value: any) {
      const index =
        state.definitions.findIndex(
          existing => existing.id === value.id,
        );

      if (index < 0) {
        state.definitions.push(
          structuredClone(value),
        );
      } else {
        state.definitions[index] =
          structuredClone(value);
      }
    },
    listDailyExecution() {
      return state.execution;
    },
    findDailyExecutionById(
      _userId: string,
      executionId: string,
    ) {
      return state.execution.find(
        value => value.id === executionId,
      ) ?? null;
    },
    saveDailyExecution(value: any) {
      const index =
        state.execution.findIndex(
          existing => existing.id === value.id,
        );

      if (index < 0) {
        state.execution.push(
          structuredClone(value),
        );
      } else {
        state.execution[index] =
          structuredClone(value);
      }
    },
    findOutboxByIdempotencyKey() {
      return null;
    },
    saveOutbox(value: any) {
      state.outbox.push(
        structuredClone(value),
      );
    },
    countPendingOutbox() {
      return state.outbox.length;
    },
  };

  const scope = {
    locations: {},
    prayerPolicies: {},
    transaction: {
      async runInTransaction(work: any) {
        return work(transaction);
      },
    },
    snapshot: {
      listDefinitions() {
        return structuredClone(
          state.definitions,
        );
      },
      listPersonalDays() {
        return [
          structuredClone(
            personalDay,
          ),
        ];
      },
      listDailyExecutionForUser() {
        return structuredClone(
          state.execution,
        );
      },
    },
  };

  let id = 0;

  return {
    state,
    value: {
      isRuntimeRunning:
        () => true,
      resolveSession: {
        async execute() {
          return {
            accountId: "account-1",
          };
        },
      },
      authorize: {
        async execute() {},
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
          return scope as never;
        },
        async initializePersonalProfile(userId:string,city:string,method:string){
          state.initialized.push({userId,city,method});
          return state.allowInitialization;
        },
      },
      clock: {
        now() {
          return "2026-10-24T12:00:00.000Z";
        },
      },
      idGenerator: {
        next(prefix: string) {
          id += 1;
          return `${prefix}-${id}`;
        },
      },
    },
  };
}

import {createRouteAccessHttpServer,PERSONAL_COMMAND_HTTP_PATH,PERSONAL_WORKSPACE_HTTP_PATH} from "../src/route-access-http-server.js";

// Use the actual operation and HTTP dispatcher; the authentication, cohort and
// foundation are fixture dependencies. No external DB, network or real accounts.
test("N2 atomic requirement follows trusted cohort; capability and legacy writes stay correct",{timeout:20000},async()=>{
 const f=dependencies();const scope=await f.value.foundation.openOperation();
 let selected=true,cohortCalls=0,atomicWrites=0,atomicInit=0,atomicReads=0,legacyReads=0;
 const owners:any[]=[];
 const op=new PersonalControlOperation({...f.value,foundation:{...f.value.foundation,async openOperation(){legacyReads++;return scope;}},atomicSaveCandidate:{
  async useForOwner(input){cohortCalls++;owners.push(input);return selected;},
  async openRead(){atomicReads++;return scope;},
  async run(){atomicWrites++;return {status:204 as const};},
  async initialize(){atomicInit++;return {status:204 as const};},
  async reconcile():Promise<never>{throw Error("Unexpected Today operation");},
 }});
 const requestId="client-12345678-1234-4234-8234-123456789abc";
 const command={type:"create-definition",kind:"Habit",title:"اختبار",category:"الصحة والرياضة",startDate:"2026-10-24",endDate:null,scheduleKind:"Daily",weekdays:[],importance:"Supporting"};
 const init={type:"initialize-personal-profile-r321",city:"riyadh",calculationMethod:"UmmAlQura"};
 const server=createRouteAccessHttpServer({async execute(){return {kind:"authentication-required" as const,appKey:"noor-personal",pathname:"/personal"};}},{personalControl:op});
 await server.listen({host:"127.0.0.1",port:0});
 try{
  const addr=server.address();assert.ok(addr&&typeof addr!=="string");
  const send=(path:string,body:unknown,atomic=false)=>fetch(`http://127.0.0.1:${addr.port}${path}`,{method:"POST",headers:{"Content-Type":"application/json",Cookie:"noor_session=session-1","X-Noor-Request-Id":requestId,...(atomic?{"X-Noor-Require-Atomic-Save":"r386"}:{})},body:JSON.stringify(body)});
  const read=async(expected:string|null)=>{const before=cohortCalls;const r=await send(PERSONAL_WORKSPACE_HTTP_PATH,{});assert.equal(r.status,200);assert.equal(r.headers.get("X-Noor-Atomic-Save"),expected);assert.equal(cohortCalls,before+1);};
  await read("r386");assert.equal(atomicReads,1);assert.equal(legacyReads,0);
  assert.equal((await send(PERSONAL_COMMAND_HTTP_PATH,command,true)).status,204);
  assert.equal((await send(PERSONAL_COMMAND_HTTP_PATH,init,true)).status,204);
  assert.equal(atomicWrites,1);assert.equal(atomicInit,1);
  selected=false;await read(null);assert.equal(legacyReads,1);
  const before=cohortCalls;
  assert.equal((await send(PERSONAL_COMMAND_HTTP_PATH,command,true)).status,503);
  assert.equal((await send(PERSONAL_COMMAND_HTTP_PATH,init,true)).status,503);
  assert.equal(cohortCalls,before+2);assert.equal(legacyReads,1);assert.equal(f.state.definitions.length,0);assert.equal(f.state.initialized.length,0);
  assert.equal(atomicWrites,1);assert.equal(atomicInit,1);
  assert.equal((await send(PERSONAL_COMMAND_HTTP_PATH,command)).status,200);
  assert.equal(f.state.definitions.length,1);
  assert.equal((await send(PERSONAL_COMMAND_HTTP_PATH,init)).status,204);
  assert.equal(f.state.initialized.length,1);
  assert.ok(owners.every(x=>x.ownerId==="user-1"&&x.trustedNoorSessionId==="session-1"));
  // The direct operation is also fail closed when no adapter is installed.
  const noCandidate=new PersonalControlOperation(f.value);
  assert.equal((await noCandidate.executeCommand({sessionId:"session-1",requestId,command,requireAtomic:"r386"})).status,503);
  assert.equal((await noCandidate.executeCommand({sessionId:"session-1",requestId,command:init,requireAtomic:"r386"})).status,503);
  assert.equal(f.state.definitions.length,1);assert.equal(f.state.initialized.length,1);
 }finally{await server.close();}
});
