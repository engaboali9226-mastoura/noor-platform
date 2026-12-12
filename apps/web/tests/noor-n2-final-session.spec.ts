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

async function waitForCondition(predicate: () => boolean, label: string, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate() && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 5));
  assert.ok(predicate(), label);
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




// Final N2 gap coverage: actual mounted React view, synthetic HTTP, fake IndexedDB.
for(const mode of ["dirty","receipt-401","receipt-403","projection-401","projection-foreign-owner","late-receipt"] as const)
 test(`N2 final mounted receipt: ${mode}`,{timeout:25000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const second={...today.today.habits[0]!,id:"e3",definitionId:"d3",title:"عادة مستقلة"};
 const data={...today,today:{...today.today,habits:[...today.today.habits,second]}};
 const w={...workspace,workspace:{...workspace.workspace,definitions:[...workspace.workspace.definitions,{...workspace.workspace.definitions[1]!,id:second.definitionId,title:second.title}],finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const writes:{id:string;body:string}[]=[],checks:{id:string;body:string}[]=[];let reads=0,checkReady=false,lateResolve:((r:Response)=>void)|undefined;
 const completed=new Set<string>();const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const execution=()=>data.today.habits.map(h=>({...h,status:completed.has(h.id)?"Completed":"Pending"}));
 const ack=()=>new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}});
 globalThis.fetch=async(url,init)=>{
  const path=String(url),id=new Headers(init?.headers).get("X-Noor-Request-Id")??"",body=String(init?.body);
  if(path==="/api/noor/personal/command"){
   writes.push({id,body});completed.add(JSON.parse(body).executionId);
   if(writes.length===1)throw Error("synthetic ACK loss after commit");
   if(writes.length>2)throw Error("unexpected write");
   return new Response(JSON.stringify({workspace:w.workspace,executions:[...data.today.tasks,...execution()],personalDayId:"day",materializationRequired:false}),{status:200,headers});
  }
  if(path==="/api/noor/personal/command-receipt"){
   if(!checkReady)return new Response(null,{status:503});
   checks.push({id,body});
   if(mode==="receipt-401")return new Response(null,{status:401});
   if(mode==="receipt-403")return new Response(null,{status:403});
   if(mode==="late-receipt")return new Promise<Response>(resolve=>{lateResolve=resolve;});
   return ack();
  }
  if(path==="/api/noor/personal/today"){
   reads++;
   if(checks.length&&mode==="projection-401")return new Response(null,{status:401});
   const day=checks.length&&mode==="projection-foreign-owner"?{...data.today.personalDay,userId:"other-owner"}:data.today.personalDay;
   return new Response(JSON.stringify({...data.today,personalDay:day,habits:execution(),workspace:w.workspace}),{status:200,headers});
  }
  if(path==="/api/noor/personal/workspace")return new Response(JSON.stringify(w.workspace),{status:200,headers});
  return new Response(JSON.stringify({current:{temperature_2m:29.4}}),{status:200,headers:{"content-type":"application/json"}});
 };
 const button=(label:string)=>Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(b=>b.textContent===label);
 const verify=()=>button("تحقق من إيصال الحفظ");
 const checkbox=(title:string)=>t.container.querySelector<HTMLInputElement>(`[aria-label="إتمام عادة ${title} اليوم"]`)!;
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 const waitAsync=async(predicate:()=>Promise<boolean>,label:string)=>{const deadline=Date.now()+8000;while(Date.now()<deadline){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail(label);};
 try{
  await fetchNoorPersonalToday();await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:data,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before new saves");
  await act(async()=>checkbox("المشي").click());await waitAsync(async()=>writes.length===1&&(await entries()).length===1&&!!verify()&&!verify()!.disabled,"original ambiguous save missing");
  const before=reads;
  checkReady=true;
  if(mode==="dirty"){
   await act(async()=>t.container.querySelector<HTMLButtonElement>('[data-testid="r324-nav-plus"]')!.click());
   await act(async()=>button("إضافة عادة")!.click());
   const input=document.querySelector<HTMLInputElement>('#definition-title')!;assert.ok(input);
   const draft="N2 unsent draft sentinel";
   await act(async()=>{input.value=draft;input.dispatchEvent(new window.Event("input",{bubbles:true}));});
   await act(async()=>{verify()!.click();});
   await waitAsync(async()=>checks.length===1&&(await entries()).length===0&&!verify(),"receipt did not settle while editor was open");
   assert.equal(document.querySelector('#definition-title'),input,"editor was remounted");assert.equal(input.value,draft,"unsent title was lost");
   assert.ok(document.querySelector('[role="dialog"][aria-label="إضافة عادة"]'));assert.equal(reads-before,1);assert.equal(writes.length,1);
  }else if(mode==="late-receipt"){
   await act(async()=>verify()!.click());await waitAsync(async()=>checks.length===1&&!!lateResolve,"held receipt missing");
   await act(async()=>checkbox("عادة مستقلة").click());
   assert.equal(writes.length,1,"new writes wait while receipt verification owns the read lane");
   await act(async()=>{lateResolve!(ack());});
   await waitAsync(async()=>writes.length===2&&(await entries()).length===0&&checkbox("عادة مستقلة").checked,"independent write did not finish after receipt verification");
   assert.equal(reads-before,2,"receipt confirmation and the next dispatch each preflight once");
  }else{
   await act(async()=>verify()!.click());
   await waitAsync(async()=>!!t.container.querySelector('[data-testid="n7-access-blocked"]'),"explicit terminal access did not fence mounted view");
   assert.equal((await entries()).length,1);assert.equal((await entries())[0]!.requestId,writes[0]!.id);assert.equal(writes.length,1);assert.equal(checkbox("المشي"),null);
   assert.equal(reads-before,mode.startsWith("receipt-")?0:1);
  }
  assert.deepEqual(checks,[writes[0]]);
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
