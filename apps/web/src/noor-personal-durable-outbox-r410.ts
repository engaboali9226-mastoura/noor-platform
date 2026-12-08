/**
 * Encrypted, owner-scoped browser outbox for receipt-backed personal commands.
 *
 * This module is intentionally not a generic persistence layer: callers must
 * provide an immutable R386 command intent, and only an explicit allow-list of
 * replay-safe command types is accepted. Auth, journal, notes, finance, profile,
 * and administrative commands are deliberately excluded.
 */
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

export type NoorDurableOutboxEntry = Readonly<{
  version: 1;
  ownerId: string;
  entryId: string;
  requestId: string;
  body: string;
  createdAt: string;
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

function additionalData(ownerId: string, entryId: string): Uint8Array {
  return new TextEncoder().encode(`noor-outbox:v1:${ownerId}:${entryId}`);
}

export async function putNoorDurableOutboxEntry(
  entry: NoorDurableOutboxEntry,
  factory: IDBFactory = indexedDB,
): Promise<void> {
  const db = await openDatabase(factory);
  try {
    const key = await getOwnerKey(db, entry.ownerId);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(entry));
    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: additionalData(entry.ownerId, entry.entryId) },
      key,
      plaintext,
    );
    const tx = db.transaction(ENTRY_STORE, "readwrite");
    const done = transactionDone(tx);
    tx.objectStore(ENTRY_STORE).put({
      ownerId: entry.ownerId, entryId: entry.entryId,
      iv: iv.buffer, ciphertext, version: 1,
    } satisfies EncryptedRecord);
    await done;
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
      entries.push(parsed as NoorDurableOutboxEntry);
    }
    return entries.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } finally { db.close(); }
}

export async function deleteNoorDurableOutboxEntry(
  ownerId: string,
  entryId: string,
  factory: IDBFactory = indexedDB,
): Promise<void> {
  const db = await openDatabase(factory);
  try {
    const tx = db.transaction(ENTRY_STORE, "readwrite");
    const done = transactionDone(tx);
    tx.objectStore(ENTRY_STORE).delete([ownerId, entryId]);
    await done;
  } finally { db.close(); }
}
