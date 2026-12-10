import { webcrypto } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { IDBFactory } from "fake-indexeddb";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { NoorPersonalApplicationView } from "../src/noor-personal-application-view.js";
import { fetchNoorPersonalToday } from "../src/noor-personal-today-client.js";
import { listNoorDurableOutboxEntries, putNoorDurableOutboxEntry, validateNoorDurableOutboxEntry } from "../src/noor-personal-durable-outbox-r410.js";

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
    nextPrayer: { name: "Fajr", at: new Date(Date.now()+86_400_000).toISOString(), secondsRemaining: 86_400 },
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


test("N2 five independent commits: lost third ACK, lagging projection, then read-only settlement",{timeout:30000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const extra=Array.from({length:4},(_,i)=>({...today.today.habits[0]!,id:`e${i+3}`,definitionId:`d${i+3}`,title:`عادة تحقق ${i+1}`}));
 const habits=[...today.today.habits,...extra];const third=habits[2]!;
 const data={...today,today:{...today.today,habits}};
 const w={...workspace,workspace:{...workspace.workspace,definitions:[...workspace.workspace.definitions,...extra.map(item=>({...workspace.workspace.definitions[1]!,id:item.definitionId,title:item.title}))],finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const writes:{id:string;body:string}[]=[],checks:{id:string;body:string}[]=[];const commits=new Map<string,string>();const completed=new Set<string>();let projectionCaughtUp=false,todayReads=0;
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const execution=()=>habits.map(item=>({...item,status:completed.has(item.id)&&(item.id!==third.id||projectionCaughtUp)?"Completed":"Pending"}));
 globalThis.fetch=async(url,init)=>{
  const path=String(url),id=new Headers(init?.headers).get("X-Noor-Request-Id")??"",body=String(init?.body);
  if(path==="/api/noor/personal/command"){
   assert.ok(id);assert.ok(!commits.has(id),"must not replay a save");writes.push({id,body});commits.set(id,body);completed.add(JSON.parse(body).executionId);
   if(writes.length===3)throw Error("synthetic transport loses ACK after fixture commit");
   return new Response(JSON.stringify({workspace:w.workspace,executions:[...data.today.tasks,...execution()],personalDayId:"day",materializationRequired:false}),{status:200,headers});
  }
  if(path==="/api/noor/personal/command-receipt"){
   checks.push({id,body});assert.equal(id,writes[2]?.id);assert.equal(body,writes[2]?.body);assert.equal(commits.get(id),body);
   return new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}});
  }
  if(path==="/api/noor/personal/today") {todayReads++;return new Response(JSON.stringify({...data.today,habits:execution(),workspace:w.workspace}),{status:200,headers});}
  if(path==="/api/noor/personal/workspace")return new Response(JSON.stringify(w.workspace),{status:200,headers});
  return new Response(JSON.stringify({current:{temperature_2m:29.4}}),{status:200,headers:{"content-type":"application/json"}});
 };
 const checkbox=(title:string)=>t.container.querySelector<HTMLInputElement>(`[aria-label="إتمام عادة ${title} اليوم"]`)!;
 const waitAsync=async(predicate:()=>Promise<boolean>,label:string)=>{const deadline=Date.now()+8000;while(Date.now()<deadline){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail(label);};
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 const verify=()=>Array.from(t.container.querySelectorAll<HTMLButtonElement>("button")).find(b=>b.textContent==="تحقق من إيصال الحفظ");
 try{
  await fetchNoorPersonalToday();
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:data,initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"empty outbox hydration before new saves");
  await act(async()=>{for(const item of habits){assert.ok(checkbox(item.title));checkbox(item.title).click();}});
  await waitAsync(async()=>writes.length===5&&(await entries()).length===1&&!!verify(),"five saves must continue; only ambiguous third stays encrypted");
  assert.equal(commits.size,5);assert.equal((await entries())[0]!.requestId,writes[2]!.id);
  const before=todayReads;
  await act(async()=>window.dispatchEvent(new window.Event("online")));
  await waitForCondition(()=>checks.length===1&&todayReads>before,"reconnect should read the original receipt and refresh projection",8000)
   .catch(error=>{throw Error(`checks=${checks.length}, projectionReads=${todayReads-before}`,{cause:error});});
  assert.equal((await entries()).length,1,"lagging projection must retain the entry");assert.equal(writes.length,5);
  projectionCaughtUp=true;
  await waitAsync(async()=>!!verify()&&!verify()!.disabled,"explicit receipt verification becomes available");
  await act(async()=>verify()!.click());
  await waitAsync(async()=>checks.length===2&&(await entries()).length===0&&!verify(),"matching projection and receipt must clear only the original entry");
  assert.equal(writes.length,5);assert.equal(commits.size,5);assert.deepEqual(checks,[writes[2],writes[2]]);
  assert.ok(todayReads-before<=2,"one projection read per reconciliation cycle");
  assert.equal(t.container.querySelector('[data-testid="r410-durable-recovery-review"]'),null);
  console.log("N2_FIXTURE_COUNTS writes=5 commits=5 checks=2 replay=0 receiptBodyBytes="+checks.reduce((n,x)=>n+Buffer.byteLength(x.body),0)+" projectionReads="+(todayReads-before));
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

test("N2 persisted-only receipts: historical match, missing receipt, reload and no replay",{timeout:30000},async()=>{
 const t=installDom();let root=createRoot(t.container),mounted=true;
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]},statistics:{currentDate:"2026-10-24",rows:[{id:"old-execution",definitionId:"d1",title:"historical",kind:"Task",date:"2026-10-23",weight:1,status:"Completed",amount:0,unit:""}]}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const originals=new Map<string,string>();const checks:string[]=[];let writes=0,allowLast=false,todayReads=0;
 const snapshot=()=>({...today.today,tasks:today.today.tasks.map(item=>({...item,status:"Completed"})),habits:today.today.habits.map(item=>({...item,status:allowLast?"Completed":"Pending"})),workspace:w.workspace});
 const seed=async(owner:string,executionId:string,index:number)=>{
  const command={type:"set-execution-completed" as const,executionId,completed:true};
  const id="client-12345678-1234-4234-8234-"+String(index).padStart(12,"0"),body=JSON.stringify(command);
  await putNoorDurableOutboxEntry(validateNoorDurableOutboxEntry(owner,{requestId:id,body,requiresAtomic:true},command,id,"2026-10-23T12:00:00Z"),t.indexedDB);
  if(owner==="user")originals.set(id,body);return id;
 };
 const waitAsync=async(predicate:()=>Promise<boolean>,label:string)=>{const deadline=Date.now()+10000;while(Date.now()<deadline){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}assert.fail(label);};
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 try{
  const live=await seed("user","e1",1),old=await seed("user","old-execution",2),pending=await seed("user","e2",3);
  await seed("other-owner","e2",4);
  globalThis.fetch=async(url,init)=>{
   const path=String(url),id=new Headers(init?.headers).get("X-Noor-Request-Id")??"";
   if(path==="/api/noor/personal/command"){writes++;throw Error("replay forbidden");}
   if(path==="/api/noor/personal/command-receipt"){
    assert.equal(String(init?.body),originals.get(id));checks.push(id);
    return id===pending&&!allowLast?new Response(null,{status:503}):new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}});
   }
   if(path==="/api/noor/personal/today"){todayReads++;return new Response(JSON.stringify(snapshot()),{status:200,headers});}
   if(path==="/api/noor/personal/workspace")return new Response(JSON.stringify(w.workspace),{status:200,headers});
   return new Response(JSON.stringify({current:{temperature_2m:29.4}}),{status:200,headers:{"content-type":"application/json"}});
  };
  await fetchNoorPersonalToday();const firstReads=todayReads;
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:{kind:"success",today:snapshot()},initialWorkspace:w})));
  await waitAsync(async()=>checks.length===3&&(await entries()).length===1,"hydrate, verify and settle only two matching receipts");
  assert.deepEqual(new Set(checks),new Set([live,old,pending]));assert.equal((await entries())[0]!.requestId,pending);assert.equal(writes,0);
  assert.equal((await listNoorDurableOutboxEntries("other-owner",t.indexedDB)).length,1);
  assert.ok(todayReads-firstReads<=1,"one fresh projection per hydration cycle");
  await waitAsync(async()=>!!t.container.querySelector('[data-testid="n2-verify-persisted-receipts"]'),"retained entry has explicit read-only verification action");
  const verify=()=>t.container.querySelector<HTMLButtonElement>('[data-testid="n2-verify-persisted-receipts"]');
  await waitForCondition(()=>!!verify()&&!verify()!.disabled,"explicit receipt verification enabled");
  await act(async()=>verify()!.click());
  await waitAsync(async()=>checks.length===4&&!verify()!.disabled,"one explicit read-only recovery cycle");
  assert.equal(checks[3],pending);
  assert.equal(writes,0);
  await act(async()=>root.unmount());mounted=false;
  allowLast=true;root=createRoot(t.container);mounted=true;
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:{kind:"success",today:snapshot()},initialWorkspace:w})));
  await waitAsync(async()=>checks.length===5&&(await entries()).length===0&&!t.container.querySelector('[data-testid="r410-durable-recovery-review"]'),"second mount must clear the confirmed original");
  assert.equal(checks[4],pending);assert.equal(writes,0);
  assert.equal((await listNoorDurableOutboxEntries("other-owner",t.indexedDB)).length,1);
 }finally{if(mounted)await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

for (const pause of ["receipt", "projection"] as const) {
 test(`N2 account remount fences a pending ${pause}`, {timeout: 20000}, async () => {
  const t = installDom();
  const root = createRoot(t.container);
  Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
  const headers = {"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
  const ack = () => new Response(null,{status:204,headers:{"X-Noor-Receipt-Check":"r386"}});
  const snapshot = (owner:string) => ({
   ...today.today, personalDay:{...today.today.personalDay,userId:owner},
   habits:today.today.habits.map(item=>({...item,status:"Completed"})),
   workspace:{...workspace.workspace,finance:{userId:owner,currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}},
  });
  let owner = "user", armed = false, writes = 0;
  let release: ((response:Response)=>void)|undefined;
  const checks:string[] = [];
  const entry = async (account:string, index:number) => {
   const command = {type:"set-execution-completed",executionId:"e2",completed:true} as const;
   const requestId = `client-12345678-1234-4234-8234-${String(index).padStart(12,"0")}`;
   const value = validateNoorDurableOutboxEntry(account,{requestId,body:JSON.stringify(command),requiresAtomic:true},command,requestId);
   await putNoorDurableOutboxEntry(value,t.indexedDB);
   return value;
  };
  try {
   const previous = await entry("user",1);
   const current = await entry("other-owner",2);
   globalThis.fetch = async (url,init) => {
    const path=String(url);
    if(path==="/api/noor/personal/command"){writes++;return new Response(null,{status:503});}
    if(path==="/api/noor/personal/command-receipt"){
     const id=new Headers(init?.headers).get("X-Noor-Request-Id")!;
     checks.push(id);
     assert.equal(init?.body,id===previous.requestId?previous.body:current.body);
     if(id===previous.requestId&&pause==="receipt")return new Promise(resolve=>{release=resolve;});
     return id===previous.requestId?ack():new Response(null,{status:503});
    }
    if(path==="/api/noor/personal/today"){
     if(armed&&owner==="user"&&pause==="projection")return new Promise(resolve=>{release=resolve;});
     return Response.json(snapshot(owner),{headers});
    }
    return Response.json({current:{temperature_2m:29.4}});
   };
   const render = () => root.render(createElement(NoorPersonalApplicationView,{
    key:owner,initialResult:{kind:"success",today:snapshot(owner)},
    initialWorkspace:{kind:"success",workspace:snapshot(owner).workspace},
   }));
   await fetchNoorPersonalToday();
   armed=true;
   await act(async()=>render());
   await waitForCondition(()=>!!release&&checks.length===1,"old account must reach the held operation");
   owner="other-owner";
   await act(async()=>render());
   assert.equal(t.container.querySelector('[data-testid="r410-durable-recovery-review"]'),null);
   await waitForCondition(()=>checks.includes(current.requestId),"new account reads only its own entry");
   await act(async()=>release!(pause==="receipt"?ack():Response.json(snapshot("user"),{headers})));
   assert.deepEqual(checks,[previous.requestId,current.requestId]);
   assert.deepEqual(await listNoorDurableOutboxEntries("user",t.indexedDB),[previous]);
   assert.deepEqual(await listNoorDurableOutboxEntries("other-owner",t.indexedDB),[current]);
   assert.equal(writes,0);
  } finally {await act(async()=>root.unmount());t.restore();t.dom.window.close();}
 });
}

test("N2 delayed decryption fences both durable writes and supports a single explicit recovery read",{timeout:20000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const extra={...today.today.habits[0]!,id:"e3",definitionId:"d3",title:"عادة مستقلة"};
 const workspaceData={...workspace.workspace,
  definitions:[...workspace.workspace.definitions,{...workspace.workspace.definitions[1]!,id:"d3",title:extra.title}],
  finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}};
 const data={...today.today,habits:[...today.today.habits,extra],workspace:workspaceData};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const command={type:"set-execution-completed",executionId:"e2",completed:true} as const;
 const requestId="client-12345678-1234-4234-8234-000000000001";
 const original=validateNoorDurableOutboxEntry("user",{requestId,body:JSON.stringify(command),requiresAtomic:true},command,requestId);
 const writes:string[]=[];
 const checks:string[]=[];
 let failRead: (()=>void)|undefined, decryptions=0;
 const decrypt=webcrypto.subtle.decrypt.bind(webcrypto.subtle);
 Object.defineProperty(globalThis,"crypto",{configurable:true,value:{getRandomValues:webcrypto.getRandomValues.bind(webcrypto),subtle:{
  generateKey:webcrypto.subtle.generateKey.bind(webcrypto.subtle),
  encrypt:webcrypto.subtle.encrypt.bind(webcrypto.subtle),
  decrypt: (...args:Parameters<typeof decrypt>)=>{
   decryptions++;
   if(decryptions===1)return new Promise((_,reject)=>{failRead=()=>reject(Error("fixture storage failure"));});
   return decrypt(...args);
  },
 }}});
 const checkbox=(title:string)=>t.container.querySelector<HTMLInputElement>(`[aria-label="إتمام عادة ${title} اليوم"]`)!;
 const retry=()=>t.container.querySelector<HTMLButtonElement>('[data-testid="n2-retry-outbox-read"]');
 try {
  await putNoorDurableOutboxEntry(original,t.indexedDB);
  globalThis.fetch=async(url,init)=>{
   const id=new Headers(init?.headers).get("X-Noor-Request-Id")!;
   if(String(url)==="/api/noor/personal/command"){writes.push(id);return new Response(null,{status:503});}
   if(String(url)==="/api/noor/personal/command-receipt"){
    checks.push(id);assert.equal(init?.body,original.body);
    return new Response(null,{status:503});
   }
   if(String(url)==="/api/noor/personal/today")return Response.json(data,{headers});
   return Response.json({current:{temperature_2m:29.4}});
  };
  await fetchNoorPersonalToday();
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{
   initialResult:{kind:"success",today:data},initialWorkspace:{kind:"success",workspace:workspaceData},
  })));
  await waitForCondition(()=>!!failRead,"seeded entry must reach delayed decryption");
  await act(async()=>{checkbox("المشي").click();checkbox(extra.title).click();});
  assert.deepEqual(writes,[]);
  assert.equal(checkbox("المشي").checked,false);
  assert.equal(checkbox(extra.title).checked,false);
  await act(async()=>failRead!());
  await waitForCondition(()=>!!retry(),"failed hydration must expose retry");
  await act(async()=>checkbox("المشي").click());
  assert.equal(decryptions,1);
  assert.deepEqual(writes,[]);
  await act(async()=>{retry()!.click();retry()?.click();});
  await waitForCondition(()=>checks.length===1,"retry must check the exact original receipt");
  assert.equal(decryptions,2,"concurrent clicks start just one new local read");
  assert.deepEqual(checks,[requestId]);
  assert.deepEqual(await listNoorDurableOutboxEntries("user",t.indexedDB),[original]);
  assert.deepEqual(writes,[]);
 } finally {await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
