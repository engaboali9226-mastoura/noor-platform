import assert from "node:assert/strict";
import test from "node:test";
import {createReceiptCycle,type Candidate} from "../src/noor-n2-receipt-batch.js";
const rows:Candidate[]=Array.from({length:7},(_,i)=>{
 const command={type:"set-execution-completed" as const,executionId:`e${i}`,completed:true};
 const id=`client-12345678-1234-4234-8234-${String(i).padStart(12,"0")}`,body=JSON.stringify(command);
 return {owner:"user",command,intent:{requestId:id,body,requiresAtomic:true},entry:{ownerId:"user",entryId:id,requestId:id,body}};
});
test("N2 fair bounded cycles reach the remaining IDs even if earlier receipts stay unresolved",async()=>{
 let cursor:string|null=null;const calls:string[]=[];
 const cycle=()=>createReceiptCycle("user",()=>true,async intent=>{calls.push(intent.requestId!);return "unconfirmed";},{afterRequestId:cursor,onAttempt:c=>{cursor=c.intent.requestId;}});
 const first=cycle();assert.equal((await first(rows)).length,5);assert.equal((await first(rows)).length,0);
 const second=cycle();assert.equal((await second(rows)).length,5);
 assert.deepEqual(calls.slice(0,5),rows.slice(0,5).map(c=>c.intent.requestId));
 assert.deepEqual(calls.slice(5),[...rows.slice(5),...rows.slice(0,3)].map(c=>c.intent.requestId));
 assert.equal(new Set(calls).size,7);
});
