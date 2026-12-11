import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {createHttpMeter} from './http-meter.mjs';
import {createMeasuredSupabaseFetch} from './supabase-http-meter.mjs';
import {createHostedWebServer,validatePublicBuildEnvironment,publicReleaseCommit} from './serve-noor.mjs';
async function listen(server){await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));return server.address().port;}
async function close(server){await new Promise(resolve=>server.close(resolve));}
function request(port,url,{method='GET',headers={},body}={}){return new Promise((resolve,reject)=>{
 const outgoing=http.request({hostname:'127.0.0.1',port,path:url,method,headers},incoming=>{const chunks=[];incoming.on('data',chunk=>chunks.push(chunk));incoming.on('error',reject);incoming.on('end',()=>resolve({status:incoming.statusCode,headers:incoming.headers,body:Buffer.concat(chunks).toString()}));});outgoing.on('error',reject);outgoing.end(body);
});}
async function fixture(fn,options={}){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'noor-hosting-fixture-')),site=path.join(dir,'site');await fs.mkdir(path.join(site,'assets'),{recursive:true});
 await fs.writeFile(path.join(site,'index.html'),'<html>NOOR synthetic shell</html>');await fs.writeFile(path.join(site,'assets/app-fixture.js'),'console.log("fixture");');
 const observed=[];
 const api=http.createServer((req,res)=>{const chunks=[];req.on('data',chunk=>chunks.push(chunk));req.on('end',()=>{
  observed.push({url:req.url,method:req.method,headers:req.headers,body:Buffer.concat(chunks).toString()});
  if(req.url==='/api/noor/session'){res.writeHead(204,{'Set-Cookie':'noor_session=fixture; HttpOnly; Secure; SameSite=Lax; Path=/api/noor'});res.end();}
  else{res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"fixture":true}');}
 });});
 const apiPort=await listen(api),server=await createHostedWebServer({staticDirectory:site,apiOrigin:`http://127.0.0.1:${apiPort}`,publicOrigin:'https://noor.example',releaseCommit:'A'.repeat(40),...options}),port=await listen(server);
 try{await fn({dir,site,api,port,observed});}finally{await close(server);if(api.listening)await close(api);await fs.rm(dir,{recursive:true,force:true});}
}
test('R291 healthz includes only validated commit fingerprint, no secrets or user data',()=>fixture(async({port,observed})=>{
 const get=await request(port,'/healthz');
 assert.equal(get.status,200);
 assert.equal(get.body,'ok');
 assert.equal(get.headers['cache-control'],'no-store');
 assert.equal(get.headers['x-noor-release-sha'],'a'.repeat(40));
 assert.equal(get.headers['set-cookie'],undefined);
 const head=await request(port,'/healthz',{method:'HEAD'});
 assert.equal(head.status,200);
 assert.equal(head.body,'');
 assert.equal(head.headers['x-noor-release-sha'],'a'.repeat(40));
 assert.equal(head.headers['x-noor-app-shell'],'1');
 const wrongMethod=await request(port,'/healthz',{method:'POST'});
 assert.equal(wrongMethod.status,405);
 assert.deepEqual(observed,[]);
}));
test('R291 release fingerprint rejects missing, malformed, secret-like and extended values',()=>{
 assert.equal(publicReleaseCommit('A'.repeat(40)),'a'.repeat(40));
 assert.equal(publicReleaseCommit('1234'),null);
 assert.equal(publicReleaseCommit('1234'+'.'.repeat(36)),null);
 assert.equal(publicReleaseCommit('a'.repeat(64)),null);
 assert.equal(publicReleaseCommit('a'.repeat(40)+'\\nX-User-Secret:value'),null);
 assert.equal(publicReleaseCommit(undefined),null);
});
test('serves the application and deep links without reading the API',()=>fixture(async({port,observed})=>{
 const root=await request(port,'/'),deep=await request(port,'/noor-personal/control',{headers:{accept:'text/html'}});
 assert.equal(root.status,200);assert.equal(root.headers['cache-control'],'no-store');assert.match(root.body,/synthetic shell/);assert.equal(deep.body,root.body);assert.equal(deep.headers['x-noor-app-shell'],'1');assert.deepEqual(observed,[]);
}));
test('serves assets with MIME, cache controls, and empty HEAD bodies',()=>fixture(async({port})=>{
 const asset=await request(port,'/assets/app-fixture.js'),head=await request(port,'/assets/app-fixture.js',{method:'HEAD'});
 assert.equal(asset.status,200);assert.match(asset.headers['content-type'],/javascript/);assert.match(asset.headers['cache-control'],/immutable/);assert.equal(head.body,'');assert.equal(head.headers['content-length'],asset.headers['content-length']);assert.equal((await request(port,'/missing.js')).status,404);
}));
test('forwards command body, method, cookie and Origin to the existing runtime',()=>fixture(async({port,observed})=>{
 const body='{"type":"synthetic-test-command"}',r=await request(port,'/api/noor/personal/command?fixture=1',{method:'POST',body,headers:{origin:'https://noor.example',cookie:'noor_session=fixture',host:'untrusted.example','content-type':'application/json'}});
 assert.equal(r.status,200);assert.deepEqual(JSON.parse(r.body),{fixture:true});assert.equal(observed.length,1);const q=observed[0];assert.equal(q.method,'POST');assert.equal(q.body,body);assert.equal(q.headers.cookie,'noor_session=fixture');assert.equal(q.headers.origin,'https://noor.example');assert.equal(q.headers.host,'noor.example');assert.match(q.url,/fixture=1/);
}));
test('preserves the runtime 204 and HttpOnly Secure session cookie',()=>fixture(async({port})=>{
 const r=await request(port,'/api/noor/session',{method:'POST',body:'{}'});assert.equal(r.status,204);assert.equal(r.body,'');assert.deepEqual(r.headers['set-cookie'],['noor_session=fixture; HttpOnly; Secure; SameSite=Lax; Path=/api/noor']);
}));
test('health checks and unsupported static methods do not access user data',()=>fixture(async({port,observed})=>{
 assert.equal((await request(port,'/healthz')).status,200);assert.equal((await request(port,'/healthz',{method:'POST'})).status,405);assert.equal((await request(port,'/',{method:'POST'})).status,405);assert.deepEqual(observed,[]);
}));
test('blocks dotfiles, decoded traversal and out-of-root symlinks',()=>fixture(async({dir,site,port})=>{
 await fs.writeFile(path.join(dir,'private.txt'),'PRIVATE_FIXTURE');await fs.symlink(path.join(dir,'private.txt'),path.join(site,'linked.txt'));
 for(const p of ['/.env','/.git/config','/%2f..%2fprivate.txt','/linked.txt']){const r=await request(port,p);assert.equal(r.status,403);assert.doesNotMatch(r.body,/PRIVATE_FIXTURE/);}assert.equal((await request(port,'/%ZZ')).status,400);
}));
test('returns bounded unavailable responses when the internal API is offline',()=>fixture(async({api,port})=>{
 await close(api);const r=await request(port,'/api/noor/personal/today',{method:'POST',body:'{}'});assert.equal(r.status,503);assert.doesNotMatch(r.body,/ECONN|127\.0\.0\.1|stack/);
}));
test('rejects external proxy targets and credential-bearing public origins',async()=>{
 await assert.rejects(()=>createHostedWebServer({staticDirectory:'.',apiOrigin:'http://example.com',publicOrigin:'https://noor.example'}),/INTERNAL_API/);
 await assert.rejects(()=>createHostedWebServer({staticDirectory:'.',apiOrigin:'http://127.0.0.1:8787',publicOrigin:'https://user:password@noor.example'}),/PUBLIC_ORIGIN/);
});
test('rejects service credentials in public build configuration',()=>{
 const env={VITE_NOOR_SUPABASE_URL:'https://fixture.supabase.co',VITE_NOOR_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',SUPABASE_URL:'https://fixture.supabase.co'};
 assert.doesNotThrow(()=>validatePublicBuildEnvironment(env));assert.throws(()=>validatePublicBuildEnvironment({...env,VITE_NOOR_SUPABASE_PUBLISHABLE_KEY:'sb_secret_fixture'}),/PUBLIC_CONFIGURATION/);
 const token='e30.'+Buffer.from('{"role":"service_role"}').toString('base64url')+'.fixture';assert.throws(()=>validatePublicBuildEnvironment({...env,VITE_NOOR_SUPABASE_PUBLISHABLE_KEY:token}),/PUBLIC_CONFIGURATION/);assert.throws(()=>validatePublicBuildEnvironment({...env,SUPABASE_URL:'https://other.supabase.co'}),/AUTH_PROJECT_MISMATCH/);
});

test('username authentication keeps the resolved email and server key behind the hosting boundary', async () => {
 const {createUsernameLogin} = await import('./noor-username-login.mjs');
 const calls = [];
 const authenticate = createUsernameLogin({
  url:'https://auth.example', serverKey:'fixture-server', publishableKey:'fixture-public',
  request:async (url,init)=>{
   calls.push({url,init});
   return url.pathname.endsWith('/noor_username_login_email_r327')
    ? Response.json('signed-in@example.test')
    : Response.json({access_token:'fixture-proof',refresh_token:'never-returned'});
  },
 });
 assert.deepEqual(await authenticate('signed-in','fixture-password'),{status:200,proof:'fixture-proof'});
 assert.equal(calls[0].init.headers.apikey,'fixture-server');
 assert.equal(calls[1].init.headers.apikey,'fixture-public');
 assert.equal(JSON.parse(calls[1].init.body).email,'signed-in@example.test');
});

test('unknown username receives the same invalid result and still goes through password authentication', async () => {
 const {createUsernameLogin} = await import('./noor-username-login.mjs');
 let attemptedEmail;
 const authenticate = createUsernameLogin({
  url:'https://auth.example',serverKey:'fixture-server',publishableKey:'fixture-public',
  request:async (url,init)=>{
   if(url.pathname.startsWith('/rest/')) return Response.json(null);
   attemptedEmail=JSON.parse(init.body).email;
   return new Response(null,{status:400});
  },
 });
 assert.deepEqual(await authenticate('missing','fixture-password'),{status:401});
 assert.match(attemptedEmail,/@invalid\.example$/u);
});

test('R381 public history route isolates account traffic and validates methods',()=>fixture(async({port,observed})=>{
 const good=await request(port,'/api/noor/public-history/day?calendar=gregorian&month=11&day=20',{headers:{cookie:'noor_session=fixture'}});
 assert.equal(good.status,200);assert.deepEqual(JSON.parse(good.body),{status:'ok',events:[]});
 assert.equal(good.headers['cache-control'],'public, max-age=3600');
 assert.equal(good.headers['set-cookie'],undefined);
 assert.equal((await request(port,'/api/noor/public-history/day?calendar=gregorian&month=2&day=30')).status,400);
 assert.equal((await request(port,'/api/noor/public-history/day?calendar=hijri&month=1&day=1',{method:'POST'})).status,405);
 assert.deepEqual(observed,[]);
},{historyDay:async(calendar,month,day)=>({status:calendar==='gregorian'&&month===11&&day===20?'ok':'invalid',events:[]})}));

test('R381 Arabic calendar parser excludes births and ordinary personal events, preserves source date and deduplicates',async()=>{
 const {parseHistoryDay,validHistoryDay}=await import('./noor-history-r381.mjs');
 const wikitext='== أحداث ==\n* [[1917]] - [[معركة كامبراي]] تبدأ في فرنسا.\n* [[1917]] - [[معركة كامبراي]] تبدأ في فرنسا.\n* [[1945]] - بدء [[محاكمات نورمبرغ]] بعد الحرب العالمية الثانية.\n* [[1947]] - حفل زفاف في لندن.\n== مواليد ==\n* 1901 - عالم اكتشف قانونا.\n== وفيات ==\n* 1910 - قائد حرب.';
 const rows=parseHistoryDay({calendar:'gregorian',month:11,day:20,wikitext,revision:123});
 assert.equal(rows.length,2);assert.equal(rows[0].title,'معركة كامبراي');assert.equal(rows[0].year,1917);assert.match(rows[0].sourceUrl,/oldid=123/);
 assert.equal(rows[0].license,'CC BY-SA 4.0');
 const hijri=parseHistoryDay({calendar:'hijri',month:6,day:10,wikitext:'== أحداث ==\n* [[٣٦ هـ]] - وقعت [[معركة الجمل]] في البصرة.\n* [[١٣٣١ هـ]] -\n** توقيع [[معاهدة سلام]] بين دولتين.\n== وفيات ==\n* 900 هـ - وفاة قائد حرب.'});
 assert.deepEqual(hijri.map(r=>[r.calendar,r.year,r.month,r.day]),[['hijri',36,6,10],['hijri',1331,6,10]]);
 assert.equal(validHistoryDay('gregorian',2,30),false);assert.equal(validHistoryDay('hijri',12,30),true);
});
test('R381 public history coalesces requests, enriches Wikidata IDs, and retains stale data on upstream failure',async()=>{
 const {createHistoryEngine}=await import('./noor-history-r381.mjs');
 let calls=0,at=0,fail=false;
 const get=createHistoryEngine({now:()=>at,request:async(url,options)=>{
  calls++;assert.equal(url.hostname,'ar.wikipedia.org');assert.match(options.headers['User-Agent'],/NOOR/);
  if(fail)return new Response('{}',{status:503});
  if(url.searchParams.get('action')==='parse')return Response.json({parse:{revid:1,wikitext:'== أحداث ==\n* 1917 - [[معركة كامبراي]] تبدأ في فرنسا.'}});
  return Response.json({query:{pages:[{title:'معركة كامبراي',pageprops:{wikibase_item:'Q123'}}]}});
 }});
 const [a,b]=await Promise.all([get('gregorian',11,20),get('gregorian',11,20)]);
 assert.equal(calls,2);assert.deepEqual(a,b);assert.equal(a.events[0].wikidataUrl,'https://www.wikidata.org/wiki/Q123');
 await get('gregorian',11,20);assert.equal(calls,2);
 at+=25*3600000;fail=true;
 const stale=await get('gregorian',11,20);assert.equal(stale.status,'stale');assert.deepEqual(stale.events,a.events);
 assert.equal((await get('gregorian',11,21)).status,'unavailable');
 assert.equal((await get('x',1,1)).status,'invalid');
});

test('R382 Islamic history accepts only exact dated reviewed references and never requests Wikipedia for Hijri dates',async()=>{
 const {createHistoryEngine}=await import('./noor-history-r381.mjs');
 const {approvedIslamicSource}=await import('./noor-islamic-history-r382.mjs');
 let calls=0;
 const get=createHistoryEngine({request:async()=>{calls++;throw Error('network must not run');}});
 const badr=await get('hijri',9,17);
 assert.equal(badr.status,'ok');assert.equal(badr.events.length,1);
 assert.equal(badr.events[0].scope,'islamic');assert.equal(badr.events[0].year,2);
 assert.equal(badr.events[0].source,'ابن باز');assert.ok(approvedIslamicSource(badr.events[0].sourceUrl));
 assert.equal((await get('hijri',9,16)).events.length,0);
 assert.equal(calls,0);
 for(const host of ['dorar.net','binbaz.org.sa','binothaimeen.net','shamela.ws'])assert.ok(approvedIslamicSource('https://'+host+'/example'));
 for(const url of ['https://ar.wikipedia.org/wiki/Test','https://dorar.net.evil.test/event/59','https://dorar.net@evil.test/event','http://dorar.net/event/59','https://dorar.net/'])assert.equal(approvedIslamicSource(url),false);
});
test('R382 world history excludes Islamic, related and unclassified events even on Gregorian dates',async()=>{
 const {createHistoryEngine}=await import('./noor-history-r381.mjs');
 const get=createHistoryEngine({request:async(url)=>{
  if(url.searchParams.get('action')==='parse')return Response.json({parse:{revid:1,wikitext:'== أحداث ==\n* 1917 - معركة كامبراي تبدأ في فرنسا.\n* 1453 - فتح القسطنطينية على يد الدولة العثمانية.\n* 1798 - غزو فرنسا لمصر.\n* 1810 - معركة مجهولة في مكان غير محدد.'}});
  return Response.json({query:{pages:[]}});
 }});
 const rows=(await get('gregorian',11,20)).events;
 assert.equal(rows.length,1);assert.equal(rows[0].scope,'world');assert.equal(rows[0].year,1917);
});

test('R384 reviewed Hijri history has exact current-week anniversaries without third-party fallback',async()=>{
 const {createHistoryEngine}=await import('./noor-history-r381.mjs');
 const get=createHistoryEngine({request:async()=>{throw Error('Hijri must be local and reviewed');}});
 const today=await get('hijri',6,10);
 assert.ok(today.events.some(e=>e.id==='islamic:mustasim-640'&&e.year===640&&e.sourceUrl==='https://dorar.net/history/event/2566'));
 assert.equal(today.events.length,2);
 for(const day of [11,13,15,16])assert.ok((await get('hijri',6,day)).events.length>0);
});

test('NOOR 1.0.1 security headers cover static, HEAD, API and errors without changing cache/cookie contracts',()=>fixture(async({port,site})=>{
 await fs.writeFile(path.join(site,'noor.webmanifest'),'{}');await fs.writeFile(path.join(site,'noor-service-worker.js'),'/* synthetic */');
 for(const [url,method] of [['/','GET'],['/healthz','HEAD'],['/noor.webmanifest','HEAD'],['/noor-service-worker.js','GET'],['/missing.js','GET'],['/api/noor/session','POST']]){
  const r=await request(port,url,{method}); const h=r.headers;
  assert.equal(h['strict-transport-security'],'max-age=86400');assert.equal(h['x-frame-options'],'DENY');
  assert.equal(h['referrer-policy'],'strict-origin-when-cross-origin');assert.match(h['permissions-policy'],/geolocation=\(self\)/);
  assert.match(h['content-security-policy'],/frame-ancestors 'none'/);assert.match(h['content-security-policy-report-only'],/script-src 'self'/);
  assert.equal(h['x-content-type-options'],'nosniff');
  if(url!=='/api/noor/session')assert.equal(h['cache-control'],'no-store');
  else assert.ok(h['set-cookie']?.[0]?.includes('HttpOnly'));
 }
}));
test('NOOR 1.0.1 HTTP fixture cannot opt into HSTS through forwarded headers',()=>fixture(async({port})=>{
 const r=await request(port,'/healthz',{headers:{'x-forwarded-proto':'https'}});assert.equal(r.headers['strict-transport-security'],undefined);assert.equal(r.headers['x-frame-options'],'DENY');
},{publicOrigin:'http://noor.example'}));


test('N1 scheduler RPC is accepted by PostgREST before a Render build can pass', async (t) => {
  const onRender = Boolean(process.env.RENDER_SERVICE_ID);
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    if (onRender) {
      assert.fail('Render build is missing the server-only Supabase credentials required for the read-only scheduler projection check.');
    }
    t.skip('Live PostgREST check runs in Render builds where the server-only credential is available.');
    return;
  }

  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init = {}) => fetch(input, {
        ...init,
        signal: AbortSignal.timeout(15000),
      }),
    },
  });

  const { data, error } = await client
    .rpc('noor_scheduler_personal_day_boundaries_n1', {
      p_now: null,
      p_after_user_id: null,
    });

  assert.equal(error, null, error?.code ?? 'PostgREST scheduler projection request failed');
  assert.deepEqual(data, []);
});

test('Q2 measures actual Supabase SDK requests once without changing the transport', async () => {
  const { createNoorPrivilegedSupabaseClient } = await import('../../packages/infrastructure/src/database/noor-privileged-supabase-client.ts');
  const origin = 'https://supabase-q2.example.test';
  const configuration = { supabaseUrl: origin, supabaseServiceRoleKey: 'q2-synthetic-key' };
  const events = [];
  const meter = createHttpMeter({ emit: event => events.push(event) });

  async function exercise(measured) {
    const requests = [];
    const request = async (input, init) => {
      requests.push({
        url: String(input),
        method: init.method,
        headers: [...new Headers(init.headers)],
        body: init.body,
      });
      return Response.json([]);
    };
    const client = createNoorPrivilegedSupabaseClient(
      configuration,
      measured ? createMeasuredSupabaseFetch({ meter, origin, request }) : request,
    );
    const projection = await client.rpc('noor_scheduler_personal_day_boundaries_n1', { p_now: null });
    const read = await client.from('noor_personal_foundations').select('*', { head: true });
    const insert = await client.from('noor_personal_foundations').insert({ value: 'نور' });
    const update = await client.from('noor_personal_foundations').update({ value: 'نور' }).eq('id', 'synthetic');
    const generic = await client.from('other').select('*');
    return { requests, results: [projection, read, insert, update, generic] };
  }

  let baseline;
  try {
    baseline = await exercise(false);
    assert.equal(baseline.requests.length, 5);
    assert.ok(baseline.results.every(result => result.error === null));
    assert.deepEqual(await exercise(true), baseline);
  } finally {
    meter.close();
  }
  assert.equal(events.length, 1);
  const [{ source, unit, observedAt, intervalMs, quality, lanes }] = events;
  assert.equal(source, 'hosted_http_fetch');
  assert.equal(unit, 'logical_request_body_bytes');
  assert.ok(Number.isFinite(Date.parse(observedAt)));
  assert.equal(intervalMs, 900000);
  assert.equal(quality, 'estimate');
  assert.deepEqual(Object.fromEntries(Object.entries(lanes).map(([lane, row]) => [lane, row.attempts])), {
    supabase_http: 1,
    boundary_projection_http: 1,
    legacy_foundation_read_http: 1,
    legacy_foundation_write_http: 2,
  });
  assert.equal(lanes.legacy_foundation_write_http.outBytes,
    baseline.requests.slice(2, 4).reduce((bytes, request) => bytes + Buffer.byteLength(request.body), 0));
  assert.equal(lanes.legacy_foundation_write_http.inUnknown, 2);
  assert.doesNotMatch(JSON.stringify(events), /noor_personal_foundations|synthetic|example\.test|نور/);
});
