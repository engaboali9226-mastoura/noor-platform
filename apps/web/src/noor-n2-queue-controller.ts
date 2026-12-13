import type {CompletionChoice, ConditionalCompletion} from "./noor-n2-completion-guard.js";
import {enqueueNoorCompletion,claimNoorCompletion,listNoorDurableOutboxEntries,noorOutboxPhase,type NoorCompletionClaimProof,type NoorCompletionQueueContext,type NoorDurableOutboxEntry} from './noor-personal-durable-outbox-r410.js';
import type {NoorPersonalCommandInput,R386CommandIntent} from './noor-personal-today-client.js';

type Completion=Extract<NoorPersonalCommandInput,{type:'set-execution-completed'|'correct-historical-execution'}>;
type Status=NoorCompletionQueueContext['expectedStatus'];
type Row=Readonly<{id:string;kind:string;status:string;date?:string;recoveryBonus?:boolean;nonAchievement?:boolean}>;
export type CanonicalProjection=Readonly<{ownerId:string;todayDate:string;today:readonly Row[];history:readonly Row[]}>;
export type DispatchResult=Readonly<{kind:'acknowledged'|'conflict'|'rejected'|'unconfirmed'|'session-required'|'forbidden';projection?:CanonicalProjection;preflightNext?:boolean}>;
export type DrainResult=Readonly<{kind:'idle'|'offline'|'stale'|'session-required'|'forbidden'|'deferred'|'storage-failed';claimed:number;acknowledged:number;conflicts:number;retained:number;attemptedQueuedIds:readonly string[]}>;
type Ports=Readonly<{
 ownerId:string;isCurrent:()=>boolean;isOnline:()=>boolean;
 // Acceptance reads the current canonical view without I/O. Dispatch must use a fresh owner-scoped projection.
 currentProjection:()=>CanonicalProjection|undefined;
 freshProjection:()=>Promise<CanonicalProjection|undefined>;
 makeIntent:(command:Completion)=>R386CommandIntent;
 guardDaily:(command:CompletionChoice)=>ConditionalCompletion|null;
 dispatch:(intent:R386CommandIntent)=>Promise<DispatchResult>;
 factory?:IDBFactory;
}>;
const statuses=new Set<string>(['Completed','Missed','Pending','Planned','InProgress']);
function dateValid(value:string):boolean{const parsed=new Date(`${value}T00:00:00.000Z`);return /^\d{4}-\d{2}-\d{2}$/u.test(value)&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;}
function parse(entry:NoorDurableOutboxEntry):Completion|undefined{
 try{const c=JSON.parse(entry.body);if(c&&typeof c.executionId==='string'&&typeof c.completed==='boolean'&&(c.type==='set-execution-completed'||c.type==='correct-historical-execution'))return c as Completion;}catch{}return undefined;
}
function desired(command:Completion,kind:NoorCompletionQueueContext['kind']):Status{return command.completed?'Completed':command.type==='correct-historical-execution'?'Missed':kind==='Task'?'Planned':'Pending';}
function context(projection:CanonicalProjection|undefined,owner:string,command:Completion):NoorCompletionClaimProof|undefined{
 if(!projection||projection.ownerId!==owner||!dateValid(projection.todayDate))return undefined;
 const today=projection.today.filter(r=>r.id===command.executionId);
 const historical=projection.history.filter(r=>r.id===command.executionId&&!r.recoveryBonus&&!r.nonAchievement);
 const past=command.type==='correct-historical-execution';
 if(past?(!dateValid(command.localDate)||command.localDate>=projection.todayDate||today.length!==0||historical.length!==1||historical[0]!.date!==command.localDate):today.length!==1)return undefined;
 const row=(past?historical:today)[0]!;
 if((row.kind!=='Task'&&row.kind!=='Habit')||!statuses.has(row.status))return undefined;
 return {ownerId:owner,executionId:command.executionId,todayDate:projection.todayDate,date:past?command.localDate:projection.todayDate,kind:row.kind,expectedStatus:row.status as Status};
}
/** One controller per authenticated mount/generation. No timer, polling, or replay.
 * Caller must run drain inside its existing exclusive write lane and re-trigger
 * on fresh connectivity/hydration/acceptance events, not on render. */
export function createNoorCompletionQueueController(ports:Ports){
 const owner=ports.ownerId;
 let acceptanceTail:Promise<unknown>=Promise.resolve(),running=false;
 const list=()=>listNoorDurableOutboxEntries(owner,ports.factory);
 const accept=(command:Completion):Promise<NoorDurableOutboxEntry>=>{
  const turn=acceptanceTail.then(async()=>{
   if(!ports.isCurrent())throw Error('QUEUE_OWNER_STALE');
   const proof=context(ports.currentProjection(),owner,command);
   if(!proof)throw Error('QUEUE_PROJECTION_UNAVAILABLE');
   const entries=await list();
   if(!ports.isCurrent())throw Error('QUEUE_OWNER_STALE');
   const related=entries.filter(e=>parse(e)?.executionId===command.executionId);
   const parents=new Set(related.map(e=>e.queue?.predecessorId).filter(Boolean));
   const tails=related.filter(e=>!parents.has(e.entryId));
   if(related.length&&tails.length!==1)throw Error('QUEUE_DEPENDENCY_AMBIGUOUS');
   const tail=tails[0],previous=tail&&parse(tail);
   if(previous&&(previous.type!==command.type||(previous.type==='correct-historical-execution'&&command.type==='correct-historical-execution'&&previous.localDate!==command.localDate)))throw Error('QUEUE_DEPENDENCY_CONFLICT');
   const expectedStatus=previous?desired(previous,proof.kind):proof.expectedStatus;
   // Do not silently overwrite a historical correction based on a stale screen.
   // A retained predecessor is different: the same-target chain is validated
   // again by the storage CAS before acceptance and by the claim before send.
   if(!previous&&command.type==='correct-historical-execution'&&command.expectedStatus!==expectedStatus)throw Error('QUEUE_PROJECTION_CONFLICT');
   const immutable=command.type==='correct-historical-execution'?{...command,expectedStatus}:command;
   // A caller may present an optimistic historical CAS status, but the exact
   // immutable wire command is derived from the canonical/retained predecessor.
   const intent=ports.makeIntent(immutable);
   if(intent.body!==JSON.stringify(immutable))throw Error('QUEUE_INTENT_MISMATCH');
   const result=await enqueueNoorCompletion(owner,intent,{date:proof.date,kind:proof.kind,expectedStatus},ports.factory);
   if(!ports.isCurrent())throw Error('QUEUE_OWNER_STALE_AFTER_PERSIST');
   return result;
  });
  // A rejected acceptance never poisons later independent choices.
  acceptanceTail=turn.catch(()=>undefined);return turn;
 };
 const drain=async(entries:readonly NoorDurableOutboxEntry[],allowedIds:ReadonlySet<string>):Promise<DrainResult>=>{
  let claimed=0,acknowledged=0,conflicts=0,retained=0;
  const attemptedQueuedIds:string[]=[];
  const result=(kind:DrainResult['kind']):DrainResult=>({kind,claimed,acknowledged,conflicts,retained,attemptedQueuedIds:[...attemptedQueuedIds]});
  if(running)return result('deferred');
  if(!ports.isCurrent())return result('stale');
  if(!ports.isOnline())return result('offline');
  running=true;
  try{
   await acceptanceTail;
   if(!ports.isCurrent())return result('stale');
   // The hydrated list only schedules work. The indexedDB claim still reads
   // the current records and atomically validates owner, state and dependencies.
   const remaining=entries.filter(e=>e.ownerId===owner&&allowedIds.has(e.entryId)&&noorOutboxPhase(e)==='queued');
   if(!remaining.length)return result('idle');
   // Ordering uses predecessor links, not millisecond timestamps (which can tie).
   const ids=new Set(remaining.map(e=>e.entryId));
   const ordered:NoorDurableOutboxEntry[]=[];
   while(ids.size){const before=ids.size;for(const e of remaining){if(ids.has(e.entryId)&&(!e.queue?.predecessorId||!ids.has(e.queue.predecessorId))){ordered.push(e);ids.delete(e.entryId);}}if(ids.size===before){retained+=ids.size;break;}}
   let projection:CanonicalProjection|undefined;
   // At most one attempt per entry in this finite snapshot; no retry loop on network failure.
   for(const entry of ordered){
    if(!ports.isCurrent())return result('stale');
    if(!ports.isOnline())return result('offline');
    // Only this actually visited, eligible entry may spend its preflight budget.
    attemptedQueuedIds.push(entry.entryId);
    const command=parse(entry);if(!command){retained++;continue;}
    if(!projection){try{projection=await ports.freshProjection();}catch{return result('deferred');}}
    if(!ports.isCurrent())return result('stale');
    if(!ports.isOnline())return result('offline');
    if(!projection||projection.ownerId!==owner)return result('deferred');
    const proof=context(projection,owner,command);if(!proof){retained++;continue;}
    const conditional=command.type==='set-execution-completed'?ports.guardDaily(command):null;
    if(command.type==='set-execution-completed'&&!conditional){retained++;continue;}
    const claim=await claimNoorCompletion(owner,entry.entryId,conditional?{...proof,conditional}:proof,()=>ports.isCurrent()&&ports.isOnline(),ports.factory);
    if(claim.kind!=='claimed'){retained++;continue;}
    claimed++;
    // Crash/owner switch after claim but before send is conservatively ambiguous.
    if(!ports.isCurrent())return result('stale');
    if(!ports.isOnline())return result('offline');
    const intent={requestId:claim.entry.requestId,body:claim.entry.body,requiresAtomic:true};
    let reply:DispatchResult;
    try{reply=await ports.dispatch(intent);}catch{reply={kind:'unconfirmed'};}
    if(!ports.isCurrent())return result('stale');
    projection=reply.kind==='acknowledged'&&reply.projection?.ownerId===owner?reply.projection:undefined;
    if(reply.kind==='session-required'||reply.kind==='forbidden'){retained++;return result(reply.kind);}
    if(reply.kind==='conflict'&&conditional){
     // Only a newly claimed, never-replayed request can reach this branch.
     // A first conditional 409 is definitive. Stop before any follow-up read.
     if(await claim.settle(ports.isCurrent))conflicts++;else retained++;
     return result('deferred');
    }
    const confirmed=context(projection,owner,command);
    if(reply.kind==='acknowledged'&&confirmed?.date===proof.date&&confirmed.kind===proof.kind&&confirmed.expectedStatus===desired(command,proof.kind)){
     // Leave the claimed record intact on cleanup failure; never resend it.
     if(await claim.settle(ports.isCurrent))acknowledged++;else retained++;
    }else retained++;
    // A returned save projection proves the commit. A subsequent command
    // still needs a session-checked Today read before its first dispatch.
    if(reply.preflightNext)projection=undefined;
    // An ambiguous/rejected response never licenses a dependent successor;
    // the retained predecessor prevents claim. Independent targets may proceed
    // on a fresh canonical read, with the existing serialized writer.
   }
   return result('idle');
  }catch{return result('storage-failed');}finally{running=false;}
 };
 return {accept,drain};
}
