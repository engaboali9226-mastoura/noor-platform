import {withNoorDeadline} from "./noor-transport-deadline.js";
import {readNoorResumeToday} from "./noor-resume-transport.js";
import type {PrayerKeyR331,PrayerModeR331,PrayerTimingR331} from "../../noor-personal/src/domain/completion-r331.js";
export type NoorQuranHabitPlanR289=Readonly<{anchorDate:string;firstQuarter:number;repeatOccurrences:number}>;
export type NoorCountdownPlanR301=Readonly<{kind:"task"|"event"|"appointment";date:string;time:string}>;
export type NoorBeveragePlanR294=Readonly<{targetServings:number;servingMl?:number;kind?:"coffee"|"tea"|"other";sleepTime?:string}>;
export type NoorTaskSessionDraft = Readonly<{id:string;title:string;objective:string;target:number|null;rangeStart:number|null;rangeEnd:number|null;scheduledDate?:string|null}>;
export type NoorTaskSessionPlanDraft = Readonly<{distribution:"equal"|"custom";sessions:readonly NoorTaskSessionDraft[]}>;

export type NoorPersonalTodayResult =
  | {
      readonly kind: "success";
      readonly today: unknown;
    }
  | {
      readonly kind: "setup-required";
    }
  | {
      readonly kind: "unavailable";
      readonly rejectionStatus?:401|403;
    };

export type NoorPersonalWorkspaceResult =
  | {
      readonly kind: "success";
      readonly workspace: unknown;
    }
  | {
      readonly kind: "unavailable";
      readonly rejectionStatus?:401|403;
    };

export type NoorPersonalCommandInput =
  | Readonly<{type:"initialize-personal-profile-r321";city:"riyadh"|"cairo"|"dubai"|"london";calculationMethod:"UmmAlQura"|"Egyptian"|"MuslimWorldLeague"|"Karachi"|"NorthAmerica"}>
  | Readonly<{type:"set-personal-profile";expectedUpdatedAt:string|null;displayName:string;avatarUrl:string|null;birthDate:string|null}>
  | Readonly<{type:"create-historical-event";id:string;calendar:"gregorian"|"hijri";year:number|null;month:number;day:number;title:string;details:string;source:string;enabled:boolean}>
  | Readonly<{type:"update-historical-event";eventId:string;expectedUpdatedAt:string;calendar:"gregorian"|"hijri";year:number|null;month:number;day:number;title:string;details:string;source:string;enabled:boolean}>
  | Readonly<{type:"delete-historical-event";eventId:string;expectedUpdatedAt:string}>
  | Readonly<{type:"observe-notification";id:string;kind:"reminder"|"appointment";title:string;targetId:string;scheduledFor:string}>
  | Readonly<{type:"mark-notification-read";notificationId:string;expectedReadAt:string|null}>
  | import("../../noor-personal/src/domain/completion-r331.js").PrayerScoreApprovalR334
  | Readonly<{type:"recover-task-session-r331";executionId:string;localDate:string;performedOn?:string;taskSessionId:string;entryId:string;amount:number;note:string}>
  | Readonly<{type:"recover-historical-execution";executionId:string;localDate:string;performedOn?:string;expectedStatus:"Missed"|"Pending"|"Planned"|"InProgress"}>
  | Readonly<{type:"record-prayer-r331";localDate:string;key:PrayerKeyR331;mode:PrayerModeR331|null;timing:PrayerTimingR331|null;lateGroupExcuse?:"excused"|"unexcused";expectedRecordedAt:string|null;habitExecutionId?:string}>
  | Readonly<{type:"configure-reminder";definitionId:string;expectedRevisionId:string;
      plan:import("../../noor-personal/src/domain/reminder-plan-r314.js").NoorReminderPlanR314|null}>
  | Readonly<{type:"set-friday-mosque-hour";hour:1|2|3|4|5|null;expectedHour:1|2|3|4|5|null}>
  | Readonly<{type:"configure-task-sessions";definitionId:string;expectedRevisionId:string;plan:NoorTaskSessionPlanDraft|null}>
  | Readonly<{type:"edit-task-general-note";definitionId:string;expectedRevisionId:string;note:string}>
  | Readonly<{type:"edit-task-session-note";definitionId:string;taskSessionId:string;expectedRevision:number;note:string}>
  | Readonly<{type:"record-task-session-progress";executionId:string;taskSessionId:string;entryId:string;amount:number;note:string}>
  | Readonly<{type:"complete-task-session";executionId:string;taskSessionId:string;entryId:string}>
  | Readonly<{type:"adjust-beverage-serving";executionId:string;entryId:string;delta:1|-1;beverageTime?:string}>
   | Readonly<{type:"set-beverage-bedtime";sleepTime:string}>
  | Readonly<{type:"set-account-location";requestId:string;expectedRevisionId:string;city:{name:string;country:string;latitude:number;longitude:number;timeZone:string}}>
  | Readonly<{type:"rebalance-habit-weights";changes:readonly Readonly<{definitionId:string;expectedRevisionId:string;weight:number}>[]}>
  | Readonly<{type:"correct-historical-execution";executionId:string;localDate:string;expectedStatus:"Completed"|"Missed"|"Pending"|"Planned"|"InProgress";completed:boolean}>
  | Readonly<{type:"record-historical-progress";executionId:string;localDate:string;performedOn?:string;entryId:string;note:string;amount:number}>
  | Readonly<{type:"edit-activity-note";executionId:string;entryId:string;expectedNote:string;note:string|null}>
    | Readonly<{type:"reorder-display";scope:"Habit"|"Task"|"categories";expected:readonly string[];order:readonly string[]}>
    | Readonly<{type:"manage-category";action:"add"|"rename";name:string;previousName:string|null}>
  | Readonly<{type:"update-definition";weight?:number;definitionId:string;expectedRevisionId:string;kind:"Task"|"Habit";title:string;category:string;subcategory?:string;description?:string;startDate:string;endDate:string|null;scheduleKind:"OneTime"|"Daily"|"Weekdays";weekdays:readonly number[];importance:"Essential"|"Important"|"Supporting"|"Optional";timeOfDay?:string; quranPlan?:NoorQuranHabitPlanR289|null;beveragePlan?:NoorBeveragePlanR294|null;countdownPlan?:NoorCountdownPlanR301|null;measurement?:{target:number;unit:string};sessionPlan?:NoorTaskSessionPlanDraft|null}>
  | Readonly<{type:"finance";operation:FinanceOperation}>
  | Readonly<{ type: "record-activity"; executionId: string; entryId: string; note: string; amount: number; endReason: "achieved" | "expired" | "cancelled" | null }>
  | Readonly<{ type: "delete-definition"; definitionId: string; confirm: true }>
  | Readonly<{
      type: "create-definition";
      requestId?:string;
      weight?:number;
      timeOfDay?: string;
      quranPlan?: NoorQuranHabitPlanR289 | null;
      beveragePlan?: NoorBeveragePlanR294 | null;
      countdownPlan?: NoorCountdownPlanR301 | null;
      measurement?: { target: number; unit: string };
      sessionPlan?: NoorTaskSessionPlanDraft | null;
      kind: "Task" | "Habit";
      title: string;
      category: string;
      description?: string;
      subcategory?: string;
      startDate: string;
      endDate: string | null;
      scheduleKind: "OneTime" | "Daily" | "Weekdays";
      weekdays: readonly number[];
      importance: "Essential" | "Important" | "Supporting" | "Optional";
    }>
  | Readonly<{
      type: "set-definition-state";
      definitionId: string;
      state: "Active" | "Paused";
    }>
  | Readonly<{
      type: "archive-definition";
      definitionId: string;
    }>
  | Readonly<{
      type: "set-execution-completed";
      executionId: string;
      completed: boolean;
      expectedStatus?: import("../../noor-personal/src/domain/model.js").ExecutionStatus;
      expectedVersion?: number;
      expectedPersonalDayId?: string;
    }>;

export type NoorPersonalCommandResult =
  | "success"
  | "conflict"
  | "unavailable";

const inFlightTodayRequests =
  new WeakMap<typeof fetch, Promise<NoorPersonalTodayResult>>();

const inFlightWorkspaceRequests =
  new WeakMap<typeof fetch, Promise<NoorPersonalWorkspaceResult>>();

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object"
    && value !== null
    && !Array.isArray(value)
  );
}

function isTodayDashboard(
  value: unknown,
): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const required = [
    "personalDay",
    "islamicContext",
    "nextPrayer",
    "tasks",
    "habits",
    "automationPending",
  ];

  return (
    required.every(key => Object.hasOwn(value, key))
    && Array.isArray(value.tasks)
    && Array.isArray(value.habits)
    && typeof value.automationPending === "number"
    && Number.isInteger(value.automationPending)
    && value.automationPending >= 0
  );
}

function isWorkspace(
  value: unknown,
): boolean {
  return (
    isRecord(value)
    && Array.isArray(value.definitions)
    && isRecord(value.insights)
  );
}

function isJsonResponse(
  response: Response,
): boolean {
  return response.headers
    .get("content-type")
    ?.toLowerCase()
    .startsWith("application/json")
    ?? false;
}

// Same-origin, authenticated read capabilities only; never persist on disk.
const r386AtomicReaders=new WeakSet<typeof fetch>();
export function supportsR386AtomicSave(fetcher:typeof fetch=fetch):boolean{return r386AtomicReaders.has(fetcher);}
function observeR386Capability(response:Response,fetcher:typeof fetch):void{
 // Sticky during the loaded client lifetime: if a later response lacks the
 // header, do not downgrade an already-observed receipt requirement.
 if(response.headers.get("X-Noor-Atomic-Save")==="r386")r386AtomicReaders.add(fetcher);
}
async function fetchNoorPersonalTodayOnce(
  fetcher: typeof fetch, signal:AbortSignal,
): Promise<NoorPersonalTodayResult> {
  try {
    const response = await fetcher(
      "/api/noor/personal/today",
      {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: "{}",
        signal,
      },
    );

    if(signal.aborted)return {kind:"unavailable"};
    if(response.status===401||response.status===403)return {kind:"unavailable",rejectionStatus:response.status};
    if(response.status===200||response.status===409)observeR386Capability(response,fetcher);
    if (response.status === 409) {
      return {
        kind: "setup-required",
      };
    }

    if (!response.ok || !isJsonResponse(response)) {
      return {
        kind: "unavailable",
      };
    }

    const today = await response.json();
    if(signal.aborted)return {kind:"unavailable"};

    return isTodayDashboard(today)
      ? {
          kind: "success",
          today,
        }
      : {
          kind: "unavailable",
        };
  } catch {
    return {
      kind: "unavailable",
    };
  }
}

export function fetchNoorPersonalToday(
  fetcher: typeof fetch = fetch, timeoutMs=30000,
): Promise<NoorPersonalTodayResult> {
  const existing = inFlightTodayRequests.get(fetcher);

  if (existing) {
    return existing;
  }

  let pending: Promise<NoorPersonalTodayResult>;

  pending = withNoorDeadline<NoorPersonalTodayResult>(timeoutMs,signal=>fetchNoorPersonalTodayOnce(fetcher,signal),()=>({kind:"unavailable"}))
    .finally(
      () => {
        if (inFlightTodayRequests.get(fetcher) === pending) {
          inFlightTodayRequests.delete(fetcher);
        }
      },
    );

  inFlightTodayRequests.set(fetcher, pending);
  return pending;
}

async function fetchNoorPersonalWorkspaceOnce(
  fetcher: typeof fetch, signal:AbortSignal,
): Promise<NoorPersonalWorkspaceResult> {
  try {
    const response = await fetcher(
      "/api/noor/personal/workspace",
      {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: "{}",
        signal,
      },
    );

    if(signal.aborted)return {kind:"unavailable"};
    if(response.status===401||response.status===403)return {kind:"unavailable",rejectionStatus:response.status};
    if(response.status===200)observeR386Capability(response,fetcher);
    if (!response.ok || !isJsonResponse(response)) {
      return {
        kind: "unavailable",
      };
    }

    const workspace = await response.json();
    if(signal.aborted)return {kind:"unavailable"};

    return isWorkspace(workspace)
      ? {
          kind: "success",
          workspace,
        }
      : {
          kind: "unavailable",
        };
  } catch {
    return {
      kind: "unavailable",
    };
  }
}

export function fetchNoorPersonalWorkspace(
  fetcher: typeof fetch = fetch, timeoutMs=30000,
): Promise<NoorPersonalWorkspaceResult> {
  const existing = inFlightWorkspaceRequests.get(fetcher);

  if (existing) {
    return existing;
  }

  let pending: Promise<NoorPersonalWorkspaceResult>;

  pending = withNoorDeadline<NoorPersonalWorkspaceResult>(timeoutMs,signal=>fetchNoorPersonalWorkspaceOnce(fetcher,signal),()=>({kind:"unavailable"}))
    .finally(
      () => {
        if (inFlightWorkspaceRequests.get(fetcher) === pending) {
          inFlightWorkspaceRequests.delete(fetcher);
        }
      },
    );

  inFlightWorkspaceRequests.set(fetcher, pending);
  return pending;
}

/** R386 resume transport: only a validated embedded, owner-matched snapshot is ready.
 * Legacy split snapshots remain on the existing read path until their owner fence is reviewed. */
export function fetchNoorPersonalResumeToday(expectedOwner:string,signal:AbortSignal,fetcher:typeof fetch=fetch,timeoutMs=12000){
  return readNoorResumeToday({fetcher,signal,timeoutMs,expectedOwner,
    validate:(body:unknown)=>isRecord(body)&&isTodayDashboard(body)&&isRecord(body.personalDay)&&isWorkspace(body.workspace)?body:null,
    ownerOf:body=>isRecord(body.personalDay)&&typeof body.personalDay.userId==='string'?body.personalDay.userId:null,
    observeResponse:response=>{if(response.status===200||response.status===409)observeR386Capability(response,fetcher);},
  });
}
/** Legacy split reads must prove both snapshots belong to the mounted owner.
 * The actual workspace contract supplies finance.userId even for an empty ledger.
 * Do not expose either snapshot until both reads have succeeded. */
export async function fetchNoorPersonalResumeLegacy(expectedOwner:string,signal:AbortSignal,fetcher:typeof fetch=fetch,timeoutMs=12000){
  const observeResponse=(response:Response)=>{if(response.status===200||response.status===409)observeR386Capability(response,fetcher);};
  const workspaceOwner=(body:unknown)=>isRecord(body)&&isRecord(body.finance)&&typeof body.finance.userId==="string"?body.finance.userId:null;
  const first=await readNoorResumeToday({fetcher,signal,timeoutMs,expectedOwner,
    validate:(body:unknown)=>isRecord(body)&&isTodayDashboard(body)&&isRecord(body.personalDay)?body:null,
    ownerOf:body=>isRecord(body.personalDay)&&typeof body.personalDay.userId==="string"?body.personalDay.userId:null,observeResponse});
  if(first.kind!=="ready")return first;
  if(signal.aborted)return {kind:"cancelled"} as const;
  if(first.snapshot.workspace!==undefined){
    if(!isWorkspace(first.snapshot.workspace))return {kind:"terminal"} as const;
    if(workspaceOwner(first.snapshot.workspace)!==expectedOwner)return {kind:"owner-mismatch"} as const;
    return first;
  }
  // An atomic endpoint must not silently downgrade to split reads.
  if(supportsR386AtomicSave(fetcher))return {kind:"terminal"} as const;
  const second=await readNoorResumeToday({fetcher,signal,timeoutMs,expectedOwner,endpoint:"/api/noor/personal/workspace",
    validate:(body:unknown)=>isRecord(body)&&isWorkspace(body)?body:null,ownerOf:workspaceOwner,observeResponse});
  if(second.kind!=="ready")return second;
  if(signal.aborted)return {kind:"cancelled"} as const;
  if(supportsR386AtomicSave(fetcher))return {kind:"terminal"} as const;
  return {kind:"ready",snapshot:{...first.snapshot,workspace:second.snapshot}} as const;
}
export function invalidateNoorPersonalReads(fetcher:typeof fetch=fetch):void{inFlightTodayRequests.delete(fetcher);inFlightWorkspaceRequests.delete(fetcher);}
/** Refresh only the owner-scoped workspace after a rejected note mutation.
 * Invalidate any in-flight pre-conflict read so it cannot hide the newer note.
 * The UI keeps its mounted dirty textarea and renders a reviewable conflict.
 */
export function fetchLatestNoorPersonalWorkspaceAfterConflict(fetcher:typeof fetch=fetch):Promise<NoorPersonalWorkspaceResult>{
  invalidateNoorPersonalReads(fetcher);
  return fetchNoorPersonalWorkspace(fetcher);
}
export type NoorPersonalCommandReply = Readonly<{kind:NoorPersonalCommandResult;workspace?:unknown;executions?:unknown;personalDayId?:string|null;materializationRequired?:boolean;rejectionStatus?:400|401|403|405|413|415}>;
export type R386CommandIntent=Readonly<{requestId:string|null;body:string;requiresAtomic:boolean}>;
// Prepare once per explicit logical intent, not per fetch. Crypto is available
// on secure origins; preserve compatibility for legacy insecure test origins.
export function createR386CommandIntent(command:NoorPersonalCommandInput,fetcher:typeof fetch=fetch,requiresAtomic=supportsR386AtomicSave(fetcher)):R386CommandIntent{
 return Object.freeze({requestId:typeof globalThis.crypto?.randomUUID==="function"?"client-"+globalThis.crypto.randomUUID():null,body:JSON.stringify(command),requiresAtomic});
}
export function sendR386CommandIntentRaw(intent:R386CommandIntent,fetcher:typeof fetch=fetch,signal?:AbortSignal):Promise<Response>{
 return fetcher("/api/noor/personal/command",{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json",...(intent.requestId?{"X-Noor-Request-Id":intent.requestId}:{}),...(intent.requiresAtomic?{"X-Noor-Require-Atomic-Save":"r386"}:{})},body:intent.body,...(signal?{signal}:{})});
}
export type R386ReceiptCheck="acknowledged"|"session-required"|"forbidden"|"unconfirmed";
export function inspectR386CommandReceipt(intent:R386CommandIntent,fetcher:typeof fetch=fetch,timeoutMs=12000):Promise<R386ReceiptCheck>{
 if(!intent.requiresAtomic||!intent.requestId||!/^client-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(intent.requestId))return Promise.resolve("unconfirmed");
 return withNoorDeadline<R386ReceiptCheck>(timeoutMs,async signal=>{
  try{
   const response=await fetcher("/api/noor/personal/command-receipt",{method:"POST",credentials:"same-origin",cache:"no-store",redirect:"error",headers:{"Content-Type":"application/json","X-Noor-Request-Id":intent.requestId!,"X-Noor-Require-Atomic-Save":"r386"},body:intent.body,signal});
   if(signal.aborted)return "unconfirmed";
   if(response.status===204&&response.headers.get("X-Noor-Receipt-Check")==="r386")return "acknowledged";
   if(response.status===401)return "session-required";
   if(response.status===403)return "forbidden";
   return "unconfirmed";
  }catch{return "unconfirmed";}
 },()=>"unconfirmed");
}
export async function sendR386CommandIntent(intent:R386CommandIntent,fetcher:typeof fetch=fetch,timeoutMs?:number):Promise<NoorPersonalCommandReply>{
 let acknowledged=false;
 const attempt=async(signal?:AbortSignal):Promise<NoorPersonalCommandReply>=>{
 try{
  const response=await sendR386CommandIntentRaw(intent,fetcher,signal);
  if(signal?.aborted)return {kind:"unavailable"};
  if(response.status===200||response.status===204)acknowledged=true;
  if(response.status===204){invalidateNoorPersonalReads(fetcher);return {kind:"success"};}
  if(response.status===200){
   invalidateNoorPersonalReads(fetcher);
   // Acknowledged saves stay successful even if response projection cannot be decoded.
   try{const body:unknown=await response.json();if(signal?.aborted)return {kind:"success"};if(isRecord(body)&&isWorkspace(body.workspace)&&Array.isArray(body.executions)&&(body.personalDayId===null||typeof body.personalDayId==="string")&&typeof body.materializationRequired==="boolean")return {kind:"success",workspace:body.workspace,executions:body.executions,personalDayId:body.personalDayId,materializationRequired:body.materializationRequired};}catch{}
   return {kind:"success"};
  }
  // A rejection describes this attempt, not an earlier ambiguous commit.
  if(response.status===400||response.status===401||response.status===403||response.status===405||response.status===413||response.status===415)return {kind:"unavailable",rejectionStatus:response.status};
  return {kind:response.status===409?"conflict":"unavailable"};
 }catch{return {kind:acknowledged?"success":"unavailable"};}
 };
 // Only receipt-backed writes are bounded here. Never automatically replay.
 // After a 200/204 the write is acknowledged even if projection parsing stalls.
 return intent.requiresAtomic&&intent.requestId&&timeoutMs!==undefined
   ?withNoorDeadline<NoorPersonalCommandReply>(timeoutMs,attempt,()=>({kind:acknowledged?"success":"unavailable"}))
   :attempt();
}
// Existing callers pass a new command object for a new user intent. Retain
// identity on ambiguous results only while that exact object remains alive.
// Never deduplicate by serialized content, never auto-retry, never use storage.
const pendingR386Intents=new WeakMap<typeof fetch,WeakMap<NoorPersonalCommandInput,R386CommandIntent>>();
export async function sendNoorPersonalCommandDetailed(command:NoorPersonalCommandInput,fetcher:typeof fetch=fetch):Promise<NoorPersonalCommandReply>{
 try{
  let pending=pendingR386Intents.get(fetcher);
  if(!pending){pending=new WeakMap();pendingR386Intents.set(fetcher,pending);}
  let intent=pending.get(command);
  if(!intent){intent=createR386CommandIntent(command,fetcher);pending.set(command,intent);}
  else if(JSON.stringify(command)!==intent.body)return {kind:"conflict"};
  const result=await sendR386CommandIntent(intent,fetcher);
  if(result.kind!=="unavailable"&&pending.get(command)===intent)pending.delete(command);
  return result;
 }catch{return {kind:"unavailable"};}
}
export function prepareR386NoorPersonalCommand(command:NoorPersonalCommandInput,fetcher:typeof fetch=fetch){
 const intent=createR386CommandIntent(command,fetcher,true);
 if(!intent.requestId)throw Error("R386_SECURE_RANDOM_REQUIRED");
 return Object.freeze({requestId:intent.requestId,send:()=>sendR386CommandIntent(intent,fetcher)});
}
export async function sendNoorPersonalCommand(command:NoorPersonalCommandInput,fetcher:typeof fetch=fetch):Promise<NoorPersonalCommandResult>{return (await sendNoorPersonalCommandDetailed(command,fetcher)).kind;}

// NOOR_FINANCE_R68: amounts are integer halalas; transfers never count as spending.
export type FinanceAccountKind = "cash" | "bank" | "savings" | "emergency";
export interface FinanceAccount { readonly id:string; readonly name:string; readonly kind:FinanceAccountKind; readonly openingMinor:number; readonly date:string; }
export interface FinancePerson {readonly id:string;readonly name:string;readonly note:string;readonly archived?:true;}
export interface FinanceDebt {readonly personId?:string; readonly currency?:"SAR"|"EGP"; readonly id:string; readonly person:string; readonly direction:"receivable"|"payable"; readonly dueDate:string|null; readonly note:string; }
export type FinanceEntryKind = "income"|"expense"|"transfer"|"repay"|"lend"|"borrow"|"opening-receivable"|"opening-payable";
export interface FinanceEntry { readonly id:string; readonly kind:FinanceEntryKind; readonly amountMinor:number; readonly date:string; readonly accountId:string|null; readonly targetAccountId:string|null; readonly debtId:string|null; readonly category:string; readonly note:string; readonly createdAt:string; readonly corrections?:readonly {readonly at:string;readonly amountMinor:number;readonly date:string;readonly note:string;readonly reason:string;readonly dueDate?:string|null;readonly debtNote?:string}[]; readonly voidedAt?:string; readonly voidReason?:string; }
export interface FinanceLedger {readonly people?:readonly FinancePerson[]; readonly userId:string; readonly currency:"SAR"; readonly accounts:readonly FinanceAccount[]; readonly debts:readonly FinanceDebt[]; readonly entries:readonly FinanceEntry[]; readonly requests:readonly {readonly id:string;readonly body:string}[]; }
export type FinanceOperation =
 | Readonly<{action:"delete-person"|"archive-person"|"restore-person";id:string;personId:string|null;expectedName:string}>
 | Readonly<{action:"create-person";id:string;name:string;note:string}>
 | Readonly<{action:"edit-debt";id:string;debtId:string;expected:string;amountMinor:number;date:string;dueDate:string|null;note:string;reason:string}>
 | Readonly<{action:"edit-payment";id:string;entryId:string;expected:string;amountMinor:number;date:string;note:string;reason:string}>
 | Readonly<{action:"edit-person";id:string;personId:string|null;expectedName:string;expectedNote:string;name:string;note:string}>
 | Readonly<{action:"create-account";id:string;name:string;kind:FinanceAccountKind;openingMinor:number;date:string}>
 | Readonly<{action:"settle-debt";id:string;debtId:string;amountMinor:number;date:string;accountId:string|null;note:string}>
 | Readonly<{action:"create-debt";personId?:string;currency?:"SAR"|"EGP";id:string;person:string;direction:"receivable"|"payable";amountMinor:number;date:string;dueDate:string|null;accountId:string|null;note:string}>
 | Readonly<{action:"record-entry";id:string;kind:"income"|"expense"|"transfer"|"repay";amountMinor:number;date:string;accountId:string;targetAccountId:string|null;debtId:string|null;category:string;note:string}>
 | Readonly<{action:"void-entry";id:string;entryId:string;reason:string}>;


export function debtElapsedPeriod(start:string,end:string):{years:number;months:number;days:number;totalMonths:number}|null{
 const valid=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
 if(!valid(start)||!valid(end)||end<start)return null;
 const a=new Date(start+'T00:00:00Z'),b=new Date(end+'T00:00:00Z');
 const add=(n:number)=>{const y=a.getUTCFullYear()+Math.floor((a.getUTCMonth()+n)/12),m=(a.getUTCMonth()+n)%12;const last=new Date(0);last.setUTCFullYear(y,m+1,0);const result=new Date(0);result.setUTCFullYear(y,m,Math.min(a.getUTCDate(),last.getUTCDate()));result.setUTCHours(0,0,0,0);return result;};
 let totalMonths=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();if(add(totalMonths)>b)totalMonths--;
 return {years:Math.floor(totalMonths/12),months:totalMonths%12,days:Math.floor((b.getTime()-add(totalMonths).getTime())/86400000),totalMonths};
}

export interface FinanceSummary { readonly balances:Readonly<Record<string,number>>; readonly outstanding:Readonly<Record<string,number>>; readonly incomeMinor:number; readonly expenseMinor:number; readonly totalMinor:number; readonly receivableMinor:number; readonly payableMinor:number; }
export function financeEditToken(entry:FinanceEntry,debt?:FinanceDebt):string{return JSON.stringify([entry.id,entry.amountMinor,entry.date,entry.note,entry.corrections?.length??0,entry.voidedAt??null,debt?.dueDate??null,debt?.note??null]);}
export function financeSummary(ledger:FinanceLedger,month?:string):FinanceSummary {
 if(ledger.people!==undefined){if(!Array.isArray(ledger.people)||ledger.people.length>20000)throw new Error('FINANCE_INVALID_PEOPLE');const ids=new Set<string>(),names=new Set<string>();for(const person of ledger.people){if(!person||typeof person.id!=='string'||typeof person.name!=='string'||!person.name.trim()||person.name.length>100||typeof person.note!=='string'||person.note.length>1000||ids.has(person.id)||names.has(person.name))throw new Error('FINANCE_INVALID_PEOPLE');ids.add(person.id);names.add(person.name);}}
 const balances:Record<string,number>={},outstanding:Record<string,number>={};let incomeMinor=0,expenseMinor=0;
 const add=(record:Record<string,number>,key:string,amount:number)=>{if(!Object.hasOwn(record,key))throw new Error('FINANCE_REFERENCE_MISSING');const n=record[key]!+amount;if(!Number.isSafeInteger(n))throw new Error('FINANCE_AMOUNT_OVERFLOW');record[key]=n;};
 for(const a of ledger.accounts){if(Object.hasOwn(balances,a.id))throw new Error('FINANCE_DUPLICATE_ACCOUNT');balances[a.id]=a.openingMinor;}
 for(const d of ledger.debts){if(d.personId&&!ledger.people?.some(p=>p.id===d.personId&&p.name===d.person))throw new Error('FINANCE_PERSON_MISSING');if(d.currency!==undefined && d.currency!=='SAR' && d.currency!=='EGP')throw new Error('FINANCE_INVALID_CURRENCY');if(Object.hasOwn(outstanding,d.id))throw new Error('FINANCE_DUPLICATE_DEBT');outstanding[d.id]=0;}
 const debt=(id:string|null)=>{const d=ledger.debts.find(d=>d.id===id);if(!d)throw new Error('FINANCE_DEBT_MISSING');return d;};
 const entryIds=new Set<string>();
 for(const e of ledger.entries){if(entryIds.has(e.id))throw new Error('FINANCE_DUPLICATE_ENTRY');entryIds.add(e.id);if(e.voidedAt)continue;
  if(e.kind==='income'){add(balances,e.accountId!,e.amountMinor);if(!month || e.date.startsWith(month))incomeMinor+=e.amountMinor;}
  if(e.kind==='expense'){add(balances,e.accountId!,-e.amountMinor);if(!month || e.date.startsWith(month))expenseMinor+=e.amountMinor;}
  if(e.kind==='transfer'){add(balances,e.accountId!,-e.amountMinor);add(balances,e.targetAccountId!,e.amountMinor);}
  if(['lend','borrow','opening-receivable','opening-payable'].includes(e.kind)){const d=debt(e.debtId);add(outstanding,d.id,e.amountMinor);if(e.accountId){if((d.currency??'SAR')!=='SAR')throw new Error('FINANCE_CURRENCY_MISMATCH');add(balances,e.accountId,e.kind==='lend'?-e.amountMinor:e.amountMinor);}}
  if(e.kind==='repay'){const d=debt(e.debtId);add(outstanding,d.id,-e.amountMinor);if(e.accountId){if((d.currency??'SAR')!=='SAR')throw new Error('FINANCE_CURRENCY_MISMATCH');add(balances,e.accountId,d.direction==='receivable'?e.amountMinor:-e.amountMinor);}}
 }
 if(Object.values(balances).some(v=>v<0) || Object.values(outstanding).some(v=>v<0))throw new Error('FINANCE_INSUFFICIENT_BALANCE_OR_OVERPAYMENT');
 for(const currency of ['SAR','EGP']){const total=ledger.debts.filter(d=>(d.currency??'SAR')===currency).reduce((sum,d)=>sum+outstanding[d.id]!,0);if(!Number.isSafeInteger(total))throw new Error('FINANCE_AMOUNT_OVERFLOW');}
 const totalMinor=Object.values(balances).reduce((a,b)=>a+b,0);
 const receivableMinor=ledger.debts.filter(d=>d.direction==='receivable'&&(d.currency??'SAR')==='SAR').reduce((s,d)=>s+outstanding[d.id]!,0),payableMinor=ledger.debts.filter(d=>d.direction==='payable'&&(d.currency??'SAR')==='SAR').reduce((s,d)=>s+outstanding[d.id]!,0);
 if([incomeMinor,expenseMinor,totalMinor,receivableMinor,payableMinor].some(n=>!Number.isSafeInteger(n)))throw new Error('FINANCE_AMOUNT_OVERFLOW');
 return {balances,outstanding,incomeMinor,expenseMinor,totalMinor,receivableMinor,payableMinor};
}
