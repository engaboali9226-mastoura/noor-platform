// Server-only transport classification: one request, exactly one fixed lane.
// No URL, query, headers, body, owner or error is emitted by this classifier.
export function createMeasuredSupabaseFetch({meter,origin,request=globalThis.fetch}){
 const expected=new URL(origin).origin;
 const generic=meter.measure('supabase_http',request);
 const projection=meter.measure('boundary_projection_http',request);
 const read=meter.measure('legacy_foundation_read_http',request);
 const write=meter.measure('legacy_foundation_write_http',request);
 return function(...args){
  let target=generic;
  try{
   const [input,init]=args;
   const isRequest=input instanceof Request;
   const url=typeof input==='string'||input instanceof URL?new URL(input):isRequest?new URL(input.url):null;
   const own=Object.getOwnPropertyDescriptor(init??{},'method');
   // Never evaluate a caller's getter or infer a method from an inherited option.
   const known=own?Object.hasOwn(own,'value'):!init||!('method' in init);
   const raw=known?(own?.value??(isRequest?input.method:'GET')):null;
   const method=typeof raw==='string'?raw.toUpperCase():null;
   if(url?.origin===expected){
    if(url.pathname==='/rest/v1/rpc/noor_scheduler_personal_day_boundaries_n1'&&['POST','GET','HEAD'].includes(method))target=projection;
    else if(url.pathname==='/rest/v1/noor_personal_foundations'){
     if(['GET','HEAD'].includes(method))target=read;
     else if(['POST','PATCH'].includes(method))target=write;
    }
   }
  }catch{/* fail-open, classify as generic */}
  return Reflect.apply(target,this,args);
 };
}
