import {isConditionalCompletion, type CompletionStatus} from "./noor-n2-completion-guard.js";

/** N2 candidate: a single bounded, read-only receipt cycle for mounted completions. */
export type Intent = Readonly<{requestId:string|null;body:string;requiresAtomic:boolean}>;
export type ReceiptCheck = 'acknowledged'|'session-required'|'forbidden'|'unconfirmed';
export type DailyCompletion = Readonly<{type:'set-execution-completed';executionId:string;completed:boolean;expectedStatus?:CompletionStatus;expectedVersion?:number;expectedPersonalDayId?:string}>;
export type HistoricalCompletion = Readonly<{type:'correct-historical-execution';executionId:string;localDate:string;expectedStatus:'Completed'|'Missed'|'Pending'|'Planned'|'InProgress';completed:boolean}>;
export type Completion = DailyCompletion | HistoricalCompletion;
const historicalStatuses = new Set(['Completed','Missed','Pending','Planned','InProgress']);
function validLocalDate(value:unknown):value is string{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/u.test(value))return false;
 const parsed=new Date(`${value}T00:00:00.000Z`);
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
function validCompletion(value:unknown):value is Completion{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const c=value as Record<string,unknown>;
 if(typeof c.executionId!=='string'||!c.executionId||c.executionId.length>256||typeof c.completed!=='boolean')return false;
 const keys=Object.keys(c).sort().join(',');
 if(c.type==='set-execution-completed')return keys==='completed,executionId,type'||isConditionalCompletion(c);
 return c.type==='correct-historical-execution'&&keys==='completed,executionId,expectedStatus,localDate,type'&&validLocalDate(c.localDate)&&typeof c.expectedStatus==='string'&&historicalStatuses.has(c.expectedStatus);
}
function sameTarget(a:Completion,b:Completion):boolean{
 return a.type===b.type&&a.executionId===b.executionId&&(a.type!=='correct-historical-execution'||(b.type==='correct-historical-execution'&&a.localDate===b.localDate));
}
function sameCompletion(a:Completion,b:Completion):boolean{
 return sameTarget(a,b)&&a.completed===b.completed&&a.expectedStatus===b.expectedStatus&&(a.type!=='set-execution-completed'||(b.type==='set-execution-completed'&&a.expectedVersion===b.expectedVersion&&a.expectedPersonalDayId===b.expectedPersonalDayId));
}
export type Candidate = Readonly<{owner:string;intent:Intent;command:Completion;entry:Readonly<{ownerId:string;entryId:string;requestId:string;body:string;queue?:Readonly<{state:string}>}>;latest?:Completion;latestHasBeforeSave?:boolean}>;
export type CheckResult = Readonly<{candidate:Candidate;outcome:ReceiptCheck}>;
const idPattern=/^client-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
export function eligibleReceipt(candidate:Candidate,owner:string):boolean{
 const {intent,entry,command,latest}=candidate;
 // Only claimed or legacy-ambiguous entries may have a server receipt.
 if(entry.queue&&entry.queue.state!=='possibly-dispatched')return false;
 if(!owner||candidate.owner!==owner||entry.ownerId!==owner||!intent.requiresAtomic||!intent.requestId||!idPattern.test(intent.requestId)||entry.entryId!==intent.requestId||entry.requestId!==intent.requestId||entry.body!==intent.body)return false;
 if(!validCompletion(command)||(latest&&(!validCompletion(latest)||!sameTarget(command,latest))))return false;
 try{const raw:unknown=JSON.parse(intent.body);return validCompletion(raw)&&sameCompletion(raw,command);}catch{return false;}
}
/** Create ONCE per actual reconnect cycle, never per resume retry or focus event. */
export function createReceiptCycle(owner:string,isCurrent:()=>boolean,inspect:(intent:Intent)=>Promise<ReceiptCheck>,options:Readonly<{afterRequestId?:string|null;onAttempt?:(candidate:Candidate)=>void}>={}){
 const attempted=new Set<string>();let running=false,terminal=false;
 return async (candidates:readonly Candidate[]):Promise<readonly CheckResult[]>=>{
  if(running||terminal||!isCurrent())return [];
  running=true;const results:CheckResult[]=[];
  try{
   // Duplicate IDs with different bodies are unsafe; exclude every variant.
   const groups=new Map<string,Candidate[]>();
   for(const c of candidates){if(!eligibleReceipt(c,owner))continue;const id=c.intent.requestId!;const group=groups.get(id)??[];group.push(c);groups.set(id,group);}
   const ordered=[...groups.entries()];
   const start=options.afterRequestId?ordered.findIndex(([id])=>id===options.afterRequestId)+1:0;
   for(const [id,group] of [...ordered.slice(start),...ordered.slice(0,start)]){
    if(attempted.size>=5||!isCurrent())break;
    const candidate=group[0]!;
    if(attempted.has(id)||group.some(c=>c.intent.body!==candidate.intent.body||!sameCompletion(c.command,candidate.command)||Boolean(c.latest)!==Boolean(candidate.latest)||(c.latest&&candidate.latest&&!sameCompletion(c.latest,candidate.latest))||c.latestHasBeforeSave!==candidate.latestHasBeforeSave))continue;
    attempted.add(id);options.onAttempt?.(candidate);
    let outcome:ReceiptCheck;try{outcome=await inspect(candidate.intent);}catch{outcome='unconfirmed';}
    if(!isCurrent()){terminal=true;return [];}
    results.push({candidate,outcome});
    if(outcome==='session-required'||outcome==='forbidden'){terminal=true;return [];}
   }
   return isCurrent()?results:[];
  }finally{running=false;}
 };
}
/** Use ONLY a fresh owner-matched snapshot read after this cycle, never a cached view. */
export function receiptDisposition(result:CheckResult,status:string|undefined,stillCurrent:boolean,kind?:string,localDate?:string):'retain'|'clear-confirmed'|'retain-latest-choice'{
 const {candidate,outcome}=result;
 const command=candidate.command;
 const historical=command.type==='correct-historical-execution';
 if(command.type==='correct-historical-execution'&&(localDate!==command.localDate||(kind!=='Task'&&kind!=='Habit')))return 'retain';
 const expected=candidate.command.completed?'Completed':historical?'Missed':kind==='Task'?'Planned':kind==='Habit'?'Pending':undefined;
 if(!stillCurrent||outcome!=='acknowledged'||expected===undefined||status!==expected)return 'retain';
 // Do not send or erase an independent successor intent or before-save hook.
 if(candidate.latest&&(candidate.latest.completed!==candidate.command.completed||candidate.latestHasBeforeSave))return 'retain-latest-choice';
 return 'clear-confirmed';
}

/** Reconstruct only a completion intent from an authenticated, decrypted v1 entry. */
export function persistedCompletionCandidate(entry:Candidate['entry'] & Readonly<{version:number;createdAt:string}>,owner:string):Candidate|null{
 if(entry.version!==1||!Number.isFinite(Date.parse(entry.createdAt)))return null;
 try{
  const command=JSON.parse(entry.body) as Completion;
  if(!command||typeof command.executionId!=='string'||!command.executionId||JSON.stringify(command)!==entry.body)return null;
  const candidate:Candidate={owner,entry,command,intent:{requestId:entry.requestId,body:entry.body,requiresAtomic:true}};
  return eligibleReceipt(candidate,owner)?candidate:null;
 }catch{return null;}
}
/** Select the exact canonical execution, never a recovery-bonus or an inferred match. */
export function persistedCompletionProjection(id:string,todayDate:string|null,today:readonly Readonly<{id:string;kind:string;status:string}>[],history:readonly Readonly<{id:string;kind:string;status:string;date:string;recoveryBonus?:boolean;nonAchievement?:boolean}>[]){
 const current=today.filter(row=>row.id===id);
 const past=todayDate?history.filter(row=>row.id===id&&row.date<todayDate&&!row.recoveryBonus&&!row.nonAchievement):[];
 const exact=[...current,...past];
 if(exact.length!==1)return undefined;
 const row=exact[0]!;
 return row.kind==='Task'||row.kind==='Habit'?{kind:row.kind,status:row.status}:undefined;
}

/** Historical correction requires an exact past canonical row, never today's row or a bonus. */
export function historicalCompletionProjection(command:HistoricalCompletion,todayDate:string|null,today:readonly Readonly<{id:string;kind:string;status:string}>[],history:readonly Readonly<{id:string;kind:string;status:string;date:string;recoveryBonus?:boolean;nonAchievement?:boolean}>[]){
 if(!validCompletion(command)||!validLocalDate(todayDate)||command.localDate>=todayDate||today.some(row=>row.id===command.executionId))return undefined;
 const exact=history.filter(row=>row.id===command.executionId&&!row.recoveryBonus&&!row.nonAchievement);
 if(exact.length!==1)return undefined;
 const row=exact[0]!;
 return row.date===command.localDate&&(row.kind==='Task'||row.kind==='Habit')?{kind:row.kind,status:row.status,localDate:row.date}:undefined;
}
