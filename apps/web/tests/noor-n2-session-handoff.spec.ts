import assert from "node:assert/strict";
import test from "node:test";
import {createNoorSessionHandoff} from "../src/noor-n2-session-handoff.js";

test("the authorized owner receives the exact pending intent and draft once",()=>{
  const handoff=createNoorSessionHandoff<{id:string;body:string;draft:string}>();
  const pending={id:"request-1",body:'{"completed":false}',draft:"عنوان"};
  handoff.hold("owner-a",pending);
  assert.equal(handoff.take(""),undefined);
  assert.deepEqual(handoff.take("owner-a"),pending);
  assert.equal(handoff.take("owner-a"),undefined);
});

test("a different authenticated owner cannot see or inherit the old handoff",()=>{
  const handoff=createNoorSessionHandoff<string>();
  handoff.hold("owner-a","private draft");
  assert.equal(handoff.take("owner-b"),undefined);
  assert.equal(handoff.take("owner-a"),undefined);
});
