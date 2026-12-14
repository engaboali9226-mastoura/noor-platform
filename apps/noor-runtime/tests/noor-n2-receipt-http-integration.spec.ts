import assert from "node:assert/strict";
import test from "node:test";
import {UserId,InvalidSessionError,AuthorizationDeniedError} from "@worktracker/core";
import {PersonalControlOperation} from "../src/personal-control-operation.js";
import {createRouteAccessHttpServer,PERSONAL_COMMAND_RECEIPT_HTTP_PATH} from "../src/route-access-http-server.js";
import {createR386RuntimeSaveCandidate} from "../../../tools/data-foundation/r386/s3-runtime-coordinator.mjs";
import {commandFingerprints} from "../../../tools/data-foundation/r386/receipt-bridge.mjs";

test("N2 actual HTTP, trusted session and coordinator verify only an exact receipt",{timeout:15000},async()=>{
 const keys=new Map([["old",Buffer.alloc(32,1)],["new",Buffer.alloc(32,2)]]);
 const requestId="client-12345678-1234-4234-8234-123456789abc";
 const command={type:"set-execution-completed",executionId:"execution-1",completed:true};
 const receipt={...commandFingerprints({owner:"user-1",requestId,command,keys,activeKeyId:"old"}).active,revision:1};
 const prayerId="client-32345678-1234-4234-8234-123456789abc";
 const prayer={type:"record-prayer-r331",localDate:"2026-10-24",key:"dhuhr",mode:"group",timing:"late",lateGroupExcuse:"excused",expectedRecordedAt:null};
 const prayerReceipt={...commandFingerprints({owner:"user-1",requestId:prayerId,command:prayer,keys,activeKeyId:"old"}).active,revision:2};
 const seen:any[]=[];let loads=0,commits=0,legacy=0;
 const atomic=createR386RuntimeSaveCandidate({database:null,keys,activeKeyId:"new",clock:{now:()=>"2026-10-24T12:00:00Z"},sqlCommit:{
  async lookup(input:any){seen.push(input);return input.serverResolvedOwnerId!=="user-1"?null:input.requestId===requestId?receipt:input.requestId===prayerId?prayerReceipt:null;},
  async load(){loads++;throw Error("unexpected load");},async commit(){commits++;throw Error("unexpected commit");}
 }});
 const op=new PersonalControlOperation({isRuntimeRunning:()=>true,
  resolveSession:{async execute({sessionId}:any){if(!["session-1","session-2","denied","legacy"].includes(sessionId))throw new InvalidSessionError();return {accountId:sessionId};}},
  authorize:{async execute({accountId}:any){if(accountId==="denied")throw new AuthorizationDeniedError();}},
  accountUserResolver:{async resolve(account:any){return new UserId(account==="session-2"?"user-2":"user-1");}},
  foundation:{async openOperation(){legacy++;throw Error("unexpected legacy open");}},
  clock:{now:()=>"2026-10-24T12:00:00Z"},idGenerator:{next:()=>"unused"},
  atomicSaveCandidate:{...atomic,async useForOwner({trustedNoorSessionId}:any){return trustedNoorSessionId!=="legacy";}}
 } as never);
 const server=createRouteAccessHttpServer({async execute(){return {kind:"authentication-required",appKey:"noor-personal",pathname:"/personal"};}},
 {personalControl:op,sessionEstablishment:{publicOrigin:"https://noor.test",secureCookie:true,executor:{async execute(){throw Error("unexpected establishment");}}}});
 await server.listen({host:"127.0.0.1",port:0});
 try{
  const address=server.address();assert.ok(address&&typeof address!=="string");
  const url=`http://127.0.0.1:${address.port}${PERSONAL_COMMAND_RECEIPT_HTTP_PATH}`;
  const headers={Origin:"https://noor.test",Cookie:"noor_session=session-1","Content-Type":"application/json","X-Noor-Request-Id":requestId,"X-Noor-Require-Atomic-Save":"r386"};
  const send=(over:Record<string,string>={},body=JSON.stringify(command))=>fetch(url,{method:"POST",headers:{...headers,...over},body,redirect:"error"});
  const ok=await send();assert.equal(ok.status,204);assert.equal(ok.headers.get("X-Noor-Receipt-Check"),"r386");assert.equal(ok.headers.get("cache-control"),"no-store");assert.equal(await ok.text(),"");
  assert.deepEqual(seen,[{trustedNoorSessionId:"session-1",serverResolvedOwnerId:"user-1",requestId}]);
  const prayerHeaders={"X-Noor-Request-Id":prayerId};
  const verifiedPrayer=await send(prayerHeaders,JSON.stringify(prayer));
  assert.equal(verifiedPrayer.status,204);
  assert.equal(verifiedPrayer.headers.get("X-Noor-Receipt-Check"),"r386");
  assert.equal((await send(prayerHeaders,JSON.stringify({...prayer,lateGroupExcuse:"unexcused"}))).status,503);
  assert.equal((await send({...prayerHeaders,Cookie:"noor_session=session-2"},JSON.stringify(prayer))).status,503);
  assert.equal((await send({...prayerHeaders,Cookie:"noor_session=expired"},JSON.stringify(prayer))).status,401);
  const before=seen.length;
  const deny=[
   [{Origin:"https://foreign.test"},JSON.stringify(command),403],
   [{Cookie:""},JSON.stringify(command),401],
   [{Cookie:"noor_session=expired"},JSON.stringify(command),401],
   [{Cookie:"noor_session=denied"},JSON.stringify(command),403],
   [{Cookie:"noor_session=legacy"},JSON.stringify(command),503],
   [{"Content-Type":"text/plain"},JSON.stringify(command),415],
   [{"X-Noor-Request-Id":"bad"},JSON.stringify(command),400],
   [{"X-Noor-Require-Atomic-Save":""},JSON.stringify(command),400],
   [{},"{",400],[{},JSON.stringify({...command,ownerId:"user-2"}),400],
   [{},JSON.stringify({type:"finance"}),400],
   [{},"x".repeat(131073),413]
  ] as const;
  for(const [h,body,status] of deny){const r=await send(h,body);assert.equal(r.status,status);assert.equal(r.headers.get("X-Noor-Receipt-Check"),null);}
  assert.equal(seen.length,before,"invalid or unauthorized request must not reach lookup");
  for(const [h,body] of [[{},JSON.stringify({...command,completed:false})],[{Cookie:"noor_session=session-2"},JSON.stringify(command)],[{"X-Noor-Request-Id":"client-22345678-1234-4234-8234-123456789abc"},JSON.stringify(command)]] as const){const r=await send(h,body);assert.equal(r.status,503);assert.equal(r.headers.get("X-Noor-Receipt-Check"),null);}
  assert.equal(seen.length,before+3);assert.equal(loads+commits+legacy,0,"receipt verification must never load or write foundation state");
 }finally{await server.close();}
});
