/**
 * Encrypted, owner-scoped browser outbox for receipt-backed personal commands.
 *
 * This module is intentionally not a generic persistence layer: callers must
 * provide an immutable R386 command intent, and only an explicit allow-list of
 * replay-safe command types is accepted. Auth, journal, notes, finance, profile,
 * and administrative commands are deliberately excluded.
 */
import {isConditionalCompletion, type ConditionalCompletion} from "./noor-n2-completion-guard.js";
import type { NoorPersonalCommandInput, R386CommandIntent } from "./noor-personal-today-client.js";

const DATABASE_NAME = "noor-personal-save-outbox-v1";
const DATABASE_VERSION = 1;
const ENTRY_STORE = "entries";
const KEY_STORE = "owner-keys";
const MAX_BODY_LENGTH = 256_000;

const REPLAY_SAFE_TYPES = new Set([
  "set-execution-completed",
  "record-activity",
  "record-prayer-r331",
  "recover-historical-execution",
  "recover-task-session-r331",
  "record-task-session-progress",
  "complete-task-session",
  "adjust-beverage-serving",
  "correct-historical-execution",
  "record-historical-progress",
]);

export type NoorCompletionQueueContext = Readonly<{
  date: string;
  kind: "Task" | "Habit";
  expectedStatus: "Completed" | "Missed" | "Pending" | "Planned" | "InProgress";
}>;
type QueueMetadata = NoorCompletionQueueContext & Readonly<{
  state: "queued" | "possibly-dispatched";
  predecessorId: string | null;
}>;
export type NoorDurableOutboxEntry = Readonly<{
  version: 1;
  ownerId: string;
  entryId: string;
  requestId: string;
  body: string;
  createdAt: string;
  // Absent on v1 legacy records: always treat as possibly dispatched.
  queue?: QueueMetadata;
}>;

type EncryptedRecord = Readonly<{
  ownerId: string;
  entryId: string;
  iv: ArrayBuffer;
  ciphertext: ArrayBuffer;
  version: 1;
}>;

type OwnerKeyRecord = Readonly<{ ownerId: string; key: CryptoKey }>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isNoorDurableOutboxCommand(command: unknown): command is NoorPersonalCommandInput {
  return isRecord(command)
    && typeof command.type === "string"
    && REPLAY_SAFE_TYPES.has(command.type);
}

export function validateNoorDurableOutboxEntry(
  ownerId: string,
  intent: R386CommandIntent,
  command: unknown,
  entryId: string,
  createdAt = new Date().toISOString(),
): NoorDurableOutboxEntry {
  if (!ownerId || ownerId.length > 256) throw new Error("OUTBOX_OWNER_INVALID");
  if (!/^[a-zA-Z0-9._:-]{1,160}$/u.test(entryId)) throw new Error("OUTBOX_ENTRY_ID_INVALID");
  if (!intent.requiresAtomic || !intent.requestId || !/^client-[0-9a-f-]{36}$/u.test(intent.requestId)) {
    throw new Error("OUTBOX_ATOMIC_RECEIPT_REQUIRED");
  }
  if (!isNoorDurableOutboxCommand(command)) throw new Error("OUTBOX_COMMAND_NOT_ALLOWED");
  if (intent.body.length === 0 || intent.body.length > MAX_BODY_LENGTH) throw new Error("OUTBOX_BODY_INVALID");
  let parsed: unknown;
  try { parsed = JSON.parse(intent.body); } catch { throw new Error("OUTBOX_BODY_INVALID"); }
  if (!isNoorDurableOutboxCommand(parsed) || JSON.stringify(parsed) !== intent.body) {
    throw new Error("OUTBOX_BODY_COMMAND_MISMATCH");
  }
  if (JSON.stringify(command) !== intent.body) throw new Error("OUTBOX_COMMAND_INTENT_MISMATCH");
  if (!Number.isFinite(Date.parse(createdAt))) throw new Error("OUTBOX_TIMESTAMP_INVALID");
  return Object.freeze({ version: 1, ownerId, entryId, requestId: intent.requestId, body: intent.body, createdAt });
}

function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    value.onsuccess = () => resolve(value.result);
    value.onerror = () => reject(value.error ?? new Error("OUTBOX_IDB_REQUEST_FAILED"));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("OUTBOX_IDB_TRANSACTION_ABORTED"));
    tx.onerror = () => reject(tx.error ?? new Error("OUTBOX_IDB_TRANSACTION_FAILED"));
  });
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = factory.open(DATABASE_NAME, DATABASE_VERSION);
    opening.onupgradeneeded = () => {
      const db = opening.result;
      if (!db.objectStoreNames.contains(ENTRY_STORE)) {
        const entries = db.createObjectStore(ENTRY_STORE, { keyPath: ["ownerId", "entryId"] });
        entries.createIndex("by-owner", "ownerId", { unique: false });
      }
      if (!db.objectStoreNames.contains(KEY_STORE)) db.createObjectStore(KEY_STORE, { keyPath: "ownerId" });
    };
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error ?? new Error("OUTBOX_IDB_OPEN_FAILED"));
    opening.onblocked = () => reject(new Error("OUTBOX_IDB_OPEN_BLOCKED"));
  });
}

async function getOwnerKey(db: IDBDatabase, ownerId: string): Promise<CryptoKey> {
  const readTx = db.transaction(KEY_STORE, "readonly");
  const [existing] = await Promise.all([
    request(readTx.objectStore(KEY_STORE).get(ownerId)) as Promise<OwnerKeyRecord | undefined>,
    transactionDone(readTx),
  ]);
  if (existing?.key) return existing.key;

  const generated = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
  const writeTx = db.transaction(KEY_STORE, "readwrite");
  const writeDone = transactionDone(writeTx);
  const store = writeTx.objectStore(KEY_STORE);
  const raced = await request(store.get(ownerId)) as OwnerKeyRecord | undefined;
  if (!raced) store.add({ ownerId, key: generated } satisfies OwnerKeyRecord);
  await writeDone;
  if (raced?.key) return raced.key;

  const verifyTx = db.transaction(KEY_STORE, "readonly");
  const [saved] = await Promise.all([
    request(verifyTx.objectStore(KEY_STORE).get(ownerId)) as Promise<OwnerKeyRecord | undefined>,
    transactionDone(verifyTx),
  ]);
  if (!saved?.key) throw new Error("OUTBOX_KEY_UNAVAILABLE");
  return saved.key;
}

function additionalData(ownerId: string, entryId: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(`noor-outbox:v1:${ownerId}:${entryId}`);
}

export async function putNoorDurableOutboxEntry(
  entry: NoorDurableOutboxEntry,
  factory: IDBFactory = indexedDB,
): Promise<void> {
  if (entry.queue) throw new Error("OUTBOX_QUEUE_REQUIRES_CLAIM");
  const db = await openDatabase(factory);
  try {
    const key = await getOwnerKey(db, entry.ownerId);
    const encrypted = await encryptRecord(entry, key);
    // Legacy retries may update the exact old request, but never overwrite a
    // queued/claimed record with a legacy payload and lose its state.
    for (let attempt = 0; attempt < MAX_LOCAL_CAS_ATTEMPTS; attempt++) {
      const readTx = db.transaction(ENTRY_STORE, "readonly");
      const [old] = await Promise.all([
        request(readTx.objectStore(ENTRY_STORE).get([entry.ownerId, entry.entryId])) as Promise<EncryptedRecord | undefined>, transactionDone(readTx),
      ]);
      if (old) {
        const previous = await decodeRecord(old, entry.ownerId, key);
        if (previous.queue || previous.requestId !== entry.requestId || previous.body !== entry.body) throw new Error("OUTBOX_IMMUTABLE_ENTRY_CONFLICT");
      }
      const tx = db.transaction(ENTRY_STORE, "readwrite"), done = transactionDone(tx);
      const store = tx.objectStore(ENTRY_STORE), read = store.get([entry.ownerId, entry.entryId]);
      let changed = false;
      read.onsuccess = () => {
        const actual = read.result as EncryptedRecord | undefined;
        if (!sameRecords(old ? [old] : [], actual ? [actual] : [])) return;
        store.put(encrypted);
        changed = true;
      };
      await done;
      if (changed) return;
    }
    throw new Error("OUTBOX_QUEUE_CONTENTION");
  } finally { db.close(); }
}

export async function listNoorDurableOutboxEntries(
  ownerId: string,
  factory: IDBFactory = indexedDB,
): Promise<readonly NoorDurableOutboxEntry[]> {
  if (!ownerId) throw new Error("OUTBOX_OWNER_INVALID");
  const db = await openDatabase(factory);
  try {
    const tx = db.transaction(ENTRY_STORE, "readonly");
    const [records] = await Promise.all([
      request(tx.objectStore(ENTRY_STORE).index("by-owner").getAll(ownerId)) as Promise<EncryptedRecord[]>,
      transactionDone(tx),
    ]);
    if (records.length === 0) return [];
    const key = await getOwnerKey(db, ownerId);
    const entries: NoorDurableOutboxEntry[] = [];
    for (const record of records) {
      entries.push(await decodeRecord(record, ownerId, key));
    }
    return entries.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } finally { db.close(); }
}

export async function deleteNoorDurableOutboxEntry(
  ownerId: string,
  entryId: string,
  factory: IDBFactory = indexedDB,
  expected?: Readonly<{body:string; isCurrent:()=>boolean}>,
): Promise<void> {
  const db = await openDatabase(factory);
  try {
    // Legacy settlement cannot delete a new queued or claimed completion.
    // Read/decrypt outside IDB's write transaction, then compare the exact bytes
    // and delete atomically. A concurrent replacement is retained for review.
    const key = await getOwnerKey(db, ownerId);
    const readTx = db.transaction(ENTRY_STORE, "readonly");
    const [old] = await Promise.all([
      request(readTx.objectStore(ENTRY_STORE).get([ownerId, entryId])) as Promise<EncryptedRecord | undefined>, transactionDone(readTx),
    ]);
    if (!old) return;
    const decoded = await decodeRecord(old, ownerId, key);
    if (decoded.queue) throw new Error("OUTBOX_QUEUE_REQUIRES_EXACT_SETTLEMENT");
    if (expected && (decoded.body!==expected.body || !expected.isCurrent())) throw new Error("OUTBOX_ENTRY_CHANGED");
    const tx = db.transaction(ENTRY_STORE, "readwrite"), done = transactionDone(tx);
    const store = tx.objectStore(ENTRY_STORE), read = store.get([ownerId, entryId]);
    let retained = false;
    read.onsuccess = () => {
      const actual = read.result as EncryptedRecord | undefined;
      if (!actual) return;
      if ((expected && !expected.isCurrent()) || !sameRecords([old], [actual])) { retained = true; return; }
      store.delete([ownerId, entryId]);
    };
    await done;
    if (retained) throw new Error("OUTBOX_ENTRY_CHANGED");
  } finally { db.close(); }
}

async function decodeRecord(record: EncryptedRecord, ownerId: string, key: CryptoKey): Promise<NoorDurableOutboxEntry> {
  if (record.ownerId !== ownerId || record.version !== 1) throw new Error("OUTBOX_RECORD_INVALID");
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: record.iv, additionalData: additionalData(ownerId, record.entryId) },
    key,
    record.ciphertext,
  );
  const parsed: unknown = JSON.parse(new TextDecoder().decode(plaintext));
  if (!isRecord(parsed)
    || parsed.version !== 1
    || parsed.ownerId !== ownerId
    || parsed.entryId !== record.entryId
    || typeof parsed.requestId !== "string"
    || typeof parsed.body !== "string"
    || typeof parsed.createdAt !== "string") {
    throw new Error("OUTBOX_RECORD_INVALID");
  }
  const entry = parsed as NoorDurableOutboxEntry;
  if (Object.hasOwn(parsed, "queue")) validateQueuedEntry(entry);
  return entry;
}

const COMPLETION_ID = /^client-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
const QUEUE_STATUSES = new Set(["Completed", "Missed", "Pending", "Planned", "InProgress"]);
// Bound local work; never evict an existing entry to make room.
const MAX_OWNER_QUEUE_RECORDS = 128;
const MAX_LOCAL_CAS_ATTEMPTS = 4;

type CompletionCommand = Extract<NoorPersonalCommandInput, {type: "set-execution-completed" | "correct-historical-execution"}>;
function queueDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function completionBody(body: string): CompletionCommand | null {
  try {
    const c: unknown = JSON.parse(body);
    if (!isRecord(c) || typeof c.executionId !== "string" || !c.executionId || c.executionId.length > 256 || typeof c.completed !== "boolean") return null;
    const keys = Object.keys(c).sort().join(",");
    if (c.type === "set-execution-completed" && (keys === "completed,executionId,type" || isConditionalCompletion(c))) return c as CompletionCommand;
    if (c.type === "correct-historical-execution" && keys === "completed,executionId,expectedStatus,localDate,type" && queueDate(c.localDate) && typeof c.expectedStatus === "string" && QUEUE_STATUSES.has(c.expectedStatus)) return c as CompletionCommand;
    return null;
  } catch { return null; }
}
function validateQueuedEntry(entry: NoorDurableOutboxEntry): CompletionCommand {
  const q = entry.queue, c = completionBody(entry.body);
  if (!isRecord(q) || Object.keys(q).sort().join(",") !== "date,expectedStatus,kind,predecessorId,state" ||
      (q.state !== "queued" && q.state !== "possibly-dispatched") || !queueDate(q.date) ||
      (q.kind !== "Task" && q.kind !== "Habit") || typeof q.expectedStatus !== "string" || !QUEUE_STATUSES.has(q.expectedStatus) ||
      !(q.predecessorId === null || (typeof q.predecessorId === "string" && /^[a-zA-Z0-9._:-]{1,160}$/u.test(q.predecessorId) && q.predecessorId !== entry.entryId)) ||
      !COMPLETION_ID.test(entry.requestId) || entry.entryId !== entry.requestId || !c ||
      (c.type === "correct-historical-execution" && (c.localDate !== q.date || c.expectedStatus !== q.expectedStatus))) throw new Error("OUTBOX_QUEUE_RECORD_INVALID");
  validateNoorDurableOutboxEntry(entry.ownerId, {requestId: entry.requestId, body: entry.body, requiresAtomic: true}, c, entry.entryId, entry.createdAt);
  return c;
}
export function noorOutboxPhase(entry: NoorDurableOutboxEntry): "queued" | "possibly-dispatched" {
  if (entry.queue) validateQueuedEntry(entry);
  return entry.queue?.state === "queued" ? "queued" : "possibly-dispatched";
}
async function readOwnerRecords(db: IDBDatabase, ownerId: string): Promise<EncryptedRecord[]> {
  const tx = db.transaction(ENTRY_STORE, "readonly");
  const [records] = await Promise.all([
    request(tx.objectStore(ENTRY_STORE).index("by-owner").getAll(ownerId)) as Promise<EncryptedRecord[]>, transactionDone(tx),
  ]);
  return records;
}
async function encryptRecord(entry: NoorDurableOutboxEntry, key: CryptoKey): Promise<EncryptedRecord> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({name: "AES-GCM", iv, additionalData: additionalData(entry.ownerId, entry.entryId)}, key, new TextEncoder().encode(JSON.stringify(entry)));
  return {ownerId: entry.ownerId, entryId: entry.entryId, iv: iv.buffer, ciphertext, version: 1};
}
function sameBytes(a: ArrayBuffer, b: ArrayBuffer): boolean {
  const x = new Uint8Array(a), y = new Uint8Array(b);
  return x.length === y.length && x.every((value, i) => value === y[i]);
}
function sameRecords(a: readonly EncryptedRecord[], b: readonly EncryptedRecord[]): boolean {
  return a.length === b.length && a.every((row, i) => {
    const other = b[i];
    return !!other && row.ownerId === other.ownerId && row.entryId === other.entryId && row.version === other.version && sameBytes(row.iv, other.iv) && sameBytes(row.ciphertext, other.ciphertext);
  });
}
// Crypto is deliberately outside the transaction. Read+compare+write occur in
// one IDB transaction, with the write issued synchronously inside onsuccess.
// No network call, and no reversion from possibly-dispatched to queued.
async function compareAndStore(db: IDBDatabase, owner: string, expected: readonly EncryptedRecord[], replacement: EncryptedRecord): Promise<boolean> {
  const tx = db.transaction(ENTRY_STORE, "readwrite"), done = transactionDone(tx);
  const store = tx.objectStore(ENTRY_STORE);
  let changed = false;
  const read = store.index("by-owner").getAll(owner);
  read.onsuccess = () => {
    if (!sameRecords(expected, read.result as EncryptedRecord[])) return;
    store.put(replacement);
    changed = true;
  };
  await done;
  return changed;
}
function sameTarget(entry: NoorDurableOutboxEntry, command: CompletionCommand): boolean {
  // Be conservative about a legacy record whose date is unknown. All records
  // with the same execution ID fence one another, even across a day boundary.
  const parsed = completionBody(entry.body);
  if (parsed) return parsed.executionId === command.executionId;
  // Other allowlisted mutations of this occurrence are dependencies, too.
  try { const raw: unknown = JSON.parse(entry.body); return isRecord(raw) && (raw.executionId === command.executionId || raw.habitExecutionId === command.executionId); }
  catch { return true; }
}
function desiredStatus(command: CompletionCommand, kind: NoorCompletionQueueContext["kind"]): NoorCompletionQueueContext["expectedStatus"] {
  return command.completed ? "Completed" : command.type === "correct-historical-execution" ? "Missed" : kind === "Task" ? "Planned" : "Pending";
}
/** Accept a completion intent durably before dispatch. Only the current tail of
 * a same-target chain can be extended; every accepted intent is retained. */
export async function enqueueNoorCompletion(
  owner: string, intent: R386CommandIntent, context: NoorCompletionQueueContext,
  factory: IDBFactory = indexedDB,
): Promise<NoorDurableOutboxEntry> {
  const command = completionBody(intent.body);
  if (!command || !intent.requestId) throw new Error("OUTBOX_QUEUE_RECORD_INVALID");
  const base = validateNoorDurableOutboxEntry(owner, intent, command, intent.requestId);
  const db = await openDatabase(factory);
  try {
    const key = await getOwnerKey(db, owner);
    for (let attempt = 0; attempt < MAX_LOCAL_CAS_ATTEMPTS; attempt++) {
      const records = await readOwnerRecords(db, owner);
      if (records.length >= MAX_OWNER_QUEUE_RECORDS) throw new Error("OUTBOX_QUEUE_CAPACITY");
      const entries = await Promise.all(records.map(record => decodeRecord(record, owner, key)));
      if (entries.some(e => e.entryId === base.entryId)) throw new Error("OUTBOX_QUEUE_ID_EXISTS");
      const related: NoorDurableOutboxEntry[] = entries.filter(e => sameTarget(e, command));
      const parents = new Set(related.map(e => e.queue?.predecessorId).filter(Boolean));
      const tails: NoorDurableOutboxEntry[] = related.filter(e => !parents.has(e.entryId));
      if (related.length && tails.length !== 1) throw new Error("OUTBOX_QUEUE_DEPENDENCY_AMBIGUOUS");
      const tail: NoorDurableOutboxEntry | undefined = tails[0];
      const previous: CompletionCommand | null | undefined = tail && completionBody(tail.body);
      if (tail && (!previous || previous.type !== command.type || (tail.queue && (tail.queue.date !== context.date || tail.queue.kind !== context.kind)) ||
          (previous.type === "correct-historical-execution" && previous.localDate !== context.date) || desiredStatus(previous, context.kind) !== context.expectedStatus)) throw new Error("OUTBOX_QUEUE_DEPENDENCY_CONFLICT");
      const entry: NoorDurableOutboxEntry = {...base, queue: {...context, state: "queued", predecessorId: tail?.entryId ?? null}};
      validateQueuedEntry(entry);
      if (await compareAndStore(db, owner, records, await encryptRecord(entry, key))) return entry;
    }
    throw new Error("OUTBOX_QUEUE_CONTENTION");
  } finally { db.close(); }
}
export type NoorCompletionClaimProof = NoorCompletionQueueContext & Readonly<{
  ownerId: string;
  executionId: string;
  todayDate: string;
  conditional?: ConditionalCompletion;
}>;
export type NoorCompletionClaim = Readonly<{kind: "claimed"; entry: NoorDurableOutboxEntry; settle(isCurrent: () => boolean): Promise<boolean>}> | Readonly<{kind: "missing" | "uncertain" | "dependency" | "projection" | "stale" | "contention"}>;
/** Claim once, only after the caller obtains a fresh canonical owner-scoped
 * projection and revalidates the mounted session. A claimed request is
 * ambiguous even if the browser closes before sending; never auto-replay it. */
export async function claimNoorCompletion(
  owner: string, entryId: string, proof: NoorCompletionClaimProof, isCurrent: () => boolean,
  factory: IDBFactory = indexedDB,
): Promise<NoorCompletionClaim> {
  if (!isCurrent() || proof.ownerId !== owner) return {kind: "stale"};
  const db = await openDatabase(factory);
  try {
    const key = await getOwnerKey(db, owner);
    for (let attempt = 0; attempt < MAX_LOCAL_CAS_ATTEMPTS; attempt++) {
      if (!isCurrent()) return {kind: "stale"};
      const records = await readOwnerRecords(db, owner);
      if (records.length > MAX_OWNER_QUEUE_RECORDS) return {kind: "dependency"};
      const entries = await Promise.all(records.map(record => decodeRecord(record, owner, key)));
      const entry = entries.find(e => e.entryId === entryId);
      if (!entry) return {kind: "missing"};
      if (noorOutboxPhase(entry) !== "queued") return {kind: "uncertain"};
      const q = entry.queue!, command = validateQueuedEntry(entry);
      if (!queueDate(proof.todayDate) || proof.executionId !== command.executionId || proof.date !== q.date || proof.kind !== q.kind || proof.expectedStatus !== q.expectedStatus ||
          (command.type === "set-execution-completed" ? q.date !== proof.todayDate : q.date >= proof.todayDate)) return {kind: "projection"};
      const related = entries.filter(e => e.entryId !== entryId && sameTarget(e, command));
      // Every other same-target entry must be a descendant of this one. A
      // retained predecessor/legacy ambiguity/branch/cycle blocks dispatch.
      const parentIds = related.map(e => e.queue?.predecessorId);
      if (parentIds.some(id => !id) || new Set(parentIds).size !== parentIds.length) return {kind: "dependency"};
      const remaining = new Set(related.map(e => e.entryId));
      const descendants = new Set([entryId]);
      while (remaining.size) {
        const before = remaining.size;
        for (const e of related) if (remaining.has(e.entryId) && e.queue?.predecessorId && descendants.has(e.queue.predecessorId)) {
          if (noorOutboxPhase(e) !== "queued") return {kind: "dependency"};
          descendants.add(e.entryId); remaining.delete(e.entryId);
        }
        if (remaining.size === before) return {kind: "dependency"};
      }
      const conditional = proof.conditional;
      if (conditional && (command.type !== "set-execution-completed" || !isConditionalCompletion(conditional) ||
          conditional.executionId !== command.executionId || conditional.completed !== command.completed ||
          conditional.expectedStatus !== q.expectedStatus)) return {kind: "projection"};
      const claimed: NoorDurableOutboxEntry = {
        ...entry, body: conditional ? JSON.stringify(conditional) : entry.body,
        queue: {...q, state: "possibly-dispatched"},
      };
      const encrypted = await encryptRecord(claimed, key);
      if (!isCurrent()) return {kind: "stale"};
      if (await compareAndStore(db, owner, records, encrypted)) {
        if (!isCurrent()) return {kind: "stale"};
        return {kind: "claimed", entry: claimed, async settle(stillCurrent) {
          if (!stillCurrent()) return false;
          const settlementDb = await openDatabase(factory);
          try { return await deleteExactClaim(settlementDb, encrypted, stillCurrent); }
          finally { settlementDb.close(); }
        }};
      }
    }
    return {kind: "contention"};
  } finally { db.close(); }
}

// A fresh claim has the exact ciphertext confirmed by compareAndStore. A
// recovered claim first authenticates the ciphertext read from IndexedDB.
async function deleteExactClaim(db: IDBDatabase, expected: EncryptedRecord, isCurrent: () => boolean): Promise<boolean> {
  const tx = db.transaction(ENTRY_STORE, "readwrite"), done = transactionDone(tx);
  const store = tx.objectStore(ENTRY_STORE), key = [expected.ownerId, expected.entryId];
  const read = store.get(key);
  let removed = false;
  read.onsuccess = () => {
    const actual = read.result as EncryptedRecord | undefined;
    if (!isCurrent() || !actual || !sameRecords([expected], [actual])) return;
    store.delete(key);
    removed = true;
  };
  await done;
  return removed;
}

/** Delete only the exact claimed ciphertext after the caller proved its outcome.
 * Never delete a queued intent or overwrite a changed record from another tab. */
export async function settleNoorClaimedCompletion(
  entry: NoorDurableOutboxEntry, isCurrent: () => boolean,
  factory: IDBFactory = indexedDB,
): Promise<boolean> {
  if (!entry.queue || noorOutboxPhase(entry) !== "possibly-dispatched" || !isCurrent()) return false;
  const db = await openDatabase(factory);
  try {
    const key = await getOwnerKey(db, entry.ownerId);
    const readTx = db.transaction(ENTRY_STORE, "readonly");
    const [old] = await Promise.all([
      request(readTx.objectStore(ENTRY_STORE).get([entry.ownerId, entry.entryId])) as Promise<EncryptedRecord | undefined>, transactionDone(readTx),
    ]);
    if (!old) return false;
    const decoded = await decodeRecord(old, entry.ownerId, key);
    if (JSON.stringify(decoded) !== JSON.stringify(entry) || !isCurrent()) return false;
    return await deleteExactClaim(db, old, isCurrent);
  } finally { db.close(); }
}
