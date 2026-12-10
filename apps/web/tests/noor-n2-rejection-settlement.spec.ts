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
    tasks: [{ id: "e1", definitionId: "d1", kind: "Task", title: "تمرين", status: "Planned" }],
    habits: [{ id: "e2", definitionId: "d2", kind: "Habit", title: "المشي", status: "Pending" }],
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



for(const status of [403,409])test(`N2 first definitive rejection ${status} removes only rejected receipt and allows explicit new intent`,{timeout:20000},async()=>{
 const t=installDom(),root=createRoot(t.container);const requests:{id:string;body:string;resolve:(r:Response)=>void}[]=[];
 const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
 const button=(label:string)=>Array.from(t.container.querySelectorAll<HTMLButtonElement>("button")).find(b=>b.textContent===label);
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 const reply=(completed:boolean)=>new Response(JSON.stringify({workspace:w.workspace,executions:[...today.today.tasks,...today.today.habits.map(e=>({...e,status:completed?"Completed":"Pending"}))],personalDayId:"day",materializationRequired:false}),{status:200,headers});
 globalThis.fetch=async(url,init)=>{
  if(String(url)==="/api/noor/personal/command")return new Promise<Response>(resolve=>requests.push({id:new Headers(init?.headers).get("X-Noor-Request-Id")!,body:String(init?.body),resolve}));
  if(String(url)==="/api/noor/personal/today")return new Response(JSON.stringify({...today.today,workspace:w.workspace}),{status:200,headers});
  return new Response('{}',{status:503});
 };
 const waitAsync=async(predicate:()=>Promise<boolean>,label:string)=>{const deadline=Date.now()+7000;while(Date.now()<deadline){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail(label);};
 try{
  await fetchNoorPersonalToday();await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before new saves");
  await act(async()=>checkbox().click());await waitAsync(async()=>requests.length===1&&(await entries()).length===1,"initial durable command missing");
  await act(async()=>requests[0]!.resolve(new Response(null,{status})));
  await waitAsync(async()=>(await entries()).length===0&&!!button("إعادة المحاولة"),"definitive rejection must settle original outbox");
  assert.equal(button("تحقق من إيصال الحفظ"),undefined);assert.equal(requests.length,1);assert.match(t.container.textContent??"",/رفض الخادم الحفظ/);
  await act(async()=>button("إعادة المحاولة")!.click());await waitAsync(async()=>requests.length===2,"explicit retry missing");
  assert.notEqual(requests[1]!.id,requests[0]!.id);assert.equal(requests[1]!.body,requests[0]!.body);
  await act(async()=>requests[1]!.resolve(reply(true)));await waitAsync(async()=>(await entries()).length===0&&!button("إعادة المحاولة"),"confirmed replacement must settle");
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
for(const status of [403,409])test(`N2 rejection ${status} after earlier ambiguity never discards original receipt`,{timeout:20000},async()=>{
 const t=installDom(),root=createRoot(t.container);const requests:{id:string;body:string;resolve:(r:Response)=>void}[]=[],checks:{id:string;body:string}[]=[];let committed=false;
 const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
 const button=(label:string)=>Array.from(t.container.querySelectorAll<HTMLButtonElement>("button")).find(b=>b.textContent===label);
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 globalThis.fetch=async(url,init)=>{
  const id=new Headers(init?.headers).get("X-Noor-Request-Id")!,body=String(init?.body);
  if(String(url)==="/api/noor/personal/command")return new Promise<Response>(resolve=>requests.push({id,body,resolve}));
  if(String(url)==="/api/noor/personal/command-receipt"){checks.push({id,body});return new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}});}
  if(String(url)==="/api/noor/personal/today")return new Response(JSON.stringify({...today.today,habits:today.today.habits.map(h=>({...h,status:committed?"Completed":"Pending"})),workspace:w.workspace}),{status:200,headers});
  return new Response('{}',{status:503});
 };
 const waitAsync=async(predicate:()=>Promise<boolean>,label:string)=>{const deadline=Date.now()+7000;while(Date.now()<deadline){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail(label);};
 try{
  await fetchNoorPersonalToday();await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before new saves");
  await act(async()=>checkbox().click());await waitAsync(async()=>requests.length===1,"initial command missing");committed=true;
  await act(async()=>requests[0]!.resolve(new Response(null,{status:503})));await waitAsync(async()=>!!button("إعادة المحاولة")&&(await entries()).length===1,"ambiguous command missing");
  await act(async()=>button("إعادة المحاولة")!.click());await waitAsync(async()=>requests.length===2,"explicit retry missing");
  assert.equal(requests[0]!.id,requests[1]!.id);assert.equal(requests[0]!.body,requests[1]!.body);
  await act(async()=>requests[1]!.resolve(new Response(null,{status})));
  await waitAsync(async()=>!!button("تحقق من إيصال الحفظ")&&!button("تحقق من إيصال الحفظ")!.disabled&&(await entries()).length===1,"prior ambiguous receipt lost after rejection");
  assert.equal((await entries())[0]!.requestId,requests[0]!.id);
  await act(async()=>button("تحقق من إيصال الحفظ")!.click());await waitAsync(async()=>(await entries()).length===0&&!button("إعادة المحاولة"),"verified old receipt must settle");
  assert.deepEqual(checks,[{id:requests[0]!.id,body:requests[0]!.body}]);assert.equal(requests.length,2);assert.equal(checkbox().checked,true);
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
test("N2 explicit verification settles predecessor without sending latest cancel",{timeout:20000},async()=>{
 const t=installDom(),root=createRoot(t.container);const requests:{id:string;body:string;resolve:(r:Response)=>void}[]=[],checks:{id:string;body:string}[]=[];let committed=false;
 const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
 const button=(label:string)=>Array.from(t.container.querySelectorAll<HTMLButtonElement>("button")).find(b=>b.textContent===label);
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 globalThis.fetch=async(url,init)=>{
  const id=new Headers(init?.headers).get("X-Noor-Request-Id")!,body=String(init?.body);
  if(String(url)==="/api/noor/personal/command")return new Promise<Response>(resolve=>requests.push({id,body,resolve}));
  if(String(url)==="/api/noor/personal/command-receipt"){checks.push({id,body});return new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}});}
  if(String(url)==="/api/noor/personal/today")return new Response(JSON.stringify({...today.today,habits:today.today.habits.map(h=>({...h,status:committed?"Completed":"Pending"})),workspace:w.workspace}),{status:200,headers});
  return new Response('{}',{status:503});
 };
 const waitAsync=async(predicate:()=>Promise<boolean>,label:string)=>{const deadline=Date.now()+7000;while(Date.now()<deadline){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail(label);};
 try{
  await fetchNoorPersonalToday();await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before new saves");
  await act(async()=>checkbox().click());await act(async()=>checkbox().click());await waitAsync(async()=>requests.length===1,"predecessor must dispatch alone");committed=true;
  await act(async()=>requests[0]!.resolve(new Response(null,{status:503})));await waitAsync(async()=>!!button("تحقق من إيصال الحفظ")&&!button("تحقق من إيصال الحفظ")!.disabled&&(await entries()).length===1,"predecessor verification unavailable");
  await act(async()=>button("تحقق من إيصال الحفظ")!.click());await waitAsync(async()=>(await entries()).length===0&&!!button("إعادة المحاولة")&&!button("تحقق من إيصال الحفظ"),"predecessor must settle and preserve latest choice");
  assert.equal(requests.length,1);assert.deepEqual(checks,[{id:requests[0]!.id,body:requests[0]!.body}]);assert.match(t.container.textContent??"",/آخر اختيار لم يُرسل بعد/);
  await act(async()=>button("إعادة المحاولة")!.click());await waitAsync(async()=>requests.length===2,"latest explicit choice missing");assert.notEqual(requests[1]!.id,requests[0]!.id);assert.equal(JSON.parse(requests[1]!.body).completed,false);
  await act(async()=>requests[1]!.resolve(new Response(JSON.stringify({workspace:w.workspace,executions:[...today.today.tasks,...today.today.habits],personalDayId:"day",materializationRequired:false}),{status:200,headers})));
  await waitAsync(async()=>(await entries()).length===0&&!button("إعادة المحاولة"),"latest choice must settle");assert.equal(checkbox().checked,false);
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
