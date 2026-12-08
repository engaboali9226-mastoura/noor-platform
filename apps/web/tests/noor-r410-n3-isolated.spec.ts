import {fetchNoorPersonalToday} from "../src/noor-personal-today-client.js";
import assert from "node:assert/strict";
import test from "node:test";
import {JSDOM} from "jsdom";
import {IDBFactory} from "fake-indexeddb";
import {act,createElement} from "react";
import {createRoot} from "react-dom/client";
import {NoorPersonalApplicationView} from "../src/noor-personal-application-view.js";

function installDom(){
 const dom=new JSDOM('<!doctype html><html lang="ar" dir="rtl"><head></head><body><div id="root"></div></body></html>',{url:"https://noor.test/personal",runScripts:"outside-only"});
 Object.defineProperties(dom.window.HTMLElement.prototype,{
  attachEvent:{value:function(this:HTMLElement,event:string,listener:EventListener){this.addEventListener(event.replace(/^on/,""),listener);}},
  detachEvent:{value:function(this:HTMLElement,event:string,listener:EventListener){this.removeEventListener(event.replace(/^on/,""),listener);}},
 });
 const globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,Node:dom.window.Node,Element:dom.window.Element,HTMLElement:dom.window.HTMLElement,MutationObserver:dom.window.MutationObserver,getComputedStyle:dom.window.getComputedStyle.bind(dom.window),fetch:async()=>new Response(JSON.stringify({current:{temperature_2m:29.4}}),{status:200,headers:{"content-type":"application/json"}}),IS_REACT_ACT_ENVIRONMENT:true,indexedDB:new IDBFactory()};
 const previous=new Map<string,PropertyDescriptor|undefined>();
 for(const [key,value] of Object.entries(globals)){previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});}
 return {dom,container:dom.window.document.getElementById("root")!,restore(){for(const [key,descriptor] of previous){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}}};
}
async function waitForCondition(predicate:()=>boolean,label:string,timeoutMs=3000){const deadline=Date.now()+timeoutMs;while(!predicate()&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,5));assert.ok(predicate(),label);}
const futurePrayerAt=new Date(Date.now()+3_600_000).toISOString();
const today={kind:"success" as const,today:{personalDay:{id:"day",userId:"user",state:"Open",boundary:{localDate:"2026-10-24",timeZone:"Asia/Riyadh"}},islamicContext:{hijriDate:{day:13,month:5,year:1448},prayerTimes:{fajr:"2026-10-25T01:37:00.000Z",nextFajr:"2026-10-26T01:38:00.000Z",sunrise:"2026-10-25T02:54:00.000Z",dhuhr:"2026-10-25T08:38:00.000Z",asr:"2026-10-25T11:52:00.000Z",maghrib:"2026-10-25T14:20:00.000Z",isha:"2026-10-25T15:50:00.000Z"}},nextPrayer:{name:"Fajr",at:futurePrayerAt,secondsRemaining:3600},tasks:[{id:"e1",definitionId:"d1",kind:"Task",title:"تمرين",status:"Planned"}],habits:[{id:"e2",definitionId:"d2",kind:"Habit",title:"المشي",status:"Pending"}],automationPending:0}};
const workspace={kind:"success" as const,workspace:{definitions:[{id:"d1",kind:"Task",title:"تمرين",state:"Active",category:"الصحة والرياضة",schedule:{kind:"Weekdays",weekdays:[0,2,4]},effectiveFromDate:"2026-10-25",importance:"Important"},{id:"d2",kind:"Habit",title:"المشي",state:"Active",category:"الصحة والرياضة",schedule:{kind:"Daily"},effectiveFromDate:"2026-10-25",importance:"Supporting"}],insights:{currentStreakDays:2,bestStreakDays:4,periods:{week:{windowDays:7,scheduled:2,completed:0,completionRate:0,successfulDays:0},month:{windowDays:30,scheduled:2,completed:0,completionRate:0,successfulDays:0},quarter:{windowDays:90,scheduled:2,completed:0,completionRate:0,successfulDays:0},year:{windowDays:365,scheduled:2,completed:0,completionRate:0,successfulDays:0}}}}};

test("R410 isolated N3 latest cancel survives failed predecessor (atomic)",{timeout:20000},async()=>{
 const t=installDom(),root=createRoot(t.container);
 const requests:{command:any;id:string|null;resolve:(r:Response)=>void}[]=[];
 const checkbox=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
 const retry=()=>[...t.container.querySelectorAll<HTMLButtonElement>('.np-failed-save button')].find(b=>b.textContent==='إعادة المحاولة')!;
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const reply=(completed:boolean)=>new Response(JSON.stringify({workspace:workspace.workspace,executions:[...today.today.tasks,...today.today.habits.map(e=>({...e,status:completed?'Completed':'Pending'}))],personalDayId:'day',materializationRequired:false}),{status:200,headers});
 globalThis.fetch=async(url,init)=>{
  if(String(url).includes('/command'))return new Promise<Response>(resolve=>requests.push({command:JSON.parse(String(init?.body)),id:new Headers(init?.headers).get('X-Noor-Request-Id'),resolve}));
  if(String(url)==='/api/noor/personal/today')return new Response(JSON.stringify({...today.today,workspace:workspace.workspace}),{status:200,headers});
  return new Response('{}',{status:503});
 };
 try{
  await fetchNoorPersonalToday();
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:workspace})));
  act(()=>checkbox().click());
  act(()=>checkbox().click());
  await waitForCondition(()=>requests.length===1,"atomic write should dispatch after IndexedDB commit");
  assert.equal(checkbox().checked,false);assert.equal(requests.length,1);
  act(()=>requests[0]!.resolve(new Response('{}',{status:503})));await waitForCondition(()=>!!t.container.querySelector('.np-failed-save'),"uncertain save should render review state");
  assert.equal(requests.length,1,'do not automatically dispatch after an ambiguous save');
  assert.match(t.container.querySelector('[data-testid="n3-latest-choice"]')?.textContent??'',/إلغاء الإتمام/);
  act(()=>retry().click());
  await waitForCondition(()=>requests.length===2,"retry should dispatch after the same intent is persisted");
  assert.equal(requests.length,2);
  assert.ok(requests[0]!.id);assert.equal(requests[1]!.id,requests[0]!.id);
  assert.deepEqual(requests[1]!.command,requests[0]!.command);
  assert.equal(checkbox().checked,false,'old receipt must not flash checked');
  act(()=>requests[1]!.resolve(reply(true)));await waitForCondition(()=>!t.container.querySelector('.np-failed-save')&&check().checked,"confirmed retry should clear recovery state");
  await waitForCondition(()=>requests.length===3,"newer absolute choice should dispatch after its own durable write");
  assert.equal(requests.length,3);assert.notEqual(requests[2]!.id,requests[0]!.id);
  assert.equal(requests.at(-1)!.command.completed,false);
  act(()=>requests.at(-1)!.resolve(reply(false)));await waitForCondition(()=>!t.container.querySelector('.np-failed-save')&&!checkbox().checked,"latest cancel should settle after acknowledgement");
  assert.equal(checkbox().checked,false);assert.equal(t.container.querySelector('.np-failed-save'),null);
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

test("N3 new choice after lone uncertain atomic completion retains original receipt",{timeout:10000},async()=>{
 const t=installDom({indexedDB:true}),root=createRoot(t.container),requests:{command:any;id:string|null;resolve:(r:Response)=>void}[]=[];
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 const check=()=>t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]')!;
 const reply=(completed:boolean)=>new Response(JSON.stringify({workspace:workspace.workspace,executions:[...today.today.tasks,...today.today.habits.map(e=>({...e,status:completed?'Completed':'Pending'}))],personalDayId:'day',materializationRequired:false}),{status:200,headers});
 globalThis.fetch=async(url,init)=>{
   if(String(url).includes('/command'))return new Promise<Response>(resolve=>requests.push({command:JSON.parse(String(init?.body)),id:new Headers(init?.headers).get('X-Noor-Request-Id'),resolve}));
   if(String(url)==='/api/noor/personal/today')return new Response(JSON.stringify({...today.today,workspace:workspace.workspace}),{status:200,headers});
   return new Response('{}',{status:503});
 };
 try{
  await fetchNoorPersonalToday();
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult:today,initialWorkspace:workspace})));
  act(()=>check().click());
  await waitForCondition(()=>requests.length===1,"first atomic completion should dispatch after local persistence");
  act(()=>requests[0]!.resolve(new Response('{}',{status:503})));await waitForCondition(()=>!!t.container.querySelector('.np-failed-save'),"uncertain save should render review state");
  assert.equal(check().checked,false);assert.ok(requests[0]!.id);
  act(()=>check().click());assert.equal(requests.length,1);
  assert.match(t.container.querySelector('[data-testid="n3-latest-choice"]')?.textContent??'',/إتمام/);
  act(()=>[...t.container.querySelectorAll<HTMLButtonElement>('.np-failed-save button')].find(b=>b.textContent==='إعادة المحاولة')!.click());
  await waitForCondition(()=>requests.length===2,"atomic retry should dispatch after local persistence");
  assert.equal(requests.length,2);assert.equal(requests[1]!.id,requests[0]!.id);assert.deepEqual(requests[1]!.command,requests[0]!.command);
  act(()=>requests[1]!.resolve(reply(true)));await waitForCondition(()=>!t.container.querySelector('.np-failed-save')&&check().checked,"confirmed retry should clear recovery state");
  // The latest absolute value is already satisfied by the confirmed receipt.
  assert.equal(requests.length,2,'same intended value does not need a second write');
  assert.equal(check().checked,true);assert.equal(t.container.querySelector('.np-failed-save'),null);
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
},{timeout:10000});

test("N3 uncertain prayer receipt cannot be replaced by another choice",async()=>{
 const t=installDom({indexedDB:true}),root=createRoot(t.container),requests:{command:any;id:string|null;resolve:(r:Response)=>void}[]=[];
 const input={...workspace,workspace:{...workspace.workspace,definitions:[workspace.workspace.definitions[0]!,{...workspace.workspace.definitions[1]!,title:"صلاة الفجر"}]}};
 const initialResult={...today,today:{...today.today,islamicContext:{...today.today.islamicContext,prayerTimes:{...today.today.islamicContext.prayerTimes,fajr:new Date(Date.now()-60_000).toISOString()}}}};
 const headers={"content-type":"application/json","X-Noor-Atomic-Save":"r386"};
 globalThis.fetch=async(url,init)=>{
  if(String(url).includes('/command'))return new Promise<Response>(resolve=>requests.push({command:JSON.parse(String(init?.body)),id:new Headers(init?.headers).get('X-Noor-Request-Id'),resolve}));
  if(String(url).endsWith('/today'))return new Response(JSON.stringify({...initialResult.today,workspace:input.workspace}),{status:200,headers});
  return new Response('{}',{status:503});
 };
 const choice=()=>t.container.querySelector<HTMLButtonElement>('[role="checkbox"][aria-label="تسجيل أداء صلاة الفجر"]')!;
 const click=async(label:string,selector='.np-prayer-record-dialog button')=>{const b=[...document.querySelectorAll<HTMLButtonElement>(selector)].find(b=>b.textContent?.trim()===label);assert.ok(b,label);act(()=>b.click());};
 try{
  await fetchNoorPersonalToday();
  await act(async()=>root.render(createElement(NoorPersonalApplicationView,{initialResult,initialWorkspace:input})));
  await act(async()=>choice().click());await click('جماعة بعد وقتها بعذر');await click('حفظ الأداء');
  await waitForCondition(()=>requests.length===1,"prayer command should dispatch after local persistence");
  assert.equal(requests.length,1);assert.ok(requests[0]!.id);
  act(()=>requests[0]!.resolve(new Response('{}',{status:503})));await waitForCondition(()=>!!t.container.querySelector('.np-failed-save'),"uncertain save should render review state");
  await act(async()=>choice().click());await click('جماعة بعد وقتها بغير عذر');await click('حفظ الأداء');
  assert.equal(requests.length,1);assert.ok(t.container.querySelector('.np-failed-save'));
  await act(async()=>document.querySelector<HTMLButtonElement>('[aria-label="إغلاق تسجيل الصلاة"]')!.click());
  await click('إعادة المحاولة','.np-failed-save button');
  await waitForCondition(()=>requests.length===2,"prayer retry should dispatch after local persistence");
  assert.equal(requests.length,2);assert.equal(requests[1]!.id,requests[0]!.id);assert.deepEqual(requests[1]!.command,requests[0]!.command);
  const confirmed={...input.workspace,prayerHistoryR331:[{date:requests[0]!.command.localDate,records:[{key:'fajr',mode:'group',timing:'late',lateGroupExcuse:'excused',recordedAt:new Date().toISOString()}]}]};
  act(()=>requests[1]!.resolve(new Response(JSON.stringify({workspace:confirmed,executions:[...initialResult.today.tasks,...initialResult.today.habits.map(e=>({...e,status:'Completed'}))],personalDayId:'day',materializationRequired:false}),{status:200,headers})));await waitForCondition(()=>!t.container.querySelector('.np-failed-save'),"confirmed prayer receipt should clear recovery state");
  assert.equal(t.container.querySelector('.np-failed-save'),null);
 }finally{await act(async()=>root.unmount());t.restore();t.dom.window.close();}
});

