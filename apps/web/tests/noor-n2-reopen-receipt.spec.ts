import assert from "node:assert/strict";
import test from "node:test";
import {receiptDisposition} from "../src/noor-n2-receipt-batch.js";
test("N2 settlement uses Planned for reopened tasks and Pending for reopened habits",()=>{
 const command={type:"set-execution-completed" as const,executionId:"e1",completed:false};
 const id="client-12345678-1234-4234-8234-123456789abc",body=JSON.stringify(command);
 const candidate={owner:"user",command,intent:{requestId:id,body,requiresAtomic:true},entry:{ownerId:"user",entryId:id,requestId:id,body}};
 const result={candidate,outcome:"acknowledged" as const};
 assert.equal(receiptDisposition(result,"Planned",true,"Task"),"clear-confirmed");
 assert.equal(receiptDisposition(result,"Pending",true,"Habit"),"clear-confirmed");
 assert.equal(receiptDisposition(result,"Pending",true,"Task"),"retain");
 assert.equal(receiptDisposition(result,"Planned",true,"Habit"),"retain");
 assert.equal(receiptDisposition(result,undefined,true,undefined),"retain");
 assert.equal(receiptDisposition(result,"Planned",false,"Task"),"retain");
 assert.equal(receiptDisposition({...result,outcome:"unconfirmed"},"Planned",true,"Task"),"retain");
 assert.equal(receiptDisposition({...result,candidate:{...candidate,latest:{...command,completed:true}}},"Planned",true,"Task"),"retain-latest-choice");
});
