import { webcrypto } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { IDBFactory } from "fake-indexeddb";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { NoorPersonalApplicationView } from "../src/noor-personal-application-view.js";
import { fetchNoorPersonalToday } from "../src/noor-personal-today-client.js";
import { listNoorDurableOutboxEntries } from "../src/noor-personal-durable-outbox-r410.js";

function installDom() {
  const dom = new JSDOM('<!doctype html><html lang="ar" dir="rtl"><head></head><body><div id="root"></div></body></html>', {
    url: "https://noor.test/personal",
    runScripts: "outside-only",
  });
  Object.defineProperties(dom.window.HTMLElement.prototype, {
    attachEvent: { value: function (this: HTMLElement, event: string, listener: EventListener) { this.addEventListener(event.replace(/^on/, ""), listener); } },
    detachEvent: { value: function (this: HTMLElement, event: string, listener: EventListener) { this.removeEventListener(event.replace(/^on/, ""), listener); } },
  });
  const indexedDB = new IDBFactory();
  const globals = {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    Node: dom.window.Node,
    Element: dom.window.Element,
    HTMLElement: dom.window.HTMLElement,
    MutationObserver: dom.window.MutationObserver,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    fetch: async () => new Response(JSON.stringify({ current: { temperature_2m: 29.4 } }), { status: 200, headers: { "content-type": "application/json" } }),
    IS_REACT_ACT_ENVIRONMENT: true,
    indexedDB,
    crypto: webcrypto as unknown as Crypto,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries(globals)) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  return {
    dom,
    container: dom.window.document.getElementById("root")!,
    indexedDB,
    restore() {
      for (const [key, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    },
  };
}

async function waitForCondition(predicate: () => boolean | Promise<boolean>, label: string, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (!(await predicate()) && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 5));
  assert.ok(await predicate(), label);
}

const today = {
  kind: "success" as const,
  today: {
    personalDay: { id: "day", userId: "user", state: "Open", boundary: { localDate: "2026-10-24", timeZone: "Asia/Riyadh" } },
    islamicContext: {
      hijriDate: { day: 13, month: 5, year: 1448 },
      prayerTimes: {
        fajr: "2026-10-25T01:37:00.000Z",
        nextFajr: "2026-10-26T01:38:00.000Z",
        sunrise: "2026-10-25T02:54:00.000Z",
        dhuhr: "2026-10-25T08:38:00.000Z",
        asr: "2026-10-25T11:52:00.000Z",
        maghrib: "2026-10-25T14:20:00.000Z",
        isha: "2026-10-25T15:50:00.000Z",
      },
    },
    nextPrayer: { name: "Fajr", at: "2026-10-25T02:37:00.000Z", secondsRemaining: 3600 },
    tasks: [{ id: "e1", userId: "user", personalDayId: "day", version: 1, definitionId: "d1", kind: "Task", title: "تمرين", status: "Planned" }],
    habits: [{ id: "e2", userId: "user", personalDayId: "day", version: 1, definitionId: "d2", kind: "Habit", title: "المشي", status: "Pending" }],
    automationPending: 0,
  },
};
const workspace = {
  kind: "success" as const,
  workspace: {
    definitions: [
      { id: "d1", kind: "Task", title: "تمرين", state: "Active", category: "الصحة والرياضة", schedule: { kind: "Weekdays", weekdays: [0, 2, 4] }, effectiveFromDate: "2026-10-25", importance: "Important" },
      { id: "d2", kind: "Habit", title: "المشي", state: "Active", category: "الصحة والرياضة", schedule: { kind: "Daily" }, effectiveFromDate: "2026-10-25", importance: "Supporting" },
    ],
    insights: {
      currentStreakDays: 2,
      bestStreakDays: 4,
      periods: {
        week: { windowDays: 7, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
        month: { windowDays: 30, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
        quarter: { windowDays: 90, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
        year: { windowDays: 365, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
      },
    },
  },
};



for(const status of [403,409] as const)test(`N2 first ${status} preserves session and receipt semantics`,{timeout:12000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]');
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 const writes:{id:string;body:string}[]=[];let completed=false;
 const execution=()=>today.today.habits.map(h=>({...h,version:writes.length+1,status:completed?"Completed":"Pending"}));
 globalThis.fetch=async(url,init)=>{
  const path=String(url);
  if(path==="/api/noor/personal/command"){
   writes.push({id:new Headers(init?.headers).get("X-Noor-Request-Id")!,body:String(init?.body)});
   if(writes.length===1)return new Response(null,{status});
   completed=true;
   return new Response(JSON.stringify({workspace:w.workspace,executions:[...today.today.tasks,...execution()],personalDayId:"day",materializationRequired:false}),{status:200,headers});
  }
  if(path==="/api/noor/personal/today")return new Response(JSON.stringify({...today.today,habits:execution(),workspace:w.workspace}),{status:200,headers});
  return new Response(null,{status:503});
 };
 try{
  await fetchNoorPersonalToday();await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before save");
  await act(async()=>checkbox()!.click());
  if(status===403){
   await waitForCondition(()=>!!t.container.querySelector('[data-testid="n7-access-blocked"]'),"403 must fence writes until sign-in");
   assert.equal(checkbox(),null);
   const [prior]=await entries();
   assert.equal(prior?.requestId,writes[0]?.id);
   assert.equal(prior?.body,writes[0]?.body);
   assert.equal(writes.length,1);
  }else{
   await waitForCondition(()=>Boolean(t.container.textContent?.includes("رفض الخادم الحفظ بسبب تعارض")),"409 must show conflict");
   assert.equal((await entries()).length,0);
   assert.equal(writes.length,1);
   await act(async()=>checkbox()!.click());
   await waitForCondition(()=>writes.length===2&&checkbox()?.checked===true,"explicit replacement");
   assert.notEqual(writes[0]!.id,writes[1]!.id);
   assert.deepEqual(writes.map(wire=>JSON.parse(wire.body).expectedVersion),[1,2]);
  }
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

test("N2 lost ACK retains the original bytes and a rapid successor waits for receipt proof",{timeout:15000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
 const verify=()=>Array.from(t.container.querySelectorAll<HTMLButtonElement>("button")).find(b=>b.textContent==="تحقق من إيصال الحفظ");
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 const writes:{id:string;body:string}[]=[],checks:typeof writes=[];
 let completed=false,version=1,allowReceipt=false;
 let release!:()=>void;
 const pending=new Promise<void>(resolve=>{release=resolve;});
 const execution=()=>today.today.habits.map(h=>({...h,version,status:completed?"Completed":"Pending"}));
 globalThis.fetch=async(url,init)=>{
  const path=String(url);
  const wire={id:new Headers(init?.headers).get("X-Noor-Request-Id")??"",body:String(init?.body)};
  if(path==="/api/noor/personal/command"){
   writes.push(wire);
   completed=JSON.parse(wire.body).completed;version++;
   if(writes.length===1){await pending;throw Error("lost ACK");}
   return new Response(JSON.stringify({workspace:w.workspace,executions:[...today.today.tasks,...execution()],personalDayId:"day",materializationRequired:false}),{status:200,headers});
  }
  if(path==="/api/noor/personal/command-receipt"){
   checks.push(wire);
   return allowReceipt?new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}}):new Response(null,{status:503});
  }
  if(path==="/api/noor/personal/today")return new Response(JSON.stringify({...today.today,habits:execution(),workspace:w.workspace}),{status:200,headers});
  return new Response(null,{status:503});
 };
 try{
  await fetchNoorPersonalToday();await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before save");
  await act(async()=>checkbox().click());
  await waitForCondition(()=>writes.length===1&&checkbox().checked,"predecessor sent");
  await act(async()=>checkbox().click());
  await waitForCondition(async()=>(await entries()).length===2,"rapid successor persisted before predecessor was confirmed");
  await act(async()=>release());
  await waitForCondition(()=>checks.length>0&&!!verify()&&!verify()!.disabled,"unconfirmed receipt remains available");
  assert.equal(writes.length,1);
  const prior=(await entries()).find(e=>e.requestId===writes[0]!.id);
  assert.equal(prior?.body,writes[0]!.body);
  assert.ok(checks.every(check=>check.id===writes[0]!.id&&check.body===writes[0]!.body));
  allowReceipt=true;
  await act(async()=>verify()!.click());
  await waitForCondition(()=>writes.length===2&&!checkbox().checked,"confirmed predecessor unblocks recorded successor");
  assert.notEqual(writes[1]!.id,writes[0]!.id);
  assert.equal(JSON.parse(writes[1]!.body).expectedVersion,2);
  assert.equal(JSON.parse(writes[1]!.body).completed,false);
 }finally{release();await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
