import assert from 'node:assert/strict';
import test from 'node:test';
import {guardCompletionIntent} from '../src/noor-n2-completion-guard.js';
import {eligibleReceipt,persistedCompletionCandidate} from '../src/noor-n2-receipt-batch.js';
const base={personalDay:{id:'day-1',userId:'owner-1',state:'Open'},
  tasks:[{id:'execution-1',userId:'owner-1',personalDayId:'day-1',kind:'Task',status:'Planned',version:3}],habits:[]};
const choice={type:'set-execution-completed' as const,executionId:'execution-1',completed:true};
const requestId='client-12345678-1234-4234-8234-123456789abc';
test('N2 guards only newly created completion intents using canonical owner/day/version',()=>{
 const next=guardCompletionIntent(base,'owner-1',choice);
 assert.deepEqual(next,{...choice,expectedStatus:'Planned',expectedVersion:3,expectedPersonalDayId:'day-1'});
 assert.equal(guardCompletionIntent(base,'owner-2',choice),null);
 assert.equal(guardCompletionIntent({...base,tasks:[{...base.tasks[0],version:undefined}]},'owner-1',choice),null);
 assert.equal(guardCompletionIntent({...base,tasks:[{...base.tasks[0],personalDayId:'old-day'}]},'owner-1',choice),null);
});
test('N2 guarded receipt remains immutable and old persisted receipts remain recoverable',()=>{
 const guarded=guardCompletionIntent(base,'owner-1',choice)!;
 const body=JSON.stringify(guarded),entry={ownerId:'owner-1',entryId:requestId,requestId,body,
   version:1,createdAt:'2026-12-12T10:00:00.000Z'};
 const recovered=persistedCompletionCandidate(entry,'owner-1');
 assert.ok(recovered);assert.equal(eligibleReceipt(recovered,'owner-1'),true);
 assert.equal(recovered.intent.body,body);assert.equal(recovered.intent.requestId,requestId);
 const old=JSON.stringify(choice);
 assert.ok(persistedCompletionCandidate({...entry,body:old},'owner-1'));
 assert.equal(persistedCompletionCandidate({...entry,ownerId:'owner-2'},'owner-1'),null);
});
