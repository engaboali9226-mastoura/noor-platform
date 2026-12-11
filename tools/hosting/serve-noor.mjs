import http from 'node:http';
import {createHistoryEngine} from './noor-history-r381.mjs';
import {createUsernameLogin,createUsernameLoginHandler} from './noor-username-login.mjs';
import {createHttpMeter} from './http-meter.mjs';
import {createMeasuredSupabaseFetch} from './supabase-http-meter.mjs';
import {readFile,realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2'};
const HOP=new Set(['connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade']);
function forwarded(headers){
 const omitted=new Set([...HOP,...String(headers.connection??'').split(',').map(v=>v.trim().toLowerCase())]);
 return Object.fromEntries(Object.entries(headers).filter(([key])=>!omitted.has(key.toLowerCase())));
}
// The public origin is trusted server configuration, never X-Forwarded-Proto.
export function hostedSecurityHeaders(origin){
 return {
  'x-content-type-options':'nosniff',
  'x-frame-options':'DENY',
  'referrer-policy':'strict-origin-when-cross-origin',
  'permissions-policy':'camera=(), microphone=(), geolocation=(self)',
  // Enforce only low-risk document restrictions; collect script/style/connect
  // compatibility evidence before enforcing the broader report-only policy.
  'content-security-policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  'content-security-policy-report-only':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https: wss:; worker-src 'self' blob:; form-action 'self'",
  ...(origin.protocol==='https:'?{'strict-transport-security':'max-age=86400'}:{})
 };
}
function hostedResponseHeaders(incoming,baseline){
 const headers=forwarded(incoming);
 for(const [key,value] of Object.entries(baseline)){
  const existing=headers[key];
  // Multiple CSP policies are intersected; never discard upstream enforcement.
  headers[key]=key.startsWith('content-security-policy')&&existing?[...([existing].flat()),value]:value;
 }
 return headers;
}
/** Release fingerprint contains only the public Git revision, never environment secrets. */
export function publicReleaseCommit(value){
 return typeof value==='string'&&/^[a-f0-9]{40}$/i.test(value)?value.toLowerCase():null;
}
function reply(res,status,text,method='GET',extraHeaders={}){
 res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extraHeaders});
 res.end(method==='HEAD'?undefined:text);
}
export function validatePublicBuildEnvironment(env){
 const url=new URL(env.VITE_NOOR_SUPABASE_URL??'');
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('PUBLIC_CONFIGURATION_INVALID');
 const key=env.VITE_NOOR_SUPABASE_PUBLISHABLE_KEY;let role;
 try{role=JSON.parse(Buffer.from(String(key).split('.')[1]??'','base64url').toString()).role;}catch{}
 if(typeof key!=='string'||/\s/.test(key)||!(key.startsWith('sb_publishable_')||role==='anon'))throw Error('PUBLIC_CONFIGURATION_INVALID');
 if(env.SUPABASE_URL&&new URL(env.SUPABASE_URL).origin!==url.origin)throw Error('AUTH_PROJECT_MISMATCH');
}

// Authentication, authorization, commands and persistence remain owned by the
// existing runtime. This transport serves build files and streams API traffic.
export async function createHostedWebServer({staticDirectory,apiOrigin,publicOrigin,releaseCommit=null,usernameLogin,historyDay=createHistoryEngine()}){
 const api=new URL(apiOrigin),origin=new URL(publicOrigin);
 if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash)throw Error('PUBLIC_ORIGIN_INVALID');
 if(api.protocol!=='http:'||api.hostname!=='127.0.0.1'||api.username||api.password||api.pathname!=='/'||api.search||api.hash)throw Error('INTERNAL_API_ORIGIN_INVALID');
 const root=await realpath(staticDirectory),agent=new http.Agent({keepAlive:true,maxSockets:16});
 const usernameHandler=usernameLogin&&createUsernameLoginHandler({authenticate:usernameLogin,origin:origin.origin});
 const releaseSha=publicReleaseCommit(releaseCommit);
 const baselineHeaders=hostedSecurityHeaders(origin);
 const server=http.createServer(async(req,res)=>{
  for(const [key,value] of Object.entries(baselineHeaders))res.setHeader(key,value);
  try{
   if(!req.url?.startsWith('/')||req.url.startsWith('//'))return reply(res,400,'Invalid request.',req.method);
   const url=new URL(req.url,origin);
   if(url.pathname==='/healthz')return reply(res,['GET','HEAD'].includes(req.method)?200:405,'ok',req.method,{'X-Noor-App-Shell':'1',...(releaseSha?{'X-Noor-Release-Sha':releaseSha}:{})});
   if(url.pathname==='/api/noor/public-history/day'){
    if(!['GET','HEAD'].includes(req.method))return reply(res,405,'Method not allowed.',req.method);
    const calendar=url.searchParams.get('calendar'),month=Number(url.searchParams.get('month')),day=Number(url.searchParams.get('day'));
    const result=await historyDay(calendar,month,day);
    return reply(res,result.status==='invalid'?400:result.status==='unavailable'?503:200,JSON.stringify(result),req.method,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age='+ (result.status==='ok'?3600:30)});
   }
   if(url.pathname==='/api/noor/username-login'&&usernameHandler){
    const {status,proof}=await usernameHandler(req);
    return reply(res,status,JSON.stringify(proof?{proof}:{}),req.method,{'Content-Type':'application/json'});
   }
   if(url.pathname==='/api/noor'||url.pathname.startsWith('/api/noor/')){
    const upstream=http.request({hostname:api.hostname,port:api.port,method:req.method,path:req.url,headers:{...forwarded(req.headers),host:origin.host},agent},incoming=>{
     res.writeHead(incoming.statusCode??502,hostedResponseHeaders(incoming.headers,baselineHeaders));incoming.on('error',()=>res.destroy());incoming.pipe(res);
    });
    upstream.setTimeout(30000,()=>upstream.destroy(Error('UPSTREAM_TIMEOUT')));
    upstream.once('error',()=>{if(res.destroyed)return;if(res.headersSent)res.destroy();else reply(res,503,'Service temporarily unavailable.',req.method);});
    req.once('aborted',()=>upstream.destroy());res.once('close',()=>{if(!res.writableEnded)upstream.destroy();});req.pipe(upstream);return;
   }
   if(!['GET','HEAD'].includes(req.method))return reply(res,405,'Method not allowed.',req.method);
   let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{return reply(res,400,'Invalid path.',req.method);}
   if(pathname.includes('\0')||pathname.includes('\\')||pathname.split('/').some(s=>s.startsWith('.')))return reply(res,403,'Forbidden.',req.method);
   let target=path.resolve(root,'.'+pathname);
   if(target!==root&&!target.startsWith(root+path.sep))return reply(res,403,'Forbidden.',req.method);
   if(target===root)target=path.join(root,'index.html');
   let info;try{info=await stat(target);}catch{
    if(path.extname(pathname)||!String(req.headers.accept??'').includes('text/html'))return reply(res,404,'Not found.',req.method);
    target=path.join(root,'index.html');info=await stat(target);
   }
   if(!info.isFile())return reply(res,404,'Not found.',req.method);
   const resolved=await realpath(target);if(!resolved.startsWith(root+path.sep))return reply(res,403,'Forbidden.',req.method);
   const content=await readFile(resolved);
   res.writeHead(200,{...(path.extname(resolved)==='.html'?{'X-Noor-App-Shell':'1'}:{}),'Content-Type':TYPES[path.extname(resolved)]??'application/octet-stream','Content-Length':content.length,'Cache-Control':(path.extname(resolved)==='.html'||pathname==='/noor-service-worker.js'||pathname==='/noor.webmanifest')?'no-store':pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'public, max-age=300','X-Content-Type-Options':'nosniff'});
   res.end(req.method==='HEAD'?undefined:content);
  }catch{if(!res.headersSent)reply(res,503,'Service temporarily unavailable.',req.method);else res.destroy();}
 });
 server.requestTimeout=45000;server.headersTimeout=15000;server.once('close',()=>agent.destroy());return server;
}

async function main(){
 validatePublicBuildEnvironment(process.env);
 if(process.argv.includes('--check-build-env')){console.log('Public build configuration verified.');return;}
 process.env.NOOR_PUBLIC_ORIGIN??=process.env.RENDER_EXTERNAL_URL;
 process.env.NOOR_RUNTIME_LISTEN_HOST='127.0.0.1';process.env.NOOR_RUNTIME_LISTEN_PORT='8787';
 const port=Number(process.env.PORT??'10000');if(!Number.isSafeInteger(port)||port<1||port>65535||port===8787)throw Error('PORT_INVALID');
 const [{createPrivilegedPlatformRuntimeHost},{createPrivilegedTransportRuntime},{readNoorProductionRuntimeConfigurationFromEnvironment},{readNoorRuntimeHttpConfigurationFromEnvironment}]=await Promise.all([
  import('../../apps/noor-runtime/dist/privileged-platform-runtime-host.js'),import('../../apps/noor-runtime/dist/privileged-transport-runtime.js'),import('../../apps/noor-runtime/dist/runtime-environment.js'),import('../../apps/noor-runtime/dist/runtime-http-environment.js')
 ]);
 const httpConfiguration=readNoorRuntimeHttpConfigurationFromEnvironment();
 const config=readNoorProductionRuntimeConfigurationFromEnvironment();
 const composition=process.env.NOOR_R386_RUNTIME===undefined||process.env.NOOR_R386_RUNTIME==="disabled"?undefined:
   await (await import('../data-foundation/r386/r386-hosted-composition.mjs')).createR386HostedComposition(process.env);
 let runtime,server,httpMeter,privilegedFetch;
 const closeHttpMeter=()=>{try{httpMeter?.close()}catch{/* measurement is fail-open */}};
 try{
  httpMeter=createHttpMeter({emit:event=>console.log(JSON.stringify(event))});
  privilegedFetch=createMeasuredSupabaseFetch({meter:httpMeter,origin:config.supabaseUrl,request:fetch.bind(globalThis)});
 }catch{/* measurement is fail-open */}
 const measured=lane=>{try{return httpMeter?.measure(lane)??fetch}catch{return fetch}};
 try{
  const host=createPrivilegedPlatformRuntimeHost(config,composition?.options,privilegedFetch,measured('jwks_http'));
  runtime=createPrivilegedTransportRuntime({host,httpConfiguration});
 }catch(error){closeHttpMeter();await composition?.close();throw error;}
 try{
  await runtime.start();
  server=await createHostedWebServer({staticDirectory:path.join(ROOT,'apps/web/dist'),apiOrigin:'http://127.0.0.1:8787',publicOrigin:httpConfiguration.publicOrigin,usernameLogin:createUsernameLogin({
   url:process.env.SUPABASE_URL,
   serverKey:process.env.SUPABASE_SERVICE_ROLE_KEY,
   publishableKey:process.env.VITE_NOOR_SUPABASE_PUBLISHABLE_KEY,
   request:measured('login_http'),
  }),historyDay:createHistoryEngine({request:measured('history_http')}),releaseCommit:process.env.RENDER_GIT_COMMIT});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'0.0.0.0',resolve);});
 }catch(error){try{await runtime.shutdown().catch(()=>{})}finally{closeHttpMeter();await composition?.close()}throw error;}
 let stopping;const stop=()=>{stopping??=(async()=>{await new Promise(resolve=>server.close(resolve));try{await runtime.shutdown();}finally{closeHttpMeter();await composition?.close();}})().catch(()=>{process.exitCode=1;});return stopping;};
 process.once('SIGTERM',()=>{void stop();});process.once('SIGINT',()=>{void stop();});
 // Optional server-only reviewer bootstrap. Never interrupt the real site on failure.
 if(process.env.NOOR_REVIEWER_CREATE_ONCE==='YES'){
   try{
     const {provisionReviewerAuthOnce}=await import('./provision-reviewer.mjs');
     const result=await provisionReviewerAuthOnce(process.env,measured('provisioning_http'));
     console.log('NOOR_REVIEWER_AUTH_SETUP='+result);
   }catch(error){
     const known=new Set(['REVIEWER_BOOTSTRAP_CONFIGURATION_INVALID','REVIEWER_ADMIN_LOOKUP_FAILED','REVIEWER_EMAIL_AMBIGUOUS','REVIEWER_EMAIL_ALREADY_OCCUPIED','REVIEWER_AUTH_CREATION_FAILED','REVIEWER_MARKER_MISSING','REVIEWER_AUTH_SIGNIN_VERIFICATION_FAILED']);
     const code=error instanceof Error&&known.has(error.message)?error.message:'REVIEWER_SETUP_UNAVAILABLE';
     console.error('NOOR_REVIEWER_AUTH_SETUP='+code);
   }
 }
 // R261: opt-in creation of dedicated friends accounts; never run during ordinary startup.
 if(process.env.NOOR_INVITE_CREATE_ONCE==='YES'){
   try{
     const {provisionFriendsOnce}=await import('./provision-friends-r261.mjs');
     const result=await provisionFriendsOnce(process.env,measured('provisioning_http'));
     console.log('NOOR_FRIENDS_PROVISION='+result);
   }catch(error){
     const messages=['FRIENDS_CONFIG_INVALID','FRIENDS_PASSWORD_CONFIG_INVALID','FRIENDS_ADMIN_LOOKUP_FAILED','FRIENDS_IDENTITY_AMBIGUOUS','FRIENDS_IDENTITY_ALREADY_OCCUPIED'];
     for(const key of ['abusufyan','abdulghani','noor'])messages.push('FRIENDS_CREATE_FAILED_'+key,'FRIENDS_MARKER_MISMATCH_'+key,'FRIENDS_LOGIN_FAILED_'+key);
     const code=error instanceof Error&&messages.includes(error.message)?error.message:'FRIENDS_PROVISION_UNAVAILABLE';
     console.error('NOOR_FRIENDS_PROVISION='+code);
   }
 }
 console.log('NOOR hosted web service ready.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main().catch(()=>{console.error('NOOR hosted startup failed; verify service configuration.');process.exitCode=1;});
