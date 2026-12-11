// Logical JSON parameter bytes only; never provider-billed network bytes.
const LANES=Object.freeze(['interactive_commit','interactive_load','interactive_receipt_lookup','operational_save','operational_load','scheduler_commit','scheduler_load','scheduler_receipt_lookup']);
const OUTCOMES=Object.freeze(['committed','replay','conflict','unknown','failed','ok']);
const fresh=()=>({attempts:0,knownJsonBytes:0,outIncomplete:0,inUnknown:0,...Object.fromEntries(OUTCOMES.map(k=>[k,0]))});
const add=(a,b)=>Math.min(Number.MAX_SAFE_INTEGER,a+b);
export function createMeter({emit=()=>{},intervalMs=900000}={}){
 let rows=Object.fromEntries(LANES.map(k=>[k,fresh()])),flushing=false,closed=false;
 const noop=()=>{};
 function begin(lane,parts=[]){
  if(closed||!LANES.includes(lane))return noop;
  let size=0;try{for(const part of parts){if(typeof part!=='string')return noop;size=add(size,Buffer.byteLength(part,'utf8'));}}catch{return noop;}
  const row=rows[lane];row.attempts=add(row.attempts,1);row.knownJsonBytes=add(row.knownJsonBytes,size);row.outIncomplete=add(row.outIncomplete,1);
  let finished=false;
  return outcome=>{if(finished||closed)return;finished=true;const current=rows[lane];const key=OUTCOMES.includes(outcome)?outcome:'unknown';current[key]=add(current[key],1);current.inUnknown=add(current.inUnknown,1);};
 }
 function flush(){
  if(flushing)return false;
  const old=rows, snapshot=Object.fromEntries(LANES.filter(k=>Object.values(old[k]).some(Boolean)).map(k=>[k,{...old[k]}]));
  if(!Object.keys(snapshot).length)return false;
  rows=Object.fromEntries(LANES.map(k=>[k,fresh()]));flushing=true;
  try{emit({event:'NOOR_QUOTA_SQL_LOGICAL_JSON_V1',source:'r386_sql_adapter',unit:'logical_json_parameter_bytes',observedAt:new Date().toISOString(),intervalMs,quality:'estimate',lanes:snapshot});return true;}
  catch{for(const k of LANES)for(const f of Object.keys(old[k]))rows[k][f]=add(rows[k][f],old[k][f]);return false;}
  finally{flushing=false;}
 }
 const timer=setInterval(flush,intervalMs);timer.unref();
 function close(){if(closed)return;clearInterval(timer);closed=true;flush();}
 return Object.freeze({begin,flush,close});
}
