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
   const command=JSON.parse(body);
   assert.equal(command.expectedStatus,"Pending");
   assert.equal(command.expectedVersion,1);
   assert.equal(command.expectedPersonalDayId,"day");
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
  await waitAsync(async()=>writes.length===5&&(await entries()).length===1&&!!verify(),"five saves must continue; only ambiguous third stays encrypted").catch(async e=>{throw Error(JSON.stringify({writes:writes.length,entries:(await entries()).map(x=>x.queue?.state),checks:checks.length,verify:!!verify()}),{cause:e});});
  assert.equal(commits.size,5);assert.equal((await entries())[0]!.requestId,writes[2]!.id);
  await waitForCondition(()=>checks.length>=1,"the restored queue checks the original receipt automatically",8000);
  assert.equal((await entries()).length,1,"lagging projection must retain the entry");
  projectionCaughtUp=true;
  await waitAsync(async()=>!!verify()&&!verify()!.disabled,"explicit receipt verification becomes available");
  await act(async()=>verify()!.click());
  await waitAsync(async()=>(await entries()).length===0&&!verify(),"matching projection and receipt clear the original entry");
  assert.equal(writes.length,5);assert.equal(commits.size,5);
  assert.ok(checks.every(check=>check.id===writes[2]!.id&&check.body===writes[2]!.body));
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

test("N2 accepts five cancellations while the first cancellation awaits HTTP",{timeout:20000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
 const habits=Array.from({length:5},(_,i)=>({...today.today.habits[0]!,id:'cancel-'+i,definitionId:'d-cancel-'+i,title:'إلغاء '+i,status:'Completed'}));
 const definitions=habits.map(item=>({...workspace.workspace.definitions[1]!,id:item.definitionId,title:item.title}));
 const w={...workspace,workspace:{...workspace.workspace,definitions,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
 const completed=new Set(habits.map(item=>item.id)),calls=new Set<string>();
 const projected=()=>habits.map(item=>({...item,status:completed.has(item.id)?"Completed":"Pending"}));
 const snapshot=()=>({...today.today,tasks:[],habits:projected(),workspace:w.workspace});
 let release!:()=>void;
 const first=new Promise<void>(resolve=>{release=resolve;});
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 globalThis.fetch=async(url,init)=>{
  const path=String(url);
  if(path==="/api/noor/personal/command"){
   const id=new Headers(init?.headers).get("X-Noor-Request-Id")!;
   const cmd=JSON.parse(String(init?.body));
   assert.ok(id&&!calls.has(id));assert.equal(cmd.completed,false);
   assert.equal(cmd.expectedStatus,"Completed");
   assert.equal(cmd.expectedVersion,1);
   assert.equal(cmd.expectedPersonalDayId,"day");
   calls.add(id);
   if(calls.size===1)await first;
   completed.delete(cmd.executionId);
   return new Response(JSON.stringify({workspace:w.workspace,executions:projected(),personalDayId:"day",materializationRequired:false}),{status:200,headers});
  }
  if(path==="/api/noor/personal/today")return new Response(JSON.stringify(snapshot()),{status:200,headers});
  if(path==="/api/noor/personal/workspace")return new Response(JSON.stringify(w.workspace),{status:200,headers});
  return new Response(null,{status:404});
 };
 const entries=()=>listNoorDurableOutboxEntries("user",t.indexedDB);
 try{
  await fetchNoorPersonalToday();
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:{kind:"success",today:snapshot()},initialWorkspace:w})));
  await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"queue hydration");
  const button=(title:string)=>t.container.querySelector<HTMLInputElement>(`[aria-label="إتمام عادة ${title} اليوم"]`)!;
  await act(async()=>button(habits[0]!.title).click());
  await waitForCondition(()=>calls.size===1,"first write held open");
  await act(async()=>{for(const item of habits.slice(1)){assert.equal(button(item.title).disabled,false);button(item.title).click();}});
  const deadline=Date.now()+4000;
  while((await entries()).length<5&&Date.now()<deadline)await new Promise(r=>setTimeout(r,10));
  assert.equal((await entries()).length,5);
  assert.equal(calls.size,1);
  await act(async()=>{release();});
  await waitForCondition(()=>calls.size===5&&completed.size===0,"every queued cancellation reaches the server once",9000);
 }finally{release();await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

test("N2 first conditional conflict waits for a new user choice before reading again", {timeout:12000}, async () => {
  const t=installDom(),root=createRoot(t.container);
  Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
  const w={...workspace,workspace:{...workspace.workspace,finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
  const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
  const calls:string[]=[],ids:string[]=[],versions:number[]=[];
  let version=1, completed=false;
  const snapshot=()=>({...today.today,habits:today.today.habits.map(h=>({...h,version,status:completed?"Completed":"Pending"})),workspace:w.workspace});
  globalThis.fetch=async(url,init)=>{
    const path=String(url);
    if(path==="/api/noor/personal/today"){
      calls.push("today");
      return new Response(JSON.stringify(snapshot()),{status:200,headers});
    }
    if(path==="/api/noor/personal/command"){
      calls.push("command");
      const command=JSON.parse(String(init?.body));
      versions.push(command.expectedVersion);
      ids.push(new Headers(init?.headers).get("X-Noor-Request-Id")!);
      version++;
      if(ids.length===1)return new Response(null,{status:409,headers});
      completed=command.completed;
      return new Response(null,{status:204,headers});
    }
    if(path==="/api/noor/personal/command-receipt")calls.push("receipt");
    return new Response(null,{status:404});
  };
  const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
  try{
    await fetchNoorPersonalToday();
    await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:{kind:"success",today:snapshot()},initialWorkspace:w})));
    await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"queue hydration");
    calls.length=0;
    await act(async()=>checkbox().click());
    await waitForCondition(()=>Boolean(t.container.textContent?.includes("رفض الخادم الحفظ بسبب تعارض")),"conflict is visible");
    assert.equal((await listNoorDurableOutboxEntries("user",t.indexedDB)).length,0);
    assert.deepEqual(calls,["today","command"]);
    await act(async()=>checkbox().click());
    await waitForCondition(()=>completed&&checkbox().checked&&calls.length===5,"explicit retry reads and commits once");
    assert.deepEqual(calls,["today","command","today","command","today"]);
    assert.deepEqual(versions,[1,2]);
    assert.ok(ids[0]&&ids[1]&&ids[0]!==ids[1]);
  }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

test("N2 confirmed 200 saves a read while the next command still checks the session", {timeout:12000}, async () => {
  const t=installDom(),root=createRoot(t.container);
  Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"visible"});
  const second={...today.today.habits[0]!,id:"second",definitionId:"second-definition",title:"عادة أخرى"};
  const habits=[...today.today.habits,second];
  const w={...workspace,workspace:{...workspace.workspace,
    definitions:[...workspace.workspace.definitions,{...workspace.workspace.definitions[1]!,id:second.definitionId,title:second.title}],
    finance:{userId:"user",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]}}};
  const snapshot={...today.today,habits,workspace:w.workspace};
  const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
  const calls:string[]=[];
  let expire=false;
  globalThis.fetch=async(url)=>{
    const path=String(url);
    if(path==="/api/noor/personal/today"){
      calls.push("today");
      return expire?new Response(null,{status:401}):new Response(JSON.stringify(snapshot),{headers});
    }
    if(path==="/api/noor/personal/command"){
      calls.push("command");
      return new Response(JSON.stringify({workspace:w.workspace,personalDayId:"day",materializationRequired:false,
        executions:[...today.today.tasks,...habits.map((item,i)=>i===0?{...item,status:"Completed",version:2}:item)]}),{headers});
    }
    return new Response(null,{status:404});
  };
  const checkbox=(title:string)=>t.container.querySelector<HTMLInputElement>(`[aria-label="إتمام عادة ${title} اليوم"]`)!;
  try{
    await fetchNoorPersonalToday();
    await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:{kind:"success",today:snapshot},initialWorkspace:w})));
    await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"queue hydration");
    calls.length=0;
    await act(async()=>checkbox(habits[0]!.title).click());
    await waitForCondition(()=>checkbox(habits[0]!.title).checked&&calls.length===2,"confirmed projection from the save");
    const deadline=Date.now()+3000;
    while((await listNoorDurableOutboxEntries("user",t.indexedDB)).length&&Date.now()<deadline)await new Promise(r=>setTimeout(r,5));
    assert.equal((await listNoorDurableOutboxEntries("user",t.indexedDB)).length,0);
    assert.deepEqual(calls,["today","command"]);
    expire=true;
    await act(async()=>checkbox(second.title).click());
    await waitForCondition(()=>!!t.container.querySelector('[data-testid="n7-access-blocked"]'),"session check fences the next save");
    assert.deepEqual(calls,["today","command","today"]);
    assert.equal((await listNoorDurableOutboxEntries("user",t.indexedDB))[0]?.queue?.state,"queued");
  }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});
