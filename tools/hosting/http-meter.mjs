// Server-only logical HTTP request body measurement; not provider billing.
const lanes=['login_http','history_http','supabase_http','boundary_projection_http','legacy_foundation_read_http','legacy_foundation_write_http','jwks_http','provisioning_http'];
const fields=['attempts','outBytes','outUnknown','inUnknown','ok','rejected','failed','unknown'];
const fresh=()=>Object.fromEntries(lanes.map(l=>[l,Object.fromEntries(fields.map(f=>[f,0]))]));
const add=(a,b)=>Math.min(Number.MAX_SAFE_INTEGER,a+b);
export function createHttpMeter({emit=()=>{},intervalMs=900000}={}){
 let rows=fresh(),flushing=false,closed=false;
 function measure(lane,request=globalThis.fetch){
  if(!lanes.includes(lane))return request;
  return async function(...args){
   let tracked=false;
   if(!closed)try{
    const [input,init]=args;
    // Only own plain body values; do not read Request bodies or streams.
    const body=Object.getOwnPropertyDescriptor(init??{},'body');
    let n=null;
    if(body&&Object.hasOwn(body,'value')){
     const x=body.value;
     if(typeof x==='string')n=Buffer.byteLength(x,'utf8');
     else if(ArrayBuffer.isView(x)||x instanceof ArrayBuffer)n=x.byteLength;
     else if((x===null||x===undefined)&&(typeof input==='string'||input instanceof URL))n=0;
    }else if(!body&&(typeof input==='string'||input instanceof URL)&&(!init||!('body' in init)))n=0;
    const row=rows[lane];row.attempts=add(row.attempts,1);
    if(n===null)row.outUnknown=add(row.outUnknown,1);else row.outBytes=add(row.outBytes,n);
    tracked=true;
   }catch{/* measurement must never interrupt transport */}
   const finish=outcome=>{if(tracked&&!closed)try{const row=rows[lane];row[outcome]=add(row[outcome],1);row.inUnknown=add(row.inUnknown,1)}catch{}};
   try{
    const response=await Reflect.apply(request,this,args);
    let outcome='unknown';
    try{if(response instanceof Response){const status=response.status;outcome=status>=200&&status<300?'ok':status>=400&&status<500?'rejected':status>=500&&status<600?'failed':'unknown'}}catch{}
    finish(outcome);return response;
   }catch(error){finish('failed');throw error;}
  };
 }
 function flush(){
  if(flushing)return false;
  const old=rows,snapshot=Object.fromEntries(lanes.filter(l=>Object.values(old[l]).some(Boolean)).map(l=>[l,{...old[l]}]));
  if(!Object.keys(snapshot).length)return false;
  rows=fresh();flushing=true;
  try{emit({event:'NOOR_QUOTA_HTTP_LOGICAL_BODY_V1',source:'hosted_http_fetch',unit:'logical_request_body_bytes',observedAt:new Date().toISOString(),intervalMs,quality:'estimate',lanes:snapshot});return true}
  catch{for(const l of lanes)for(const f of fields)rows[l][f]=add(rows[l][f],old[l][f]);return false}
  finally{flushing=false}
 }
 const timer=setInterval(flush,intervalMs);timer.unref();
 function close(){if(closed)return;closed=true;clearInterval(timer);flush()}
 return Object.freeze({measure,flush,close});
}
