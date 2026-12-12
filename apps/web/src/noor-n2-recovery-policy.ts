/** Bounded, owner-generation-local recovery policy. No I/O, credentials, timers,
 * writes or replay. Only the caller may record a completed eligible attempt. */
export type RecoveryPhase='queued'|'receipt'|'unsupported';
export type RecoveryItem=Readonly<{id:string;phase:RecoveryPhase;predecessorId?:string|null}>;
export type RecoveryPlan=Readonly<{queued:readonly string[];receipts:readonly string[];exhausted:readonly string[];waiting:readonly string[];nextAt:number|null;showNotice:boolean}>;
export const NOOR_RECOVERY_ATTEMPTS=3;
const delays=[0,2000,8000] as const;
type Attempt={phase:RecoveryPhase;count:number;nextAt:number};
export function createNoorRecoveryPolicy(){
 const attempts=new Map<string,Attempt>();
 let dismissed=new Set<string>();
 function sync(items:readonly RecoveryItem[]){
  const live=new Map(items.map(i=>[i.id,i.phase]));
  for(const [id,a] of attempts)if(live.get(id)!==a.phase)attempts.delete(id);
  for(const id of dismissed)if(!live.has(id))dismissed.delete(id);
 }
 function record(items:readonly RecoveryItem[],phase:'queued'|'receipt',ids:readonly string[],now:number,eligible:boolean){
  sync(items);if(!eligible||!Number.isFinite(now))return;
  const live=new Map(items.map(i=>[i.id,i.phase]));
  for(const id of new Set(ids)){
   if(live.get(id)!==phase)continue;
   const previous=attempts.get(id);if(previous&&previous.count>=NOOR_RECOVERY_ATTEMPTS)continue;
   const count=(previous?.count??0)+1;
   attempts.set(id,{phase,count,nextAt:now+(delays[count]??0)});
  }
 }
 function plan(items:readonly RecoveryItem[],now:number,eligible:boolean):RecoveryPlan{
  sync(items);
  const byId=new Map(items.map(i=>[i.id,i]));
  const queued:string[]=[],receipts:string[]=[],exhausted:string[]=[],waiting:string[]=[];
  let nextAt:number|null=null;
  // A blocked descendant shares its predecessor's terminal outcome. It never
  // spends a network budget merely because a predecessor still exists.
  function terminal(item:RecoveryItem,seen:Set<string>):boolean{
   if(seen.has(item.id))return true;
   if(item.phase==='unsupported'||(attempts.get(item.id)?.count??0)>=NOOR_RECOVERY_ATTEMPTS)return true;
   const parent=item.phase==='queued'&&item.predecessorId?byId.get(item.predecessorId):undefined;
   return parent?terminal(parent,new Set([...seen,item.id])):false;
  }
  for(const item of items){
   if(terminal(item,new Set())){exhausted.push(item.id);continue;}
   if(item.phase==='queued'&&item.predecessorId&&byId.has(item.predecessorId)){waiting.push(item.id);continue;}
   const at=attempts.get(item.id)?.nextAt??now;
   if(!eligible||at>now){waiting.push(item.id);if(nextAt===null||at<nextAt)nextAt=at;continue;}
   if(item.phase==='queued')queued.push(item.id);else if(item.phase==='receipt')receipts.push(item.id);
  }
  // One incident notice only when every applicable safe path is exhausted.
  // Dismissal does not clear records or renew budgets. New terminal IDs may
  // open a new notice, but ordinary focus/re-render cannot reopen the old one.
  return {queued,receipts,exhausted,waiting,nextAt,showNotice:eligible&&items.length>0&&exhausted.length===items.length&&exhausted.some(id=>!dismissed.has(id))};
 }
 function dismiss(ids:readonly string[]){dismissed=new Set([...dismissed,...ids]);}
 // A deliberate review action may open the same notice again; it is not retry.
 function review(){dismissed.clear();}
 return {plan,record,dismiss,review};
}
