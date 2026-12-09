import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { IDBFactory } from "fake-indexeddb";
import {
  deleteNoorDurableOutboxEntry,
  isNoorDurableOutboxCommand,
  listNoorDurableOutboxEntries,
  putNoorDurableOutboxEntry,
  validateNoorDurableOutboxEntry,
} from "../src/noor-personal-durable-outbox-r410.js";

const ownerId = "owner-test-1";
const requestId = "client-12345678-1234-4123-8123-123456789abc";

test("durable outbox accepts only the explicit receipt-backed command allow-list", () => {
  assert.equal(isNoorDurableOutboxCommand({ type: "record-prayer-r331", localDate: "2026-12-08" }), true);
  assert.equal(isNoorDurableOutboxCommand({ type: "set-execution-completed", completed: true }), true);
  assert.equal(isNoorDurableOutboxCommand({ type: "edit-task-session-note", note: "private" }), false);
  assert.equal(isNoorDurableOutboxCommand({ type: "finance", operation: {} }), false);
  assert.equal(isNoorDurableOutboxCommand({ type: "set-personal-profile" }), false);
  assert.equal(isNoorDurableOutboxCommand({ type: "mark-notification-read" }), false);
});

test("durable outbox requires an immutable R386 request ID and exact command body", () => {
  const command = { type: "set-execution-completed", executionId: "execution-1", completed: true } as const;
  const intent = { requestId, body: JSON.stringify(command), requiresAtomic: true } as const;
  const entry = validateNoorDurableOutboxEntry(ownerId, intent, command, "entry-1", "2026-12-08T00:00:00.000Z");
  assert.equal(entry.ownerId, ownerId);
  assert.equal(entry.requestId, requestId);
  assert.equal(entry.body, intent.body);
  assert.equal(entry.version, 1);
});

test("durable outbox rejects legacy writes without atomic receipt support", () => {
  const command = { type: "record-activity", executionId: "execution-1", amount: 1 } as const;
  assert.throws(() => validateNoorDurableOutboxEntry(
    ownerId,
    { requestId, body: JSON.stringify(command), requiresAtomic: false },
    command,
    "entry-2",
  ), /OUTBOX_ATOMIC_RECEIPT_REQUIRED/u);
});

test("durable outbox rejects sensitive or non-allow-listed commands", () => {
  const command = { type: "edit-task-general-note", definitionId: "d1", note: "private note" } as const;
  assert.throws(() => validateNoorDurableOutboxEntry(
    ownerId,
    { requestId, body: JSON.stringify(command), requiresAtomic: true },
    command,
    "entry-3",
  ), /OUTBOX_COMMAND_NOT_ALLOWED/u);
});

test("durable outbox rejects body mutation after the request ID was assigned", () => {
  const command = { type: "set-execution-completed", executionId: "execution-1", completed: true } as const;
  const changed = { ...command, completed: false };
  assert.throws(() => validateNoorDurableOutboxEntry(
    ownerId,
    { requestId, body: JSON.stringify(command), requiresAtomic: true },
    changed,
    "entry-4",
  ), /OUTBOX_COMMAND_INTENT_MISMATCH/u);
});


test("R410 application path persists the exact atomic intent before network dispatch", () => {
  const source = readFileSync(new URL("../src/noor-personal-application-view.tsx", import.meta.url), "utf8");
  const start = source.indexOf("const dispatchFast=");
  const end = source.indexOf("const drainFast=", start);
  assert.ok(start >= 0 && end > start, "dispatchFast implementation must exist");
  const dispatch = source.slice(start, end);
  const persist = dispatch.indexOf("await putNoorDurableOutboxEntry(durableEntry)");
  const send = dispatch.indexOf("await runCommand(attempt.command,true,attempt.intent");
  const acknowledge = dispatch.indexOf("if(ok)");
  const cleanup = dispatch.indexOf("await deleteNoorDurableOutboxEntry(durableOwner,entryId)");
  assert.ok(persist >= 0 && send > persist, "durable write must complete before network dispatch");
  assert.ok(acknowledge > send && cleanup > acknowledge, "local entry may be removed only after acknowledged success");
  assert.match(dispatch, /ownerRef\.current!==durableOwner/u, "owner switch must fence the dispatch");
  assert.match(dispatch, /!isNoorDurableOutboxCommand\(attempt\?\.command\)/u, "sensitive and non-allow-listed commands must bypass generic outbox persistence");
});

test("R410 startup recovery lists entries for the authenticated owner without auto-replaying", () => {
  const source = readFileSync(new URL("../src/noor-personal-application-view.tsx", import.meta.url), "utf8");
  assert.match(source, /listNoorDurableOutboxEntries\(owner\)/u);
  assert.match(source, /r410-durable-recovery-review/u);
  const recoveryEffect = source.slice(source.indexOf("listNoorDurableOutboxEntries(owner)"), source.indexOf("const signOut=", source.indexOf("listNoorDurableOutboxEntries(owner)")));
  assert.doesNotMatch(recoveryEffect, /sendR386CommandIntent|runCommand\(/u);
});


test("durable outbox commits, decrypts, and deletes an owner-scoped entry without transaction races", async () => {
  const previousCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  Object.defineProperty(globalThis, "crypto", { configurable: true, value: webcrypto });
  const factory = new IDBFactory();
  try {
    const command = { type: "set-execution-completed", executionId: "execution-1", completed: true } as const;
    const intent = { requestId, body: JSON.stringify(command), requiresAtomic: true } as const;
    const entry = validateNoorDurableOutboxEntry(ownerId, intent, command, "entry-idb-1", "2026-12-08T00:00:00.000Z");
    await putNoorDurableOutboxEntry(entry, factory);
    assert.deepEqual(await listNoorDurableOutboxEntries(ownerId, factory), [entry]);
    assert.deepEqual(await listNoorDurableOutboxEntries("another-owner", factory), []);
    await deleteNoorDurableOutboxEntry(ownerId, entry.entryId, factory);
    assert.deepEqual(await listNoorDurableOutboxEntries(ownerId, factory), []);
  } finally {
    if (previousCrypto) Object.defineProperty(globalThis, "crypto", previousCrypto);
    else Reflect.deleteProperty(globalThis, "crypto");
  }
});


test("R410 recovery notice can be dismissed and reopened without discarding encrypted entries", () => {
  const source = readFileSync(new URL("../src/noor-personal-application-view.tsx", import.meta.url), "utf8");
  assert.match(source, /data-testid="r410-durable-recovery-dismiss"/u);
  assert.match(source, /setDurableRecoveryNoticeDismissed\\(true\\)/u);
  assert.match(source, /data-testid="r410-durable-recovery-reopen"/u);
  assert.match(source, /setDurableRecoveryNoticeDismissed\\(false\\)/u);
  const start = source.indexOf('data-testid="r410-durable-recovery-review"');
  const end = source.indexOf("{directReceipt?", start);
  assert.ok(start >= 0 && end > start, "recovery notice markup must exist");
  assert.doesNotMatch(source.slice(start, end), /deleteNoorDurableOutboxEntry/u,
    "dismissing the notice must not delete unresolved encrypted entries");
});
