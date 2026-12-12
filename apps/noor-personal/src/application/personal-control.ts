import { measuredRecoveryTargetR288, measuredRecoveryRemainingR288, measuredRecoveryScoreR288, measuredRecoveryBaselineR288, projectPrayerAchievementPeriodR334, parsePrayerScoreApprovalR334,issuePrayerScoreSnapshotR334,ordinaryWeightPermittedR334,type PrayerScoreApprovalR334,type PrayerScoreSnapshotR334,prayerScoreFromTrustedDayR334, validPrayerScoreSnapshotR334, type PrayerDayScoreR334, R331_PRAYERS, recoveryCreditR331, recoveryCreditR367, canRecoverDueDate, RECOVERY_LOOKBACK_DAYS, completedShareR331, prayerHabitCandidateR334, validPrayerRecordR331, type PrayerKeyR331, type PrayerModeR331, type PrayerTimingR331, type PrayerRecordR331 } from "../domain/completion-r331.js";
const DEFAULT_PERSONAL_CATEGORIES=["الصحة والرياضة","العبادات","العمل","التعلم","الأسرة","الشؤون الشخصية","الأدوية والمكملات الغذائية"] as const;
import { IntlTimeZoneAdapter } from "../domain/time.js";
import { validPersonalAvatar } from "../domain/personal-records.js";
import {parseNoorReminderPlanR314,type NoorReminderPlanR314} from "../domain/reminder-plan-r314.js";
import { taskSessionRecoveryDueR288, prepareTaskSessionPlan, sessionProgress, sessionStatus, sessionQuantity, sessionDayCredit, sessionEventCredit, sessionAchievementShare, sessionAchievementOnDate, recordedSessionAchievement, isPageUnit, validSessionDateR286, assertTaskSessionDatesMatchParentR286, sessionScheduledOnDateR286, type TaskSessionPlanDraft } from "../domain/task-sessions.js";
import { applyFinanceOperation, emptyFinanceLedger, parseFinanceOperation, type FinanceOperation, type FinanceLedger } from "../domain/model.js";
import type {
    AutomationOutboxEvent,
    DailyExecutionInstance,
    DefinitionKind,
    ExecutionDefinition,
    ExecutionStatus,
    ImportanceLevel,
    QuranHabitPlan,
    BeverageHabitPlan,
    CountdownPlan,
    LocalDate,
    PersonalHistoricalEvent,
    PersonalNotificationHistoryEntry,
    PersonalProfile,
    PersonalDay,
    Schedule,
} from "../domain/model.js";

import type {
    ClockPort,
    FoundationTransaction,
    IdGeneratorPort,
    LocalTransactionPort,
    PersonalFoundationSnapshotPort,
    FridayMosqueHour,
    FridayMosqueVisit,
} from "../ports.js";

function orderedDefinitions(definitions:readonly ExecutionDefinition[]):ExecutionDefinition[]{
    return [...definitions].sort((a,b)=>(a.displayOrder??Number.MAX_SAFE_INTEGER)-(b.displayOrder??Number.MAX_SAFE_INTEGER)||(a.category??"عام").localeCompare(b.category??"عام","ar")||a.kind.localeCompare(b.kind)||a.title.localeCompare(b.title,"ar")||a.id.localeCompare(b.id));
}
function categoryNames(snapshot:Pick<PersonalFoundationSnapshotPort,"getCategories"|"listDefinitions">,userId:string):string[]{return [...new Set([...(snapshot.getCategories?.(userId)??DEFAULT_PERSONAL_CATEGORIES),...snapshot.listDefinitions(userId).map(d=>d.category??"عام")])];}

export type PersonalCommand =
    | Readonly<{type:"set-personal-profile";expectedUpdatedAt:string|null;displayName:string;avatarUrl:string|null;birthDate:LocalDate|null}>
    | Readonly<{type:"create-historical-event";id:string;calendar:"gregorian"|"hijri";year:number|null;month:number;day:number;title:string;details:string;source:string;enabled:boolean}>
    | Readonly<{type:"update-historical-event";eventId:string;expectedUpdatedAt:string;calendar:"gregorian"|"hijri";year:number|null;month:number;day:number;title:string;details:string;source:string;enabled:boolean}>
    | Readonly<{type:"delete-historical-event";eventId:string;expectedUpdatedAt:string}>
    | Readonly<{type:"observe-notification";id:string;kind:"reminder"|"appointment";title:string;targetId:string;scheduledFor:string}>
    | Readonly<{type:"mark-notification-read";notificationId:string;expectedReadAt:string|null}>
    | PrayerScoreApprovalR334
    | Readonly<{type:"recover-task-session-r331";executionId:string;localDate:LocalDate;performedOn?:LocalDate;taskSessionId:string;entryId:string;amount:number;note:string}>
    | Readonly<{type:"recover-historical-execution";executionId:string;localDate:LocalDate;performedOn?:LocalDate;expectedStatus:ExecutionStatus}>
    | Readonly<{type:"record-prayer-r331";localDate:LocalDate;key:PrayerKeyR331;mode:PrayerModeR331|null;timing:PrayerTimingR331|null;lateGroupExcuse?:"excused"|"unexcused";expectedRecordedAt:string|null;habitExecutionId?:string}>
    | Readonly<{type:"configure-reminder";definitionId:string;expectedRevisionId:string;plan:NoorReminderPlanR314|null}>
    | Readonly<{type:"set-friday-mosque-hour";hour:FridayMosqueHour|null;expectedHour:FridayMosqueHour|null}>
    | Readonly<{type:"configure-task-sessions";definitionId:string;expectedRevisionId:string;plan:TaskSessionPlanDraft|null}>
    | Readonly<{type:"edit-task-general-note";definitionId:string;expectedRevisionId:string;note:string}>
    | Readonly<{type:"edit-task-session-note";definitionId:string;taskSessionId:string;expectedRevision:number;note:string}>
    | Readonly<{type:"record-task-session-progress";executionId:string;taskSessionId:string;entryId:string;amount:number;note:string}>
    | Readonly<{type:"complete-task-session";executionId:string;taskSessionId:string;entryId:string}>
    | Readonly<{type:"adjust-beverage-serving";executionId:string;entryId:string;delta:1|-1;beverageTime?:string}>
     | Readonly<{type:"set-beverage-bedtime";sleepTime:string}>
    | Readonly<{type:"set-account-location";requestId:string;expectedRevisionId:string;city:{name:string;country:string;latitude:number;longitude:number;timeZone:string}}>
    | Readonly<{type:"correct-historical-execution";executionId:string;localDate:LocalDate;expectedStatus:ExecutionStatus;completed:boolean}>
    | Readonly<{type:"record-historical-progress";executionId:string;localDate:LocalDate;performedOn?:LocalDate;entryId:string;note:string;amount:number}>
    | Readonly<{type:"edit-activity-note";executionId:string;entryId:string;expectedNote:string;note:string|null}>
    | Readonly<{type:"rebalance-habit-weights";changes:readonly Readonly<{definitionId:string;expectedRevisionId:string;weight:number}>[]}>
    | Readonly<{type:"reorder-display";scope:"Habit"|"Task"|"categories";expected:readonly string[];order:readonly string[]}>
    | Readonly<{type:"manage-category"; action:"add"|"rename"; name:string; previousName:string|null}>
    | Readonly<{type:"update-definition";weight?:number;definitionId:string;expectedRevisionId:string;kind:DefinitionKind;title:string;category:string;subcategory?:string;description?:string;startDate:LocalDate;endDate:LocalDate|null;scheduleKind:Schedule["kind"];weekdays:readonly number[];importance:ImportanceLevel;timeOfDay?:string;quranPlan?:QuranHabitPlan|null;beveragePlan?:BeverageHabitPlan|null;countdownPlan?:CountdownPlan|null;measurement?:{readonly target:number;readonly unit:string};sessionPlan?:TaskSessionPlanDraft|null}>
    | Readonly<{type:"finance";operation:FinanceOperation}>
    | Readonly<{ type: "record-activity"; executionId: string; entryId: string; note: string; amount: number; endReason: "achieved" | "expired" | "cancelled" | null }>
    | Readonly<{ readonly type: "delete-definition"; readonly definitionId: string; readonly confirm: true }>
    | Readonly<{
        readonly type: "create-definition";
        readonly requestId?: string;
        readonly weight?: number;
        readonly timeOfDay?: string;
        readonly quranPlan?: QuranHabitPlan | null;
        readonly beveragePlan?: BeverageHabitPlan | null;
        readonly countdownPlan?: CountdownPlan | null;
        readonly measurement?: { readonly target: number; readonly unit: string };
        readonly sessionPlan?: TaskSessionPlanDraft | null;
        readonly kind: DefinitionKind;
        readonly title: string;
        readonly category: string;
        readonly description?: string;
        readonly subcategory?: string;
        readonly startDate: LocalDate;
        readonly endDate: LocalDate | null;
        readonly scheduleKind: Schedule["kind"];
        readonly weekdays: readonly number[];
        readonly importance: ImportanceLevel;
    }>
    | Readonly<{
        readonly type: "set-definition-state";
        readonly definitionId: string;
        readonly state: "Active" | "Paused";
    }>
    | Readonly<{
        readonly type: "archive-definition";
        readonly definitionId: string;
    }>
    | Readonly<{
        readonly type: "set-execution-completed";
        readonly executionId: string;
        readonly completed: boolean;
        readonly expectedStatus?: ExecutionStatus;
        readonly expectedVersion?: number;
        readonly expectedPersonalDayId?: string;
    }>;

export interface PersonalPeriodInsight {
    readonly windowDays: number;
    readonly scheduled: number;
    readonly completed: number;
    readonly completionRate: number;
    readonly successfulDays: number;
}

export interface PersonalInsights {
    readonly currentLocalDate: LocalDate | null;
    readonly currentStreakDays: number;
    readonly bestStreakDays: number;
    readonly periods: Readonly<{
        week: PersonalPeriodInsight;
        month: PersonalPeriodInsight;
        quarter: PersonalPeriodInsight;
        year: PersonalPeriodInsight;
    }>;
}

export interface PersonalStatisticRow {readonly id:string;readonly definitionId:string;readonly title:string;readonly kind:DefinitionKind;readonly date:string;readonly weight:number;readonly status:ExecutionStatus;readonly amount:number;readonly unit:string;readonly credit?:number;readonly nonAchievement?:boolean;readonly recoveryBonus?:boolean;readonly completionDate?:string;readonly recoveredWeight?:number;readonly sessionWeight?:number;readonly measuredRecoveryBaselineR288?:number;}
export interface PersonalWorkspace {
    readonly profile?: PersonalProfile | null;
    readonly historicalEvents?: readonly PersonalHistoricalEvent[];
    readonly notificationHistory?: readonly PersonalNotificationHistoryEntry[];
    readonly prayerScorePolicyR334?: PrayerScoreSnapshotR334;
    readonly prayerAchievementR334?: readonly Readonly<{date:LocalDate;score:PrayerDayScoreR334}>[];
    readonly prayerHistoryR331: readonly Readonly<{date:LocalDate;records:readonly PrayerRecordR331[]}>[];
    readonly fridayMosqueVisits:readonly FridayMosqueVisit[];
    readonly statistics:Readonly<{currentDate:string|null;rows:readonly PersonalStatisticRow[]}>;
    readonly categories: readonly string[];
    readonly finance: FinanceLedger;
    readonly definitions: readonly ExecutionDefinition[];
    readonly insights: PersonalInsights;
}

export type PersonalControlErrorCode =
    | "CURRENT_PERSONAL_DAY_REQUIRED"
    | "DEFINITION_NOT_FOUND"
    | "DEFINITION_STATE_CONFLICT"
    | "EXECUTION_NOT_FOUND"
    | "EXECUTION_NOT_CURRENT"
    | "EXECUTION_SUPPRESSED"
    | "FRIDAY_VISIT_CONFLICT"
    | "FRIDAY_VISIT_NOT_AVAILABLE";

export class PersonalControlError extends Error {
    public readonly code: PersonalControlErrorCode;

    public constructor(
        code: PersonalControlErrorCode,
    ) {
        super(code);
        this.name = "PersonalControlError";
        this.code = code;
    }
}

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object"
        && value !== null
        && !Array.isArray(value)
    );
}

function exactKeys(
    value: Record<string, unknown>,
    expected: readonly string[],
): boolean {
    const actual = Object.keys(value).sort();
    const target = [...expected].sort();

    return (
        actual.length === target.length
        && actual.every(
            (key, index) =>
                key === target[index],
        )
    );
}

function boundedIdentifier(
    value: unknown,
): value is string {
    return (
        typeof value === "string"
        && value.length > 0
        && value.length <= 256
    );
}

function boundedText(
    value: unknown,
    maxLength: number,
): string | null {
    if (typeof value !== "string") {
        return null;
    }

    const result = value.trim();

    return (
        result.length > 0
        && result.length <= maxLength
    )
        ? result
        : null;
}

function localDate(
    value: unknown,
): LocalDate | null {
    if (
        typeof value !== "string"
        || !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const parsed = new Date(`${value}T00:00:00.000Z`);

    return (
        Number.isFinite(parsed.getTime())
        && parsed.toISOString().slice(0, 10) === value
    )
        ? value
        : null;
}

function isoInstant(value: unknown): string | null {
    return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

function optionalAvatarUrl(value: unknown): string | null | undefined {
    return validPersonalAvatar(value) ? value : undefined;
}

function historicalDateFields(value: Record<string, unknown>): {calendar:"gregorian"|"hijri";year:number|null;month:number;day:number} | null {
    if (value.calendar !== "gregorian" && value.calendar !== "hijri") return null;
    if (value.year !== null && (!Number.isInteger(value.year) || Number(value.year) < 1 || Number(value.year) > 20000)) return null;
    if (!Number.isInteger(value.month) || Number(value.month) < 1 || Number(value.month) > 12) return null;
    const maxDay = value.calendar === "hijri" ? 30 : 31;
    if (!Number.isInteger(value.day) || Number(value.day) < 1 || Number(value.day) > maxDay) return null;
    if (value.calendar === "gregorian" && !localDate(`${String(value.year ?? 2000).padStart(4,"0")}-${String(value.month).padStart(2,"0")}-${String(value.day).padStart(2,"0")}`)) return null;
    return {calendar:value.calendar as "gregorian"|"hijri",year:value.year as number|null,month:value.month as number,day:value.day as number};
}

function historicalText(value: unknown, max: number, empty = true): string | null {
    if (typeof value !== "string" || value.length > max) return null;
    const text = value.trim();
    return empty || text.length > 0 ? text : null;
}

function weekdays(
    value: unknown,
): readonly number[] | null {
    if (!Array.isArray(value)) {
        return null;
    }

    const normalized = value.map(Number);

    if (
        normalized.some(
            day =>
                !Number.isInteger(day)
                || day < 0
                || day > 6,
        )
        || new Set(normalized).size !== normalized.length
    ) {
        return null;
    }

    return [...normalized].sort((a, b) => a - b);
}

function importance(
    value: unknown,
): ImportanceLevel | null {
    return (
        value === "Essential"
        || value === "Important"
        || value === "Supporting"
        || value === "Optional"
    )
        ? value
        : null;
}


/** Exact owner-controlled Quran quarter configuration, never inferred from a title. */
function parseQuranHabitPlan(value:unknown):QuranHabitPlan|null|undefined{
    if(value===null)return null;
    if(!isRecord(value)||!exactKeys(value,["anchorDate","firstQuarter","repeatOccurrences"])
        ||!localDate(value.anchorDate)
        ||typeof value.firstQuarter!=="number"||!Number.isInteger(value.firstQuarter)
        ||value.firstQuarter<1||value.firstQuarter>240
        ||typeof value.repeatOccurrences!=="number"||!Number.isInteger(value.repeatOccurrences)
        ||value.repeatOccurrences<1||value.repeatOccurrences>30)return undefined;
    return {anchorDate:value.anchorDate as string,firstQuarter:value.firstQuarter,repeatOccurrences:value.repeatOccurrences};
}

function parseTaskSessionDraft(value: unknown): TaskSessionPlanDraft | null | undefined {
    if(value===null)return null;
    if(!isRecord(value)||!exactKeys(value,["distribution","sessions"])
       ||!["equal","custom"].includes(String(value.distribution))
       ||!Array.isArray(value.sessions)||value.sessions.length>200)return undefined;
    const sessions: TaskSessionPlanDraft["sessions"][number][]=[];
    for(const d of value.sessions) {
        if(!isRecord(d)||!exactKeys(d,["id","title","objective","target","rangeStart","rangeEnd",...(Object.hasOwn(d,"scheduledDate")?["scheduledDate"]:[])])
           ||!boundedIdentifier(d.id)||!boundedText(d.title,120)
           ||typeof d.objective!=="string"||d.objective.length>500
            ||!(d.scheduledDate===undefined||d.scheduledDate===null||validSessionDateR286(d.scheduledDate))
           ||!(d.target===null||typeof d.target==="number"&&sessionQuantity(d.target)&&d.target>0)
           ||!(d.rangeStart===null&&d.rangeEnd===null||Number.isSafeInteger(d.rangeStart)&&Number.isSafeInteger(d.rangeEnd)&&
              Number(d.rangeStart)>=1&&Number(d.rangeEnd)>=Number(d.rangeStart)&&Number(d.rangeEnd)<=1e9))return undefined;
        sessions.push({id:d.id,title:(d.title as string).trim(),objective:d.objective.trim(),target:d.target as number|null,
          rangeStart:d.rangeStart as number|null,rangeEnd:d.rangeEnd as number|null,
           ...(d.scheduledDate?{scheduledDate:d.scheduledDate as string}:{})});
    }
    if(new Set(sessions.map(s=>s.id)).size!==sessions.length)return undefined;
    return {distribution:value.distribution as "equal"|"custom",sessions};
}

export function parsePersonalCommand(
    value: unknown,
): PersonalCommand | null {
    if (!isRecord(value)) {
        return null;
    }

    if(value.type==="set-personal-profile"){
        if(!exactKeys(value,["type","expectedUpdatedAt","displayName","avatarUrl","birthDate"])||
           !(value.expectedUpdatedAt===null||isoInstant(value.expectedUpdatedAt))||
           !boundedText(value.displayName,120))return null;
        const avatarUrl=optionalAvatarUrl(value.avatarUrl);
        const birthDate=value.birthDate===null?null:localDate(value.birthDate);
        if(avatarUrl===undefined||(value.birthDate!==null&&!birthDate))return null;
        return {type:"set-personal-profile",expectedUpdatedAt:value.expectedUpdatedAt as string|null,displayName:(value.displayName as string).trim(),avatarUrl,birthDate:birthDate as LocalDate|null};
    }
    if(value.type==="create-historical-event"){
        if(!exactKeys(value,["type","id","calendar","year","month","day","title","details","source","enabled"])||!boundedIdentifier(value.id)||typeof value.enabled!=="boolean")return null;
        const date=historicalDateFields(value),title=boundedText(value.title,160),details=historicalText(value.details,2000),source=historicalText(value.source,500);
        if(!date||!title||details===null||source===null)return null;
        return {type:"create-historical-event",id:value.id, ...date,title,details,source,enabled:value.enabled};
    }
    if(value.type==="update-historical-event"){
        if(!exactKeys(value,["type","eventId","expectedUpdatedAt","calendar","year","month","day","title","details","source","enabled"])||!boundedIdentifier(value.eventId)||!isoInstant(value.expectedUpdatedAt)||typeof value.enabled!=="boolean")return null;
        const date=historicalDateFields(value),title=boundedText(value.title,160),details=historicalText(value.details,2000),source=historicalText(value.source,500);
        if(!date||!title||details===null||source===null)return null;
        return {type:"update-historical-event",eventId:value.eventId as string,expectedUpdatedAt:value.expectedUpdatedAt as string,...date,title,details,source,enabled:value.enabled};
    }
    if(value.type==="delete-historical-event"){
        if(!exactKeys(value,["type","eventId","expectedUpdatedAt"])||!boundedIdentifier(value.eventId)||!isoInstant(value.expectedUpdatedAt))return null;
        return {type:"delete-historical-event",eventId:value.eventId as string,expectedUpdatedAt:value.expectedUpdatedAt as string};
    }
    if(value.type==="observe-notification"){
        if(!exactKeys(value,["type","id","kind","title","targetId","scheduledFor"])||!boundedIdentifier(value.id)||!boundedIdentifier(value.targetId)||!boundedText(value.title,200)||!(["reminder","appointment"] as readonly string[]).includes(String(value.kind))||!isoInstant(value.scheduledFor))return null;
        return {type:"observe-notification",id:value.id as string,kind:value.kind as "reminder"|"appointment",title:(value.title as string).trim(),targetId:value.targetId as string,scheduledFor:value.scheduledFor as string};
    }
    if(value.type==="mark-notification-read"){
        if(!exactKeys(value,["type","notificationId","expectedReadAt"])||!boundedIdentifier(value.notificationId)||!(value.expectedReadAt===null||isoInstant(value.expectedReadAt)))return null;
        return {type:"mark-notification-read",notificationId:value.notificationId,expectedReadAt:value.expectedReadAt as string|null};
    }
    if(value.type==="configure-prayer-score-r334")return parsePrayerScoreApprovalR334(value);
    if(value.type==="configure-reminder"){
        if(!exactKeys(value,["type","definitionId","expectedRevisionId","plan"])
          ||!boundedIdentifier(value.definitionId)||!boundedIdentifier(value.expectedRevisionId))return null;
        const plan=value.plan===null?null:parseNoorReminderPlanR314(value.plan);
        if(value.plan!==null&&!plan)return null;
        return {type:"configure-reminder",definitionId:value.definitionId,expectedRevisionId:value.expectedRevisionId,plan};
    }
    if(value.type==="set-friday-mosque-hour"){
        if(!exactKeys(value,["type","hour","expectedHour"]))return null;
        const isHour=(v:unknown)=>v===null||v===1||v===2||v===3||v===4||v===5;
        if(!isHour(value.hour)||!isHour(value.expectedHour))return null;
        return {type:"set-friday-mosque-hour",hour:value.hour as FridayMosqueHour|null,expectedHour:value.expectedHour as FridayMosqueHour|null};
    }
    if(value.type==="set-account-location"){
        if(!exactKeys(value,["type","requestId","expectedRevisionId","city"])
          ||typeof value.requestId!=="string"
          ||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.requestId)
          ||!boundedIdentifier(value.expectedRevisionId)
          ||!isRecord(value.city)
          ||!exactKeys(value.city,["name","country","latitude","longitude","timeZone"]))return null;
        const city=value.city;
        const name=boundedText(city.name,40),country=boundedText(city.country,40);
        if(!name||!country||typeof city.latitude!=="number"||!Number.isFinite(city.latitude)
          ||Math.abs(city.latitude)>90||typeof city.longitude!=="number"
          ||!Number.isFinite(city.longitude)||Math.abs(city.longitude)>180
          ||typeof city.timeZone!=="string"||city.timeZone.length<2||city.timeZone.length>90)return null;
        try{new Intl.DateTimeFormat("en",{timeZone:city.timeZone});}catch{return null;}
        return {type:"set-account-location",requestId:value.requestId.toLowerCase(),
          expectedRevisionId:value.expectedRevisionId,city:{name,country,
          latitude:city.latitude,longitude:city.longitude,timeZone:city.timeZone}};
    }

    if(value.type==="edit-task-general-note"){
        if(!exactKeys(value,["type","definitionId","expectedRevisionId","note"])||
           !boundedIdentifier(value.definitionId)||!boundedIdentifier(value.expectedRevisionId)||
           typeof value.note!=="string"||value.note.length>10000)return null;
        return {type:"edit-task-general-note",definitionId:value.definitionId,expectedRevisionId:value.expectedRevisionId,note:value.note.trim()};
    }
    if(value.type==="configure-task-sessions"){
        if(!exactKeys(value,["type","definitionId","expectedRevisionId","plan"]) ||
          !boundedIdentifier(value.definitionId)||!boundedIdentifier(value.expectedRevisionId))return null;
        const plan=parseTaskSessionDraft(value.plan);
        return plan===undefined?null:{type:"configure-task-sessions",definitionId:value.definitionId,expectedRevisionId:value.expectedRevisionId,plan};
    }
    if(value.type==="edit-task-session-note"){
        if(!exactKeys(value,["type","definitionId","taskSessionId","expectedRevision","note"]) ||
           !boundedIdentifier(value.definitionId)||!boundedIdentifier(value.taskSessionId) ||
           !Number.isSafeInteger(value.expectedRevision)||Number(value.expectedRevision)<0 ||
           typeof value.note!=="string"||value.note.length>10000)return null;
        return {type:"edit-task-session-note",definitionId:value.definitionId,taskSessionId:value.taskSessionId,expectedRevision:value.expectedRevision as number,note:value.note.trim()};
    }
    if(value.type==="recover-task-session-r331"){
        if(!exactKeys(value,["type","executionId","localDate",...(Object.hasOwn(value,"performedOn")?["performedOn"]:[]),"taskSessionId","entryId","amount","note"])||Object.hasOwn(value,"performedOn")&&!localDate(value.performedOn)||!boundedIdentifier(value.executionId)||!boundedIdentifier(value.taskSessionId)||!boundedIdentifier(value.entryId)||!localDate(value.localDate)||typeof value.amount!=="number"||!sessionQuantity(value.amount)||value.amount<0||typeof value.note!=="string"||value.note.length>2000)return null;
        return {type:"recover-task-session-r331",executionId:value.executionId,localDate:value.localDate as LocalDate,...(typeof value.performedOn==="string"?{performedOn:value.performedOn as LocalDate}:{}),taskSessionId:value.taskSessionId,entryId:value.entryId,amount:value.amount,note:value.note.trim()};
    }
    if(value.type==="record-task-session-progress"){
        if(!exactKeys(value,["type","executionId","taskSessionId","entryId","amount","note"]) ||
           !boundedIdentifier(value.executionId)||!boundedIdentifier(value.taskSessionId)||!boundedIdentifier(value.entryId) ||
           typeof value.amount!=="number"||!sessionQuantity(value.amount)||value.amount<=0 ||
           typeof value.note!=="string"||value.note.length>2000)return null;
        return {type:"record-task-session-progress",executionId:value.executionId,taskSessionId:value.taskSessionId,entryId:value.entryId,amount:value.amount,note:value.note.trim()};
    }
    if(value.type==="complete-task-session"){
        if(!exactKeys(value,["type","executionId","taskSessionId","entryId"]) ||
           !boundedIdentifier(value.executionId)||!boundedIdentifier(value.taskSessionId)||!boundedIdentifier(value.entryId))return null;
        return {type:"complete-task-session",executionId:value.executionId,taskSessionId:value.taskSessionId,entryId:value.entryId};
    }
    if(value.type==="set-beverage-bedtime"){
        if(!exactKeys(value,["type","sleepTime"])||typeof value.sleepTime!=="string"||
           !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.sleepTime))return null;
        return {type:"set-beverage-bedtime",sleepTime:value.sleepTime};
    }
    if(value.type==="adjust-beverage-serving"){
        if(!exactKeys(value,["type","executionId","entryId","delta",...(Object.hasOwn(value,"beverageTime")?["beverageTime"]:[])])||
           !boundedIdentifier(value.executionId)||!boundedIdentifier(value.entryId)||
           (value.delta!==1&&value.delta!==-1)||
           (Object.hasOwn(value,"beverageTime")&&(value.delta!==1||typeof value.beverageTime!=="string"||
           !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.beverageTime))))return null;
        return {type:"adjust-beverage-serving",executionId:value.executionId,entryId:value.entryId,delta:value.delta,
            ...(typeof value.beverageTime==="string"?{beverageTime:value.beverageTime}:{})};
    }
    if(value.type==="finance"){
        if(!exactKeys(value,["type","operation"]))return null;
        const operation=parseFinanceOperation(value.operation);
        return operation?{type:"finance",operation}:null;
    }
    // NOOR_HISTORY_EDITOR_R108: distinct commands; never broaden today's completion rules.
    if(value.type==="recover-historical-execution"){
        if(!exactKeys(value,["type","executionId","localDate",...(Object.hasOwn(value,"performedOn")?["performedOn"]:[]),"expectedStatus"])||Object.hasOwn(value,"performedOn")&&!localDate(value.performedOn)||!boundedIdentifier(value.executionId)||!localDate(value.localDate)||!["Missed","Pending","Planned","InProgress"].includes(String(value.expectedStatus)))return null;
        return {type:"recover-historical-execution",executionId:value.executionId,localDate:value.localDate as LocalDate,...(typeof value.performedOn==="string"?{performedOn:value.performedOn as LocalDate}:{}),expectedStatus:value.expectedStatus as ExecutionStatus};
    }
    if(value.type==="record-prayer-r331"){
        if(!exactKeys(value,["type","localDate","key","mode","timing","expectedRecordedAt",...(Object.hasOwn(value,"lateGroupExcuse")?["lateGroupExcuse"]:[]),...(Object.hasOwn(value,"habitExecutionId")?["habitExecutionId"]:[])])||(Object.hasOwn(value,"habitExecutionId")&&!boundedIdentifier(value.habitExecutionId))||!localDate(value.localDate)||!R331_PRAYERS.includes(value.key as PrayerKeyR331)||
          !((value.mode===null&&value.timing===null)||(["group","excused","unexcused"].includes(String(value.mode))&&["ontime","late"].includes(String(value.timing))))||
          (Object.hasOwn(value,"lateGroupExcuse")&&!(value.mode==="group"&&value.timing==="late"&&(value.lateGroupExcuse==="excused"||value.lateGroupExcuse==="unexcused")))||
          !(value.expectedRecordedAt===null||(typeof value.expectedRecordedAt==="string"&&Number.isFinite(Date.parse(value.expectedRecordedAt)))))return null;
        return {type:"record-prayer-r331",localDate:value.localDate as LocalDate,key:value.key as PrayerKeyR331,mode:value.mode as PrayerModeR331|null,timing:value.timing as PrayerTimingR331|null,expectedRecordedAt:value.expectedRecordedAt as string|null,...(value.lateGroupExcuse==="excused"||value.lateGroupExcuse==="unexcused"?{lateGroupExcuse:value.lateGroupExcuse}:{}),...(typeof value.habitExecutionId==="string"?{habitExecutionId:value.habitExecutionId}:{})};
    }
    if(value.type==="correct-historical-execution"){
        if(!exactKeys(value,["type","executionId","localDate","expectedStatus","completed"]) ||
           !boundedIdentifier(value.executionId) || !localDate(value.localDate) ||
           !["Completed","Missed","Pending","Planned","InProgress"].includes(String(value.expectedStatus)) ||
           typeof value.completed!=="boolean") return null;
        return {type:"correct-historical-execution",executionId:value.executionId,localDate:value.localDate as LocalDate,expectedStatus:value.expectedStatus as ExecutionStatus,completed:value.completed};
    }
    if(value.type==="record-historical-progress"){
        if(!exactKeys(value,["type","executionId","localDate","entryId","note","amount",...(Object.hasOwn(value,"performedOn")?["performedOn"]:[])]) || (Object.hasOwn(value,"performedOn")&&!localDate(value.performedOn)) ||
           !boundedIdentifier(value.executionId) || !boundedIdentifier(value.entryId) ||
           !localDate(value.localDate) || typeof value.note!=="string" || value.note.length>2000 ||
           typeof value.amount!=="number" || !Number.isFinite(value.amount) || value.amount<0 || value.amount>1e9 ||
           Math.abs(value.amount*1e6-Math.round(value.amount*1e6))>0.00001 ||
           (!value.note.trim()&&value.amount===0) || (Object.hasOwn(value,"performedOn")&&value.amount<=0)) return null;
        return {type:"record-historical-progress",executionId:value.executionId,localDate:value.localDate as LocalDate,...(typeof value.performedOn==="string"?{performedOn:value.performedOn as LocalDate}:{}),entryId:value.entryId,note:value.note.trim(),amount:value.amount};
    }
    if(value.type==="rebalance-habit-weights"){
        if(!exactKeys(value,["type","changes"])||!Array.isArray(value.changes)||value.changes.length<1||value.changes.length>500)return null;
        const changes:{definitionId:string;expectedRevisionId:string;weight:number}[]=[];
        for(const x of value.changes){
            if(!isRecord(x)||!exactKeys(x,["definitionId","expectedRevisionId","weight"])
              ||!boundedIdentifier(x.definitionId)||!boundedIdentifier(x.expectedRevisionId)
              ||typeof x.weight!=="number"||!Number.isInteger(x.weight)||x.weight<1||x.weight>100)return null;
            changes.push({definitionId:x.definitionId,expectedRevisionId:x.expectedRevisionId,weight:x.weight});
        }
        if(new Set(changes.map(x=>x.definitionId)).size!==changes.length)return null;
        return {type:"rebalance-habit-weights",changes};
    }
    if(value.type==="reorder-display"){
        if(!exactKeys(value,["type","scope","expected","order"])||!["Habit","Task","categories"].includes(String(value.scope)))return null;
        const valid=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=5000&&v.every(x=>boundedText(x,200))&&new Set(v).size===v.length;
        if(!valid(value.expected)||!valid(value.order)||value.expected.length!==value.order.length||value.order.some(x=>!(value.expected as string[]).includes(x)))return null;
        return {type:"reorder-display",scope:value.scope as "Habit"|"Task"|"categories",expected:[...value.expected],order:[...value.order]};
    }
    if(value.type==="manage-category"){
        if(!exactKeys(value,["type","action","name","previousName"]) || !boundedText(value.name,60) || !["add","rename"].includes(String(value.action)) || (value.action==="add" ? value.previousName!==null : !boundedText(value.previousName,60)))return null;
        return {type:"manage-category",action:value.action as "add"|"rename",name:(value.name as string).trim(),previousName:value.previousName===null?null:(value.previousName as string).trim()};
    }
    if(value.type==="update-definition"){
        const {definitionId,expectedRevisionId,...fields}=value;
        if(!boundedIdentifier(definitionId)||!boundedIdentifier(expectedRevisionId)||Object.hasOwn(fields,"requestId"))return null;
        const parsed=parsePersonalCommand({...fields,type:"create-definition"});
        return parsed?.type==="create-definition"?{...parsed,type:"update-definition",definitionId,expectedRevisionId}:null;
    }
    if (value.type === "create-definition") {
        if (
            !exactKeys(
                value,
                [
                    "type",
                    "kind",
                    "title",
                    "category",
                    "startDate",
                    "endDate",
                    "scheduleKind",
                    "weekdays",
                    "importance",
                    ...(Object.hasOwn(value,"requestId")?["requestId"]:[]),
                    ...(Object.hasOwn(value,"weight")?["weight"]:[]),
                    ...(Object.hasOwn(value,"measurement") ? ["measurement"] : []),
                    ...(Object.hasOwn(value,"sessionPlan") ? ["sessionPlan"] : []),
                    ...(Object.hasOwn(value,"timeOfDay") ? ["timeOfDay"] : []),
                    ...(Object.hasOwn(value,"quranPlan") ? ["quranPlan"] : []),
                    ...(Object.hasOwn(value,"beveragePlan") ? ["beveragePlan"] : []),
                    ...(Object.hasOwn(value,"countdownPlan") ? ["countdownPlan"] : []),
                    ...(Object.hasOwn(value,"description") ? ["description"] : []),
                    ...(Object.hasOwn(value,"subcategory") ? ["subcategory"] : []),
                ],
            )
            || (Object.hasOwn(value,"requestId")&&(typeof value.requestId!=="string"||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value.requestId)))
            || (
                value.kind !== "Task"
                && value.kind !== "Habit"
            )
            || (
                value.scheduleKind !== "OneTime"
                && value.scheduleKind !== "Daily"
                && value.scheduleKind !== "Weekdays"
            )
        ) {
            return null;
        }

        if(Object.hasOwn(value,'timeOfDay')&&(value.kind!=='Habit'||typeof value.timeOfDay!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value.timeOfDay)))return null;
        const quranPlan=Object.hasOwn(value,'quranPlan')?parseQuranHabitPlan(value.quranPlan):undefined;
        let beveragePlan:BeverageHabitPlan|null|undefined;
        if(Object.hasOwn(value,"beveragePlan")){
            const source=value.beveragePlan;
            if(source===null)beveragePlan=null;
            else if(isRecord(source)&&exactKeys(source,["targetServings",...(Object.hasOwn(source,"servingMl")?["servingMl"]:[]),
                ...(Object.hasOwn(source,"kind")?["kind"]:[]),...(Object.hasOwn(source,"sleepTime")?["sleepTime"]:[])])&&
                Number.isInteger(source.targetServings)&&Number(source.targetServings)>=1&&Number(source.targetServings)<=30&&
                (source.servingMl===undefined||Number.isInteger(source.servingMl)&&Number(source.servingMl)>=1&&Number(source.servingMl)<=2000)&&
                (source.kind===undefined||["coffee","tea","other"].includes(String(source.kind)))&&
                (source.sleepTime===undefined||typeof source.sleepTime==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(source.sleepTime)))
                beveragePlan={targetServings:source.targetServings as number,...(source.servingMl!==undefined?{servingMl:source.servingMl as number}:{}),
                    ...(typeof source.kind==="string"?{kind:source.kind as NonNullable<BeverageHabitPlan["kind"]>}:{}),
                    ...(typeof source.sleepTime==="string"?{sleepTime:source.sleepTime}:{})};
            else return null;
        }
        if(Object.hasOwn(value,"beveragePlan")&&
           (value.kind!=="Habit"||value.scheduleKind!=="Daily"||Boolean(value.quranPlan)||Boolean(value.measurement)||Boolean(value.sessionPlan)))return null;
        if(beveragePlan&&value.kind==="Habit"&&Object.hasOwn(value,"quranPlan")&&quranPlan)return null;
        if(Object.hasOwn(value,'quranPlan')&&(value.kind!=='Habit'||quranPlan===undefined))return null;
        let countdownPlan:CountdownPlan|null|undefined;
        if(Object.hasOwn(value,"countdownPlan")){
            const plan=value.countdownPlan;
            if(plan===null)countdownPlan=null;
            else if(isRecord(plan)&&exactKeys(plan,["kind","date","time"])&&
                ["task","event","appointment"].includes(String(plan.kind))&&
                typeof plan.time==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(plan.time)){
                const date=localDate(plan.date);
                if(!date)return null;
                countdownPlan={kind:plan.kind as CountdownPlan["kind"],date,time:plan.time};
            }else return null;
        }
        if(Object.hasOwn(value,"countdownPlan")&&value.kind!=="Task")return null;
        let measurement: {target:number;unit:string} | undefined;
        if (Object.hasOwn(value,"measurement")) {
            const m=value.measurement;
            if(value.kind!=="Task" || !isRecord(m) || !exactKeys(m,["target","unit"]) || typeof m.target!=="number" || !Number.isFinite(m.target) || m.target<=0 || m.target>1e9 || Math.abs(m.target*1e6-Math.round(m.target*1e6))>0.00001 || !boundedText(m.unit,30)) return null;
            measurement={target:m.target,unit:(m.unit as string).trim()};
        }
        const sessionPlan=Object.hasOwn(value,"sessionPlan")?parseTaskSessionDraft(value.sessionPlan):undefined;
        if(Object.hasOwn(value,"sessionPlan")&&(value.kind!=="Task"||sessionPlan===undefined))return null;
        if(Object.hasOwn(value,"description")&&(typeof value.description!=="string"||value.description.length>2000))return null;
        if(Object.hasOwn(value,"subcategory")&&(value.kind!=="Task"||typeof value.subcategory!=="string"||value.subcategory.length>60))return null;
        const title = boundedText(value.title, 120);
        const category = boundedText(value.category, 60);
        const startDate = localDate(value.startDate);
        const endDate = value.endDate === null
            ? null
            : localDate(value.endDate);
        const selectedWeekdays = weekdays(value.weekdays);
        const selectedImportance = importance(value.importance);
        if(value.weight!==undefined&&(!Number.isInteger(value.weight)||Number(value.weight)<1||Number(value.weight)>100))return null;

        if (
            !title
            || !category
            || !startDate
            || (value.endDate!==null && endDate===null)
            || selectedWeekdays === null
            || !selectedImportance
            || (
                endDate !== null
                && endDate < startDate
            )
            || (
                value.scheduleKind === "Weekdays"
                && selectedWeekdays.length === 0
            )
            || (
                value.scheduleKind !== "Weekdays"
                && selectedWeekdays.length !== 0
            )
            || (
                value.scheduleKind === "OneTime"
                && endDate !== null
                && endDate !== startDate
            )
        ) {
            return null;
        }

        if(countdownPlan){
            if(countdownPlan.date<startDate||(endDate!==null&&countdownPlan.date>endDate))return null;
            if(countdownPlan.kind!=="task"&&(value.scheduleKind!=="OneTime"||
                countdownPlan.date!==startDate||value.measurement!==undefined||
                value.sessionPlan!==undefined))return null;
        }
        return Object.freeze({
            type: "create-definition" as const,
            ...(typeof value.requestId==="string"?{requestId:value.requestId}:{}),
            ...(typeof value.weight==="number"?{weight:value.weight}:{}),
            kind: value.kind,
            ...(measurement ? {measurement} : {}),
            ...(Object.hasOwn(value,"sessionPlan") ? {sessionPlan:sessionPlan!} : {}),
            ...(typeof value.timeOfDay==='string'?{timeOfDay:value.timeOfDay}:{}),
            ...(Object.hasOwn(value,'quranPlan')?{quranPlan:quranPlan!}:{}),
            ...(Object.hasOwn(value,"beveragePlan")?{beveragePlan:beveragePlan!}:{}),
            ...(Object.hasOwn(value,"countdownPlan")?{countdownPlan:countdownPlan!}:{}),
            title,
            category,
            ...(typeof value.description==="string"?{description:value.description.trim()}:{}),
            ...(typeof value.subcategory==="string"?{subcategory:value.subcategory.trim()}:{}),
            startDate,
            endDate,
            scheduleKind: value.scheduleKind,
            weekdays: selectedWeekdays,
            importance: selectedImportance,
        });
    }

    if (value.type === "set-definition-state") {
        if (
            !exactKeys(
                value,
                [
                    "type",
                    "definitionId",
                    "state",
                ],
            )
            || !boundedIdentifier(value.definitionId)
            || (
                value.state !== "Active"
                && value.state !== "Paused"
            )
        ) {
            return null;
        }

        return Object.freeze({
            type: "set-definition-state" as const,
            definitionId: value.definitionId,
            state: value.state,
        });
    }

    if(value.type==="edit-activity-note"){
        if(!exactKeys(value,["type","executionId","entryId","expectedNote","note"])||!boundedIdentifier(value.executionId)||!boundedIdentifier(value.entryId)||typeof value.expectedNote!=="string"||value.expectedNote.length>2000||(value.note!==null&&(typeof value.note!=="string"||!value.note.trim()||value.note.length>2000)))return null;
        return {type:"edit-activity-note",executionId:value.executionId,entryId:value.entryId,expectedNote:value.expectedNote,note:value.note===null?null:(value.note as string).trim()};
    }
    if (value.type === "record-activity") {
        if(!exactKeys(value,["type","executionId","entryId","note","amount","endReason"]) || !boundedIdentifier(value.executionId) || !boundedIdentifier(value.entryId) || typeof value.note!=="string" || value.note.length>2000 || typeof value.amount!=="number" || !Number.isFinite(value.amount) || value.amount<0 || value.amount>1e9 || Math.abs(value.amount*1e6-Math.round(value.amount*1e6))>0.00001 || ![null,"achieved","expired","cancelled"].includes(value.endReason as null)) return null;
        if(!value.note.trim() && value.amount===0 && value.endReason===null) return null;
        return {type:"record-activity",executionId:value.executionId,entryId:value.entryId,note:value.note.trim(),amount:value.amount,endReason:value.endReason as "achieved"|"expired"|"cancelled"|null};
    }
    if (value.type === "delete-definition") {
        if (!exactKeys(value,["type","definitionId","confirm"]) || !boundedIdentifier(value.definitionId) || value.confirm !== true) return null;
        return Object.freeze({type:"delete-definition" as const,definitionId:value.definitionId,confirm:true as const});
    }

    if (value.type === "archive-definition") {
        if (
            !exactKeys(
                value,
                [
                    "type",
                    "definitionId",
                ],
            )
            || !boundedIdentifier(value.definitionId)
        ) {
            return null;
        }

        return Object.freeze({
            type: "archive-definition" as const,
            definitionId: value.definitionId,
        });
    }

    if (value.type === "set-execution-completed") {
        // Keep legacy while requiring the entire guard for new commands.
        const guarded = ["expectedStatus", "expectedVersion", "expectedPersonalDayId"]
            .some(key => Object.hasOwn(value, key));
        if (
            !exactKeys(
                value,
                [
                    "type",
                    "executionId",
                    "completed",
                    ...(guarded ? ["expectedStatus", "expectedVersion", "expectedPersonalDayId"] : []),
                ],
            )
            || !boundedIdentifier(value.executionId)
            || typeof value.completed !== "boolean"
            || (guarded && (
                !["Planned", "InProgress", "Pending", "Completed", "Deferred", "Cancelled", "Skipped", "Missed", "Suppressed"]
                    .includes(String(value.expectedStatus))
                || !Number.isSafeInteger(value.expectedVersion)
                || (value.expectedVersion as number) < 0
                || !boundedIdentifier(value.expectedPersonalDayId)
            ))
        ) {
            return null;
        }

        return Object.freeze({
            type: "set-execution-completed" as const,
            executionId: value.executionId,
            completed: value.completed,
            ...(guarded ? {
                expectedStatus: value.expectedStatus as ExecutionStatus,
                expectedVersion: value.expectedVersion as number,
                expectedPersonalDayId: value.expectedPersonalDayId as string,
            } : {}),
        });
    }

    return null;
}

function activePersonalDay(
    transaction: FoundationTransaction,
    userId: string,
    now: string,
): PersonalDay {
    const personalDay =
        transaction
            .findOpenPersonalDayContaining(
                userId,
                now,
            );

    // An unexpired legacy Fajr day must not accept yesterday's checkboxes
    // after midnight while EnsureToday is still reconciling the new day.
    if (!personalDay || new IntlTimeZoneAdapter().localDateForInstant(
        now, personalDay.boundary.timeZone,
    ) !== personalDay.boundary.localDate) {
        throw new PersonalControlError(
            "CURRENT_PERSONAL_DAY_REQUIRED",
        );
    }

    return personalDay;
}

function defaultOpenStatus(
    instance: DailyExecutionInstance,
): ExecutionStatus {
    return instance.kind === "Task"
        ? "Planned"
        : "Pending";
}

function enqueueExecutionStatusEvent(
    input: Readonly<{
        transaction: FoundationTransaction;
        idGenerator: IdGeneratorPort;
        now: string;
        instance: DailyExecutionInstance;
    }>,
): void {
    const eventType =
        input.instance.status === "Completed"
            ? "ExecutionCompleted"
            : input.instance.status === "Missed" ? "ExecutionMissed"
            : input.instance.status === "Cancelled" ? "ExecutionCancelled"
            : "ExecutionReopened";

    const idempotencyKey = [
        "outbox",
        input.instance.id,
        input.instance.version,
        eventType,
    ].join(":");

    if (
        input.transaction
            .findOutboxByIdempotencyKey(
                idempotencyKey,
            )
    ) {
        return;
    }

    const event: AutomationOutboxEvent = {
        id: input.idGenerator.next("outbox-event"),
        idempotencyKey,
        eventType,
        eventVersion: 1,
        aggregateType: "DailyExecutionInstance",
        aggregateId: input.instance.id,
        aggregateVersion: input.instance.version,
        userId: input.instance.userId,
        personalDayId: input.instance.personalDayId,
        occurredAt: input.now,
        correlationId: input.idGenerator.next("correlation"),
        privacyClassification: "PersonalOperationalData",
        payload: {
            definitionId: input.instance.definitionId,
            executionStatus: input.instance.status,
        },
        deliveryState: "Pending",
    };

    input.transaction.saveOutbox(event);
}

export interface PersonalCommandServiceDependencies {
    readonly clock: ClockPort;
    readonly idGenerator: IdGeneratorPort;
    readonly transaction: LocalTransactionPort;
    /** Verified, owner-scoped effective account timezone from the server.
     * Used when no Personal Day has yet materialized (finance-only accounts). */
    readonly accountTimeZone?: string;
}

function commandSchedule(
    command: Extract<PersonalCommand, { type: "create-definition" | "update-definition" }>,
): Schedule {
    if (command.scheduleKind === "OneTime") {
        return {
            kind: "OneTime",
            localDate: command.startDate,
        };
    }

    if (command.scheduleKind === "Weekdays") {
        return {
            kind: "Weekdays",
            weekdays: command.weekdays,
        };
    }

    return {
        kind: "Daily",
    };
}

export class PersonalCommandService {
    public constructor(
        private readonly dependencies:
            PersonalCommandServiceDependencies,
    ) {}

    public async execute(
        userId: string,
        command: PersonalCommand,
    ): Promise<void> {
        // Location changes require the separate trusted prayer/day transaction.
        // Never let this generic mutation path treat them as checkbox edits.
        if(command.type==="set-account-location")throw new Error("LOCATION_REQUIRES_TRUSTED_CUTOVER");
        const now = this.dependencies.clock.now();

        await this.dependencies.transaction.runInTransaction(
            transaction => {

                if(command.type==="set-personal-profile"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="set-personal-profile"||!transaction.getPersonalProfile||!transaction.savePersonalProfile)throw new Error("PROFILE_STORAGE_UNAVAILABLE");
                    const current=transaction.getPersonalProfile(userId);
                    if(current&&current.displayName===parsed.displayName&&current.avatarUrl===parsed.avatarUrl&&current.birthDate===parsed.birthDate)return;
                    if((current?.updatedAt??null)!==parsed.expectedUpdatedAt)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    transaction.savePersonalProfile(userId,{userId,displayName:parsed.displayName,avatarUrl:parsed.avatarUrl,birthDate:parsed.birthDate,updatedAt:now});
                    return;
                }
                if(command.type==="create-historical-event"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="create-historical-event"||!transaction.listHistoricalEvents||!transaction.saveHistoricalEvent)throw new Error("HISTORICAL_EVENT_STORAGE_UNAVAILABLE");
                    if(transaction.listHistoricalEvents(userId).some(event=>event.id===parsed.id))throw new Error("HISTORICAL_EVENT_ID_CONFLICT");
                    transaction.saveHistoricalEvent(userId,{id:parsed.id,calendar:parsed.calendar,year:parsed.year,month:parsed.month,day:parsed.day,title:parsed.title,details:parsed.details,source:parsed.source,enabled:parsed.enabled,userId,createdAt:now,updatedAt:now});
                    return;
                }
                if(command.type==="update-historical-event"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="update-historical-event"||!transaction.listHistoricalEvents||!transaction.saveHistoricalEvent)throw new Error("HISTORICAL_EVENT_STORAGE_UNAVAILABLE");
                    const current=transaction.listHistoricalEvents(userId).find(event=>event.id===parsed.eventId);
                    if(!current)throw new Error("HISTORICAL_EVENT_NOT_FOUND");
                    if(current.updatedAt!==parsed.expectedUpdatedAt)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    transaction.saveHistoricalEvent(userId,{...current,calendar:parsed.calendar,year:parsed.year,month:parsed.month,day:parsed.day,title:parsed.title,details:parsed.details,source:parsed.source,enabled:parsed.enabled,updatedAt:now});
                    return;
                }
                if(command.type==="delete-historical-event"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="delete-historical-event"||!transaction.listHistoricalEvents||!transaction.deleteHistoricalEvent)throw new Error("HISTORICAL_EVENT_STORAGE_UNAVAILABLE");
                    const current=transaction.listHistoricalEvents(userId).find(event=>event.id===parsed.eventId);
                    if(!current)return;
                    if(current.updatedAt!==parsed.expectedUpdatedAt)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    transaction.deleteHistoricalEvent(userId,parsed.eventId);
                    return;
                }
                if(command.type==="observe-notification"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="observe-notification"||!transaction.listNotificationHistory||!transaction.saveNotificationHistory)throw new Error("NOTIFICATION_STORAGE_UNAVAILABLE");
                    const current=transaction.listNotificationHistory(userId).find(entry=>entry.id===parsed.id);
                    if(current){
                        if(current.kind!==parsed.kind||current.title!==parsed.title||current.targetId!==parsed.targetId||current.scheduledFor!==parsed.scheduledFor)throw new Error("NOTIFICATION_ID_CONFLICT");
                        return;
                    }
                    transaction.saveNotificationHistory(userId,{id:parsed.id,userId,kind:parsed.kind,title:parsed.title,targetId:parsed.targetId,scheduledFor:parsed.scheduledFor,occurredAt:now,readAt:null});
                    return;
                }
                if(command.type==="mark-notification-read"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="mark-notification-read"||!transaction.listNotificationHistory||!transaction.saveNotificationHistory)throw new Error("NOTIFICATION_STORAGE_UNAVAILABLE");
                    const current=transaction.listNotificationHistory(userId).find(entry=>entry.id===parsed.notificationId);
                    if(!current)return;
                    if(current.readAt!==parsed.expectedReadAt)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    if(current.readAt===now)return;
                    transaction.saveNotificationHistory(userId,{...current,readAt:now});
                    return;
                }

                const activePolicy=transaction.getPrayerScorePolicyR334?.(userId);
                const permittedWeight=(id:string,kind:string,weight:number)=>{
                    const currentPolicy=activePolicy?transaction.findOpenPersonalDayContaining(userId,now)?.prayerScoreSnapshotR334:undefined;
                    if(!ordinaryWeightPermittedR334(activePolicy,id,kind,weight)||!ordinaryWeightPermittedR334(currentPolicy,id,kind,weight))throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                };
                if(command.type==="configure-prayer-score-r334"){
                    const parsed=parsePrayerScoreApprovalR334(command);
                    if(!parsed||!transaction.getPrayerScorePolicyR334||!transaction.savePrayerScorePolicyR334)throw new Error("PRAYER_POLICY_UNAVAILABLE");
                    if((activePolicy?.policyId??null)!==parsed.expectedPolicyId)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    const current=activePersonalDay(transaction,userId,now);
                    const next=shiftLocalDate(current.boundary.localDate,1);
                    const policy=issuePrayerScoreSnapshotR334({userId,policyId:this.dependencies.idGenerator.next("prayer-score-policy"),effectiveFromDate:next,approval:parsed,definitions:transaction.listDefinitions(userId)});
                    if(!policy)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    transaction.savePrayerScorePolicyR334(userId,policy);
                    return;
                }
                if(command.type==="configure-reminder"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="configure-reminder")throw new Error("REMINDER_COMMAND_INVALID");
                    const definition=transaction.findDefinitionById(userId,parsed.definitionId);
                    if(!definition)throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    if(definition.state==="Archived"||definition.state==="Stopped")throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    const original=JSON.stringify(definition.reminderPlan??null),next=JSON.stringify(parsed.plan);
                    if(original===next)return;
                    if(definition.revisionId!==parsed.expectedRevisionId)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    const {reminderPlan:_previous,...preserved}=definition;
                    transaction.saveDefinition({...preserved,...(parsed.plan?{reminderPlan:parsed.plan}:{}),
                        revisionId:this.dependencies.idGenerator.next("definition-revision")});
                    return;
                }
                if(command.type==="set-friday-mosque-hour"){
                    if(!transaction.getFridayMosqueVisit||!transaction.saveFridayMosqueVisit)
                      throw new Error("FRIDAY_MOSQUE_STORAGE_UNAVAILABLE");
                    // Authenticated server time and effective account zone, not a client date.
                    const day=transaction.findOpenPersonalDayContaining(userId,now);
                    const zone=day?.boundary.timeZone??this.dependencies.accountTimeZone;
                    if(!zone)throw new PersonalControlError("FRIDAY_VISIT_NOT_AVAILABLE");
                    let date:string,weekday:string;
                    try{
                        const instant=new Date(now);
                        weekday=new Intl.DateTimeFormat("en-US",{weekday:"short",timeZone:zone}).format(instant);
                        const parts=new Intl.DateTimeFormat("en-US",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:zone}).formatToParts(instant);
                        const field=(name:string)=>parts.find(p=>p.type===name)?.value??"";
                        date=`${field("year")}-${field("month")}-${field("day")}`;
                    }catch{throw new PersonalControlError("FRIDAY_VISIT_NOT_AVAILABLE");}
                    if(weekday!=="Fri"||!/^\d{4}-\d{2}-\d{2}$/.test(date))
                      throw new PersonalControlError("FRIDAY_VISIT_NOT_AVAILABLE");
                    const current=transaction.getFridayMosqueVisit(userId,date)?.hour??null;
                    if(current!==command.expectedHour)throw new PersonalControlError("FRIDAY_VISIT_CONFLICT");
                    if(current!==command.hour)transaction.saveFridayMosqueVisit(userId,date,command.hour);
                    return;
                }
                if(command.type==="edit-task-general-note"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="edit-task-general-note")throw new Error("TASK_NOTE_INVALID");
                    const definition=transaction.findDefinitionById(userId,parsed.definitionId);
                    if(!definition||definition.kind!=="Task")throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    if((definition.taskGeneralNote??"")===parsed.note)return;
                    if(definition.revisionId!==parsed.expectedRevisionId)
                        throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    const {taskGeneralNote:_previous,...preserved}=definition;
                    transaction.saveDefinition({...preserved,...(parsed.note?{taskGeneralNote:parsed.note}:{}),
                        revisionId:this.dependencies.idGenerator.next("definition-revision")});
                    return;
                }
                if(command.type==="configure-task-sessions"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="configure-task-sessions")throw new Error("TASK_SESSION_INVALID_COMMAND");
                    const definition=transaction.findDefinitionById(userId,command.definitionId);
                    if(!definition)throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    if(definition.kind!=="Task"||definition.revisionId!==command.expectedRevisionId)
                        throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    const plan=prepareTaskSessionPlan(definition.sessionPlan,parsed.plan,definition.activityLog??[],definition.measurement,now);
                    assertTaskSessionDatesMatchParentR286(plan,definition.schedule,definition.effectiveFromDate,definition.effectiveUntilDate??null);
                    const {sessionPlan:_old,...base}=definition;
                    transaction.saveDefinition({...base,...(plan?{sessionPlan:plan}:{}),revisionId:this.dependencies.idGenerator.next("definition-revision")});
                    return;
                }
                if(command.type==="edit-task-session-note"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="edit-task-session-note")throw new Error("TASK_SESSION_INVALID_NOTE");
                    const definition=transaction.findDefinitionById(userId,command.definitionId);
                    if(!definition||definition.kind!=="Task"||!definition.sessionPlan)
                        throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    const session=definition.sessionPlan.sessions.find(s=>s.id===command.taskSessionId);
                    if(!session)throw new Error("TASK_SESSION_NOT_FOUND");
                    if(session.note===parsed.note)return;
                    if(session.revision!==command.expectedRevision)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    transaction.saveDefinition({...definition,revisionId:this.dependencies.idGenerator.next("definition-revision"),
                      sessionPlan:{...definition.sessionPlan,sessions:definition.sessionPlan.sessions.map(s=>s.id!==session.id?s:{...s,note:parsed.note,revision:s.revision+1,updatedAt:now})}});
                    return;
                }
                if(command.type==="recover-task-session-r331"){
                    const p=parsePersonalCommand(command);
                    if(!p||p.type!=="recover-task-session-r331")throw new Error("TASK_SESSION_INVALID_PROGRESS");
                    const instance=transaction.findDailyExecutionById(userId,p.executionId);
                    if(!instance||instance.userId!==userId||instance.kind!=="Task"||instance.scheduleOccurrenceKey!==p.localDate)throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    const definition=transaction.findDefinitionById(userId,instance.definitionId);
                    if(!definition?.sessionPlan||definition.userId!==userId)throw new Error("TASK_SESSION_NOT_ENABLED");
                    const session=definition.sessionPlan.sessions.find(s=>s.id===p.taskSessionId);
                    if(!session||!taskSessionRecoveryDueR288(session.scheduledDate,definition.schedule.kind==="OneTime"?definition.schedule.localDate:null,p.localDate))throw new Error("TASK_SESSION_NOT_SCHEDULED_TODAY");
                    const log=definition.activityLog??[],prior=log.find(e=>e.id===p.entryId);
                    if(prior){
                        if(prior.taskSessionId!==p.taskSessionId||prior.executionId!==p.executionId||prior.localDate!==p.localDate||prior.amount!==p.amount||prior.note!==p.note||!prior.performedOnR331||(p.performedOn??null)!==(prior.achievementDateR367??null))throw new Error("TASK_SESSION_ACTIVITY_ID_CONFLICT");
                        return;
                    }
                    const currentDay=activePersonalDay(transaction,userId,now),civilToday=currentDay.boundary.localDate;
                    const performedOn=p.performedOn??civilToday;
                    if(p.performedOn&&(!canRecoverDueDate(p.localDate,civilToday)||performedOn>civilToday||performedOn<shiftLocalDate(civilToday,-RECOVERY_LOOKBACK_DAYS)))
                        throw new Error("RECOVERY_DATE_OUTSIDE_WINDOW");
                    if(p.localDate>=civilToday||!["Missed","Pending","Planned","InProgress"].includes(instance.status)||definition.state!=="Active")throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    if(log.length>=10000)throw new Error("ACTIVITY_LIMIT_REACHED");
                    const creditFactor=(p.performedOn?recoveryCreditR367:recoveryCreditR331)(p.localDate,performedOn);
                    if(creditFactor<=0||sessionStatus(session,log)==="Completed")throw new Error("TASK_SESSION_RECOVERY_UNAVAILABLE");
                    const previous=sessionProgress(log,session.id),manual=session.target===null;
                    if(manual?p.amount!==0:p.amount<=0||Math.round((previous+p.amount)*1e6)>Math.round(session.target!*1e6))throw new Error("TASK_SESSION_EXCEEDS_TARGET");
                    if(definition.measurement&&(isPageUnit(definition.measurement.unit)&&!Number.isSafeInteger(p.amount)||Math.round((log.reduce((sum,e)=>sum+e.amount,0)+p.amount)*1e6)>Math.round(definition.measurement.target*1e6)))throw new Error("PROGRESS_EXCEEDS_TARGET");
                    const finished=manual||Math.round((previous+p.amount)*1e6)>=Math.round(session.target!*1e6);
                    const entry={id:p.entryId,executionId:instance.id,taskSessionId:session.id,localDate:p.localDate,performedOnR331:performedOn,...(p.performedOn?{achievementDateR367:performedOn}:{}),at:now,amount:p.amount,note:p.note,endReason:null,
                      sessionAchievementShare:sessionAchievementShare(session,p.amount)*creditFactor,
                      sessionDayCredit:sessionEventCredit(definition.measurement,definition.sessionPlan,session,p.amount,manual)*creditFactor};
                    transaction.saveDefinition({...definition,activityLog:[...log,entry],sessionPlan:{...definition.sessionPlan,sessions:definition.sessionPlan.sessions.map(s=>s.id!==session.id?s:{...s,updatedAt:now,...(finished?{completedAt:now}:{})})}});
                    return;
                }
                if(command.type==="record-task-session-progress"||command.type==="complete-task-session"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||(parsed.type!=="record-task-session-progress"&&parsed.type!=="complete-task-session"))
                        throw new Error("TASK_SESSION_INVALID_PROGRESS");
                    const instance=transaction.findDailyExecutionById(userId,command.executionId);
                    if(!instance||instance.kind!=="Task")throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    const definition=transaction.findDefinitionById(userId,instance.definitionId);
                    if(!definition?.sessionPlan)throw new Error("TASK_SESSION_NOT_ENABLED");
                    const session=definition.sessionPlan.sessions.find(s=>s.id===command.taskSessionId);
                    if(!session)throw new Error("TASK_SESSION_NOT_FOUND");
                    const log=definition.activityLog??[],prior=log.find(e=>e.id===command.entryId);
                    if(prior){
                        if(prior.taskSessionId!==command.taskSessionId||prior.executionId!==command.executionId ||
                           prior.amount!==(parsed.type==="record-task-session-progress"?parsed.amount:0) ||
                           prior.note!==(parsed.type==="record-task-session-progress"?parsed.note:""))
                            throw new Error("TASK_SESSION_ACTIVITY_ID_CONFLICT");
                        return;
                    }
                    const day=activePersonalDay(transaction,userId,now);
                    if(instance.personalDayId!==day.id)throw new PersonalControlError("EXECUTION_NOT_CURRENT");
                    if(session.scheduledDate && session.scheduledDate!==day.boundary.localDate)
                        throw new Error("TASK_SESSION_NOT_SCHEDULED_TODAY");
                    if(!["Pending","Planned","InProgress"].includes(instance.status)||definition.state!=="Active")
                        throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    if(log.length>=10000)throw new Error("ACTIVITY_LIMIT_REACHED");
                    const previous=sessionProgress(log,session.id);
                    const amount=parsed.type==="record-task-session-progress"?parsed.amount:0;
                    if(parsed.type==="record-task-session-progress"&&definition.measurement&&
                       isPageUnit(definition.measurement.unit)&&!Number.isSafeInteger(amount))
                        throw new Error("TASK_SESSION_PAGES_MUST_BE_WHOLE");
                    if(parsed.type==="record-task-session-progress"&&
                       (session.target===null||session.completedAt!==null||Math.round((previous+amount)*1e6)>Math.round(session.target*1e6)))
                        throw new Error("TASK_SESSION_EXCEEDS_TARGET");
                    if(parsed.type==="complete-task-session"&&session.target!==null&&previous<session.target)
                        throw new Error("TASK_SESSION_TARGET_NOT_REACHED");
                    if(parsed.type==="complete-task-session"&&session.completedAt)return;
                    if(definition.measurement &&
                       Math.round(((log.reduce((sum,e)=>sum+e.amount,0))+amount)*1e6)>Math.round(definition.measurement.target*1e6))
                        throw new Error("PROGRESS_EXCEEDS_TARGET");
                    if(parsed.type==="complete-task-session" && session.target!==null)
                        throw new Error("TASK_SESSION_QUANTIFIED_COMPLETION_IS_AUTOMATIC");
                    if(parsed.type==="complete-task-session" && sessionStatus(session,log)==="Completed")return;
                    const finished=parsed.type==="complete-task-session" || session.target!==null &&
                        Math.round((previous+amount)*1e6)>=Math.round(session.target*1e6);
                    const entry={id:parsed.entryId,executionId:instance.id,taskSessionId:session.id,
                      localDate:day.boundary.localDate,at:now,
                      amount,note:parsed.type==="record-task-session-progress"?parsed.note:"",
                      endReason:null,
                      sessionAchievementShare:sessionAchievementShare(session,amount),
                      sessionDayCredit:sessionEventCredit(definition.measurement,definition.sessionPlan,session,amount,
                        parsed.type==="complete-task-session")};
                    transaction.saveDefinition({...definition,activityLog:[...log,entry],
                       sessionPlan:{...definition.sessionPlan,sessions:definition.sessionPlan.sessions.map(s=>s.id!==session.id?s:
                          {...s,updatedAt:now,...(finished?{completedAt:now}:{})})}});
                    return;
                }
                if(command.type==="rebalance-habit-weights"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="rebalance-habit-weights")throw new Error("HABIT_WEIGHTS_INVALID");
                    // Guard every expected revision and owner before any writes.
                    const planned=parsed.changes.map(change=>{
                        const definition=transaction.findDefinitionById(userId,change.definitionId);
                        if(!definition||definition.userId!==userId||definition.kind!=="Habit"
                         ||!["Active","Paused"].includes(definition.state)
                         ||definition.revisionId!==change.expectedRevisionId)
                            throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                        permittedWeight(definition.id,definition.kind,change.weight);
                        return {definition,weight:change.weight};
                    });
                    const day=transaction.findOpenPersonalDayContaining(userId,now);
                    const executions=day?transaction.listDailyExecution(day.id):[];
                    for(const {definition,weight} of planned){
                        if(definition.weight===weight)continue;
                        transaction.saveDefinition({...definition,weight,revisionId:this.dependencies.idGenerator.next("definition-revision")});
                        for(const e of executions)if(e.definitionId===definition.id)
                            transaction.saveDailyExecution({...e,eligibility:{...e.eligibility,weight},version:e.version+1,updatedAt:now});
                    }
                    return;
                }
                if(command.type==="reorder-display"){
                    if(!parsePersonalCommand(command))throw new Error("DISPLAY_ORDER_INVALID");
                    const definitions=orderedDefinitions(transaction.listDefinitions(userId));
                    const current=command.scope==="categories"?categoryNames(transaction,userId):definitions.filter(d=>d.kind===command.scope).map(d=>d.id);
                    if(JSON.stringify(current)===JSON.stringify(command.order))return;
                    if(JSON.stringify(current)!==JSON.stringify(command.expected))throw new Error("DISPLAY_ORDER_CONFLICT");
                    if(command.scope==="categories"){
                        if(!transaction.saveCategories)throw new Error("CATEGORY_STORAGE_UNAVAILABLE");
                        transaction.saveCategories(userId,command.order);
                    }else command.order.forEach((id,index)=>{const d=definitions.find(d=>d.id===id)!;if(d.displayOrder!==index)transaction.saveDefinition({...d,displayOrder:index});});
                    return;
                }
                if(command.type==="manage-category"){
                    const parsed=parsePersonalCommand(command);if(!parsed || parsed.type!=="manage-category")throw new Error("CATEGORY_INVALID");
                    if(!transaction.saveCategories)throw new Error("CATEGORY_STORAGE_UNAVAILABLE");
                    const definitions=transaction.listDefinitions(userId);
                    const names=[...new Set([...(transaction.getCategories?.(userId)??DEFAULT_PERSONAL_CATEGORIES),...definitions.map(d=>d.category??"عام")])];
                    if(command.action==="rename"){
                        if(!names.includes(command.previousName!))throw new Error("CATEGORY_NOT_FOUND");
                        if(command.name!==command.previousName && names.includes(command.name))throw new Error("CATEGORY_ALREADY_EXISTS");
                        for(const d of definitions)if(d.category===command.previousName)transaction.saveDefinition({...d,category:command.name,revisionId:this.dependencies.idGenerator.next("definition-revision")});
                    }else if(names.includes(command.name))return;
                    const next=command.action==="add"?[...names,command.name]:names.map(n=>n===command.previousName?command.name:n);
                    if(next.length>100)throw new Error("CATEGORY_LIMIT");transaction.saveCategories(userId,next);return;
                }
                if(command.type==="update-definition"){
                    const parsed=parsePersonalCommand(command);if(!parsed || parsed.type!=="update-definition")throw new Error("DEFINITION_INVALID_EDIT");
                    const definition=transaction.findDefinitionById(userId,command.definitionId);
                    if(!definition)throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    if(definition.revisionId!==command.expectedRevisionId || definition.kind!==command.kind)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    permittedWeight(definition.id,definition.kind,command.weight??definition.weight);
                    const total=(definition.activityLog??[]).reduce((n,e)=>n+e.amount,0);
                    const nextPlan=Object.hasOwn(command,"sessionPlan")
                      ?prepareTaskSessionPlan(definition.sessionPlan,command.sessionPlan??null,definition.activityLog??[],command.measurement,now)
                      :definition.sessionPlan;
                    assertTaskSessionDatesMatchParentR286(nextPlan,commandSchedule(command),command.startDate,command.endDate);
                    if(nextPlan&&command.measurement&&nextPlan.sessions.reduce((n,s)=>n+(s.target??0),0)+
                       (definition.activityLog??[]).filter(e=>!e.taskSessionId).reduce((n,e)=>n+e.amount,0)>command.measurement.target)
                        throw new Error("TASK_SESSION_TARGET_EXCEEDS_TASK");
                    if(definition.measurement && (!command.measurement || command.measurement.unit!==definition.measurement.unit || command.measurement.target<total))throw new Error("EDIT_PROGRESS_CONFLICT");
                    const nextQuranPlan=Object.hasOwn(command,"quranPlan")?command.quranPlan:definition.quranPlan;
                    const nextBeveragePlan=Object.hasOwn(command,"beveragePlan")?command.beveragePlan:definition.beveragePlan;
                    const nextCountdownPlan=Object.hasOwn(command,"countdownPlan")?command.countdownPlan:definition.countdownPlan;
                    if(nextCountdownPlan&&nextCountdownPlan.kind!=="task"&&(command.kind!=="Task"||
                      command.scheduleKind!=="OneTime"||nextCountdownPlan.date!==command.startDate||
                      Boolean(command.measurement)||Boolean(nextPlan)))
                        throw new Error("COUNTDOWN_EVENT_INVALID");
                    if(nextCountdownPlan&&(nextCountdownPlan.date<command.startDate||
                      command.endDate!==null&&nextCountdownPlan.date>command.endDate))
                        throw new Error("COUNTDOWN_DATE_OUTSIDE_TASK");
                    if(nextBeveragePlan&&(command.kind!=="Habit"||command.scheduleKind!=="Daily"||nextQuranPlan))throw new Error("BEVERAGE_PLAN_CONFLICT");
                    if(definition.beveragePlan&&!nextBeveragePlan&&(definition.activityLog??[]).some(e=>e.amount!==0))throw new Error("BEVERAGE_HISTORY_PROTECTED");
                    const nextDescription=Object.hasOwn(command,"description")?command.description:definition.description;
                    const nextSubcategory=command.subcategory??definition.subcategory;
                    const {effectiveUntilDate:_end,measurement:_measurement,timeOfDay:_timeOfDay,quranPlan:_previousQuranPlan,beveragePlan:_oldBeveragePlan,sessionPlan:_sessionPlan,description:_oldDescription,countdownPlan:_oldCountdownPlan,...preserved}=definition;
                    transaction.saveDefinition({...preserved,revisionId:this.dependencies.idGenerator.next("definition-revision"),title:command.title,category:command.category,schedule:commandSchedule(command),effectiveFromDate:command.startDate,...(command.endDate?{effectiveUntilDate:command.endDate}:{}),importance:command.importance,...(command.weight!==undefined?{weight:command.weight}:{}),...(command.measurement?{measurement:command.measurement}:{}),...(command.timeOfDay?{timeOfDay:command.timeOfDay}:{}),...(nextQuranPlan?{quranPlan:nextQuranPlan}:{}),...(nextBeveragePlan?{beveragePlan:nextBeveragePlan}:{}),...(nextCountdownPlan?{countdownPlan:nextCountdownPlan}:{}),...(nextPlan?{sessionPlan:nextPlan}:{}),...(nextDescription?{description:nextDescription}:{}),...(nextSubcategory?{subcategory:nextSubcategory}:{})});
                    if(command.weight!==undefined&&command.weight!==definition.weight){
                        const day=transaction.findOpenPersonalDayContaining(userId,now);
                        if(day)for(const item of transaction.listDailyExecution(day.id))if(item.definitionId===definition.id)transaction.saveDailyExecution({...item,eligibility:{...item.eligibility,weight:command.weight},version:item.version+1,updatedAt:now});
                    }
                    // Reconcile today's checkbox when the owner edits the drink target.
                    // Historic events and achievement statuses are never recalculated.
                    if(nextBeveragePlan&&nextBeveragePlan.targetServings!==definition.beveragePlan?.targetServings){
                        const day=transaction.findOpenPersonalDayContaining(userId,now);
                        if(day&&new IntlTimeZoneAdapter().localDateForInstant(now,day.boundary.timeZone)===day.boundary.localDate){
                            for(const item of transaction.listDailyExecution(day.id)){
                                if(item.definitionId!==definition.id||!["Pending","Planned","InProgress","Completed"].includes(item.status))continue;
                                const servings=(definition.activityLog??[]).filter(e=>e.executionId===item.id).reduce((n,e)=>n+e.amount,0);
                                const nextStatus:ExecutionStatus=servings>=nextBeveragePlan.targetServings?"Completed":defaultOpenStatus(item);
                                if(item.status!==nextStatus){
                                    const updated={...item,status:nextStatus,version:item.version+1,updatedAt:now};
                                    transaction.saveDailyExecution(updated);
                                    enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});
                                }
                            }
                        }
                    }
                    return;
                }
                if(command.type==="set-beverage-bedtime"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="set-beverage-bedtime")throw new Error("BEVERAGE_BEDTIME_INVALID");
                    // One atomic owner-scoped transaction updates every active drink plan;
                    // existing serving events, targets and unrelated habits are untouched.
                    for(const definition of transaction.listDefinitions(userId)){
                        if(definition.userId!==userId||!definition.beveragePlan||definition.state==="Archived")continue;
                        if(definition.beveragePlan.sleepTime===parsed.sleepTime)continue;
                        transaction.saveDefinition({...definition,
                            revisionId:this.dependencies.idGenerator.next("definition-revision"),
                            beveragePlan:{...definition.beveragePlan,sleepTime:parsed.sleepTime}});
                    }
                    return;
                }
                if(command.type==="adjust-beverage-serving"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed||parsed.type!=="adjust-beverage-serving")throw new Error("BEVERAGE_INVALID_COMMAND");
                    const instance=transaction.findDailyExecutionById(userId,parsed.executionId);
                    if(!instance||instance.kind!=="Habit")throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    const definition=transaction.findDefinitionById(userId,instance.definitionId);
                    if(!definition?.beveragePlan||definition.state!=="Active")throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    const log=definition.activityLog??[],prior=log.find(e=>e.id===parsed.entryId);
                    if(prior){
                        if(prior.executionId!==instance.id||prior.amount!==parsed.delta||prior.note!==""||prior.endReason!==null||(prior.beverageTime??null)!==(parsed.beverageTime??null))
                            throw new Error("BEVERAGE_ENTRY_ID_CONFLICT");
                        return;
                    }
                    const day=activePersonalDay(transaction,userId,now);
                    if(instance.personalDayId!==day.id||instance.scheduleOccurrenceKey!==day.boundary.localDate)
                        throw new PersonalControlError("EXECUTION_NOT_CURRENT");
                    if(!["Pending","Planned","InProgress","Completed"].includes(instance.status))
                        throw new PersonalControlError("EXECUTION_SUPPRESSED");
                    if(log.length>=10000)throw new Error("ACTIVITY_LIMIT_REACHED");
                    const previous=log.filter(e=>e.executionId===instance.id).reduce((n,e)=>n+e.amount,0);
                    const next=previous+parsed.delta;
                    if(!Number.isSafeInteger(previous)||!Number.isSafeInteger(next)||next<0||next>60)
                        throw new Error("BEVERAGE_DAILY_COUNT_OUT_OF_RANGE");
                    const entry={id:parsed.entryId,executionId:instance.id,localDate:day.boundary.localDate,at:now,
                         note:"",amount:parsed.delta,endReason:null,...(parsed.beverageTime?{beverageTime:parsed.beverageTime}:{})};
                    transaction.saveDefinition({...definition,activityLog:[...log,entry]});
                    const status:ExecutionStatus=next>=definition.beveragePlan.targetServings?"Completed":defaultOpenStatus(instance);
                    if(instance.status!==status){
                        const updated={...instance,status,version:instance.version+1,updatedAt:now};
                        transaction.saveDailyExecution(updated);
                        enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});
                    }
                    return;
                }
                if(command.type==="finance"){
                    if(!transaction.getFinance || !transaction.saveFinance)throw new Error("FINANCE_STORAGE_UNAVAILABLE");
                    const ledger=transaction.getFinance(userId);
                    // Existing finance-only accounts may have no materialized Personal Day.
                    // When a day exists, always use its account timezone, not Riyadh.
                    const currentDay=transaction.findOpenPersonalDayContaining(userId,now);
                    const financialZone=currentDay?.boundary.timeZone??this.dependencies.accountTimeZone??"Asia/Riyadh";
                    const updated=applyFinanceOperation(ledger,userId,command.operation,now,financialZone);
                    transaction.saveFinance(userId,updated);return;
                }
                if(command.type==="record-prayer-r331"){
                    const p=parsePersonalCommand(command);
                    if(!p||p.type!=="record-prayer-r331")throw new Error("INVALID_PRAYER_RECORD");
                    const currentDay=transaction.findOpenPersonalDayContaining(userId,now);
                    const habit=p.habitExecutionId?transaction.findDailyExecutionById(userId,p.habitExecutionId):null;
                    if(p.habitExecutionId&&(!habit||habit.userId!==userId))throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    const day=currentDay?.boundary.localDate===p.localDate&&(!habit||habit.personalDayId===currentDay.id)
                        ?currentDay:habit&&transaction.findPersonalDayById?.(userId,habit.personalDayId);
                    if(!day||day.userId!==userId||day.boundary.localDate!==p.localDate)throw new PersonalControlError("EXECUTION_NOT_CURRENT");
                    const historical=day.id!==currentDay?.id;
                    const civilToday=new IntlTimeZoneAdapter().localDateForInstant(now,currentDay?.boundary.timeZone??day.boundary.timeZone);
                    if(p.localDate>civilToday||historical&&(p.localDate>=civilToday||!habit))
                        throw new PersonalControlError("EXECUTION_NOT_CURRENT");
                    const context=transaction.findDailyIslamicContextByPersonalDayId(day.id);
                    const at=context?.prayerTimes[p.key];
                    if(!at||!Number.isFinite(Date.parse(at))||Date.parse(at)>Date.parse(now))throw new Error("PRAYER_NOT_STARTED");
                    const records=(day.prayerRecordsR331??[]).filter(validPrayerRecordR331);
                    const previous=records.find(x=>x.key===p.key);
                    if(day.prayerScoreSnapshotR334?.sevenCasesR288===true&&p.mode==="group"&&p.timing==="late"&&!p.lateGroupExcuse)throw new Error("PRAYER_LATE_GROUP_EXCUSE_REQUIRED");
                    if((previous?.recordedAt??null)!==p.expectedRecordedAt)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    if(habit){
                        const definition=transaction.findDefinitionById(userId,habit.definitionId);
                        const key=definition&&(day.prayerScoreSnapshotR334?.legacyHabitKeys[definition.id]??prayerHabitCandidateR334(definition.title));
                        if(habit.personalDayId!==day.id||habit.kind!=="Habit"||
                           !definition||(!historical&&definition.state!=="Active")||definition.beveragePlan||key!==p.key||
                           !["Pending","Planned","InProgress","Completed","Missed"].includes(habit.status)){
                            throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                        }
                        const status=p.mode!==null?"Completed":previous?(historical?"Missed":defaultOpenStatus(habit)):habit.status;
                        if(status!==habit.status||historical&&p.mode!==null&&habit.recoveredOnR331){
                            const {recoveredOnR331,completionDateR367,...withoutRecovery}=habit;
                            const updated:DailyExecutionInstance={...(historical?withoutRecovery:habit),status,version:habit.version+1,updatedAt:now};
                            transaction.saveDailyExecution(updated);
                            enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});
                        }
                    }
                    if(previous?.mode===p.mode&&previous?.timing===p.timing&&(p.lateGroupExcuse===undefined||previous?.lateGroupExcuse===p.lateGroupExcuse)||!previous&&p.mode===null)return;
                    const next=records.filter(x=>x.key!==p.key);
                    if(p.mode!==null&&p.timing!==null)next.push({key:p.key,mode:p.mode,timing:p.timing,recordedAt:now,...(p.lateGroupExcuse?{lateGroupExcuse:p.lateGroupExcuse}:{})});
                    transaction.savePersonalDay({...day,prayerRecordsR331:next,version:day.version+1,updatedAt:now});
                    return;
                }
                // NOOR_HISTORY_EDITOR_R108: corrections require a real persisted occurrence.
                // The event timestamp remains NOW; the activity date is the original personal day.
                if(command.type==="correct-historical-execution" || command.type==="record-historical-progress" || command.type==="recover-historical-execution"){
                    const parsed=parsePersonalCommand(command);
                    if(!parsed || (parsed.type!=="correct-historical-execution" && parsed.type!=="record-historical-progress" && parsed.type!=="recover-historical-execution"))
                        throw new Error("INVALID_HISTORICAL_COMMAND");
                    const instance=transaction.findDailyExecutionById(userId,parsed.executionId);
                    if(!instance || instance.userId!==userId) throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    if(instance.scheduleOccurrenceKey!==parsed.localDate) throw new PersonalControlError("EXECUTION_NOT_CURRENT");
                    const currentDay=transaction.findOpenPersonalDayContaining(userId,now);
                    // Historical-only corrections can run without an open day.
                    // Active account operations use the verified Personal Day timezone.
                    const civilToday=new IntlTimeZoneAdapter().localDateForInstant(now,currentDay?.boundary.timeZone??this.dependencies.accountTimeZone??"Asia/Riyadh");
                    if(parsed.localDate>=civilToday) throw new PersonalControlError("CURRENT_PERSONAL_DAY_REQUIRED");
                    if(instance.status==="Suppressed" || instance.status==="Cancelled" || instance.status==="Skipped" || instance.status==="Deferred")
                        throw new PersonalControlError("EXECUTION_SUPPRESSED");
                    const definition=transaction.findDefinitionById(userId,instance.definitionId);
                    if(!definition) throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    if(definition.beveragePlan)throw new Error("BEVERAGE_HISTORY_IS_EVENT_SOURCED");
                    if(parsed.type==="recover-historical-execution"){
                        const performedOn=parsed.performedOn??civilToday;
                        if(parsed.performedOn&&(!canRecoverDueDate(parsed.localDate,civilToday)||performedOn>civilToday||performedOn<shiftLocalDate(civilToday,-RECOVERY_LOOKBACK_DAYS)))
                            throw new Error("RECOVERY_DATE_OUTSIDE_WINDOW");
                        if(instance.status==="Completed"&&instance.recoveredOnR331&&
                            (instance.completionDateR367??null)===(parsed.performedOn??null))return;
                        if(instance.status!==parsed.expectedStatus)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                        if(definition.sessionPlan||["event","appointment"].includes(definition.countdownPlan?.kind??"task"))throw new Error("RECOVERY_REQUIRES_ELIGIBLE_EXECUTION");
                        if(definition.measurement&&(definition.activityLog??[]).filter(a=>a.executionId===instance.id).reduce((sum,a)=>sum+a.amount,0)<definition.measurement.target)throw new Error("TARGET_NOT_REACHED");
                        if((parsed.performedOn?recoveryCreditR367:recoveryCreditR331)(parsed.localDate,performedOn)<=0)throw new Error("RECOVERY_CREDIT_UNAVAILABLE");
                        if(parsed.performedOn&&instance.kind==="Habit"&&prayerHabitCandidateR334(definition.title))throw new Error("PRAYER_REQUIRES_RECORD");
                        const updated:DailyExecutionInstance={...instance,status:"Completed",recoveredOnR331:performedOn,
                            ...(parsed.performedOn?{completionDateR367:performedOn}:{}),version:instance.version+1,updatedAt:now};
                        transaction.saveDailyExecution(updated);
                        enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});
                        return;
                    }
                    if(parsed.type==="correct-historical-execution"){
                        if(parsed.completed && definition.sessionPlan)
                            throw new Error("SEGMENTED_TASK_HISTORICAL_COMPLETION_REQUIRES_SESSION_ACTIVITY");
                        const status:ExecutionStatus=parsed.completed?"Completed":"Missed";
                        if(instance.status===status)return; // retry of an already-applied correction
                        if(instance.status!==parsed.expectedStatus) throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                        const {recoveredOnR331:_oldRecovery,completionDateR367:_oldCompletionDate,...cleanInstance}=instance;
                        const updated:DailyExecutionInstance={...cleanInstance,status,version:instance.version+1,updatedAt:now};
                        transaction.saveDailyExecution(updated);
                        enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});
                        return;
                    }
                    const log=definition.activityLog??[];
                    const previous=log.find(e=>e.id===parsed.entryId);
                    if(previous){
                        if(previous.executionId!==instance.id || previous.localDate!==parsed.localDate || previous.note!==parsed.note || previous.amount!==parsed.amount || previous.endReason!==null||(previous.achievementDateR367??null)!==(parsed.performedOn??null))
                            throw new Error("HISTORICAL_ACTIVITY_ID_CONFLICT");
                        return;
                    }
                    if(log.length>=10000)throw new Error("ACTIVITY_LIMIT_REACHED");
                    if(instance.kind!=="Task"&&parsed.amount!==0)throw new Error("HABIT_NOTE_ONLY");
                    if(parsed.amount>0&&definition.sessionPlan)throw new Error("TASK_SESSIONS_REQUIRE_SESSION_PROGRESS");
                    if(parsed.performedOn){
                        if(instance.kind!=="Task"||definition.kind!=="Task"||definition.state!=="Active"||!definition.measurement||definition.sessionPlan||["event","appointment"].includes(definition.countdownPlan?.kind??"task")||!["Missed","Pending","Planned","InProgress"].includes(instance.status))throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                        if(!canRecoverDueDate(parsed.localDate,civilToday)||parsed.performedOn>civilToday||recoveryCreditR367(parsed.localDate,parsed.performedOn)<=0)throw new Error("RECOVERY_DATE_OUTSIDE_WINDOW");
                        const target=measuredRecoveryTargetR288(log,instance.id,definition.measurement.target);
                        if(isPageUnit(definition.measurement.unit)&&!Number.isSafeInteger(parsed.amount)||parsed.amount>measuredRecoveryRemainingR288(log,instance.id,definition.measurement.target))throw new Error("PROGRESS_EXCEEDS_TARGET");
                        const entry={id:parsed.entryId,executionId:instance.id,localDate:parsed.localDate,at:now,note:parsed.note,amount:parsed.amount,endReason:null,performedOnR331:parsed.performedOn,achievementDateR367:parsed.performedOn,taskRecoveryTargetR288:target,taskRecoveryBaselineR288:measuredRecoveryBaselineR288(log,instance.id,target,transaction.findPersonalDayById?.(userId,instance.personalDayId)?.boundary)};
                        const next=[...log,entry],score=measuredRecoveryScoreR288(next,instance.id);
                        if(!score)throw new Error("MEASURED_RECOVERY_INVALID");
                        transaction.saveDefinition({...definition,activityLog:next});
                        if(score.finished){const updated:DailyExecutionInstance={...instance,status:"Completed",version:instance.version+1,updatedAt:now};transaction.saveDailyExecution(updated);enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});}
                        return;
                    }
                    if(parsed.amount>0&&log.some(e=>e.executionId===instance.id&&e.taskRecoveryTargetR288!==undefined))throw new Error("MEASURED_RECOVERY_DATE_REQUIRED");
                    if(parsed.amount>0){
                        if(!definition.measurement || instance.kind!=="Task")throw new Error("MEASUREMENT_REQUIRED");
                        const total=Math.round((log.reduce((sum,e)=>sum+e.amount,0)+parsed.amount)*1e6)/1e6;
                        if(!Number.isFinite(total) || total>1e9 || total>definition.measurement.target)throw new Error("PROGRESS_EXCEEDS_TARGET");
                    }
                    const entry={id:parsed.entryId,executionId:instance.id,localDate:parsed.localDate,at:now,note:parsed.note,amount:parsed.amount,endReason:null};
                    transaction.saveDefinition({...definition,activityLog:[...log,entry]});
                    return;
                }
                if(command.type==="edit-activity-note"){
                    if(!parsePersonalCommand(command))throw new Error("INVALID_ACTIVITY_NOTE_EDIT");
                    const instance=transaction.findDailyExecutionById(userId,command.executionId);
                    if(!instance)throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    const definition=transaction.findDefinitionById(userId,instance.definitionId);
                    if(!definition)throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    const log=definition.activityLog??[],entry=log.find(e=>e.id===command.entryId&&e.executionId===instance.id);
                    if(!entry)throw new Error("ACTIVITY_NOTE_NOT_FOUND");
                    const note=command.note===null?"":command.note.trim();
                    if(entry.note===note)return;
                    if(entry.note!==command.expectedNote)throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    transaction.saveDefinition({...definition,activityLog:log.map(e=>e.id===entry.id?{...e,note}:e)});return;
                }
                if (command.type === "record-activity") {
                    const parsed=parsePersonalCommand(command);
                    if(!parsed || parsed.type!=="record-activity") throw new Error("INVALID_ACTIVITY");
                    const instance=transaction.findDailyExecutionById(userId,command.executionId);
                    if(!instance) throw new PersonalControlError("EXECUTION_NOT_FOUND");
                    const definition=transaction.findDefinitionById(userId,instance.definitionId);
                    if(!definition) throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    const log=definition.activityLog ?? [];
                    const previous=log.find(entry=>entry.id===command.entryId);
                    if(previous){
                        if(previous.executionId!==command.executionId || previous.note!==command.note || previous.amount!==command.amount || previous.endReason!==command.endReason) throw new Error("ACTIVITY_ID_CONFLICT");
                        return;
                    }
                    const day=activePersonalDay(transaction,userId,now);
                    if(instance.personalDayId!==day.id) throw new PersonalControlError("EXECUTION_NOT_CURRENT");
                    if(instance.status==="Suppressed") throw new PersonalControlError("EXECUTION_SUPPRESSED");
                    if(definition.state!=="Active") throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                    if(log.length>=10000) throw new Error("ACTIVITY_LIMIT_REACHED");
                    if(definition.beveragePlan&&(command.amount!==0||command.endReason!==null))throw new Error("BEVERAGE_SERVINGS_REQUIRE_COUNTER");
                    if(definition.kind!=="Task" && (command.amount!==0 || command.endReason!==null)) throw new Error("HABIT_NOTE_ONLY");
                    if(definition.sessionPlan&&command.amount>0)throw new Error("TASK_SESSIONS_REQUIRE_SESSION_PROGRESS");
                    if(definition.sessionPlan&&command.endReason==="achieved"&&
                       (definition.sessionPlan.sessions.length===0 || definition.sessionPlan.sessions.some(s=>sessionStatus(s,log)!=="Completed")))
                        throw new Error("TASK_SESSIONS_NOT_COMPLETED");
                    if(command.amount>0 && !definition.measurement) throw new Error("MEASUREMENT_REQUIRED");
                    const total=Math.round((log.reduce((sum,e)=>sum+e.amount,0)+command.amount)*1e6)/1e6;
                    if(!Number.isFinite(total) || total>1e9) throw new Error("PROGRESS_LIMIT");
                    if(definition.measurement && total>definition.measurement.target) throw new Error("PROGRESS_EXCEEDS_TARGET");
                    if(command.endReason==="achieved" && definition.measurement && total<definition.measurement.target) throw new Error("TARGET_NOT_REACHED");
                    const entry={id:command.entryId,executionId:instance.id,localDate:day.boundary.localDate,at:now,note:command.note,amount:command.amount,endReason:command.endReason};
                    transaction.saveDefinition({...definition,activityLog:[...log,entry],...(command.endReason ? {state:"Stopped" as const} : {})});
                    if(command.endReason){
                        const status=command.endReason==="achieved" ? "Completed" : command.endReason==="expired" ? "Missed" : "Cancelled";
                        const updated={...instance,status:status as ExecutionStatus,version:instance.version+1,updatedAt:now};
                        transaction.saveDailyExecution(updated);
                        enqueueExecutionStatusEvent({transaction,idGenerator:this.dependencies.idGenerator,now,instance:updated});
                    }
                    return;
                }
                if (command.type === "delete-definition") {
                    if (command.confirm !== true) throw new Error("DELETE_CONFIRMATION_REQUIRED");
                    if (!transaction.findDefinitionById(userId,command.definitionId)) throw new PersonalControlError("DEFINITION_NOT_FOUND");
                    if (!transaction.deleteDefinitionPermanently) throw new Error("PERMANENT_DELETE_UNAVAILABLE");
                    transaction.deleteDefinitionPermanently(userId,command.definitionId);
                    return;
                }
                if (command.type === "create-definition") {
                    if(command.requestId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(command.requestId))
                        throw new Error("INVALID_DEFINITION_REQUEST");
                    const definitionId=command.requestId
                        ? `definition-request:${encodeURIComponent(userId)}:${command.requestId}`
                        : this.dependencies.idGenerator.next(command.kind==="Task"?"task-definition":"habit-definition");
                    if(command.requestId&&transaction.findDefinitionById(userId,definitionId))return;
                    permittedWeight("",command.kind,command.weight??1);
                    activePersonalDay(transaction,userId,now);

                    const definition: ExecutionDefinition = {
                        id: definitionId,
                        userId,
                        kind: command.kind,
                        revisionId:
                            this.dependencies.idGenerator.next(
                                "definition-revision",
                            ),
                        title: command.title,
                        category: command.category,
                        state: "Active",
                        schedule: commandSchedule(command),
                        effectiveFromDate: command.startDate,
                        ...(command.endDate === null
                            ? {}
                            : {
                                effectiveUntilDate: command.endDate,
                            }),
                        importance: command.importance,
                        weight: command.weight??1,
                        gatePolicy: "NonBlocking",
                        targets: {},
                        ...(command.measurement ? {measurement:command.measurement} : {}),
                        ...(command.sessionPlan?{sessionPlan:prepareTaskSessionPlan(undefined,command.sessionPlan,[],command.measurement,now)!}:{}),
                        ...(command.timeOfDay?{timeOfDay:command.timeOfDay}:{}),
                        ...(command.quranPlan?{quranPlan:command.quranPlan}:{}),
                        ...(command.beveragePlan?{beveragePlan:command.beveragePlan}:{}),
                        ...(command.countdownPlan?{countdownPlan:command.countdownPlan}:{}),
                        ...(command.description?{description:command.description}:{}),
                        ...(command.subcategory?{subcategory:command.subcategory}:{}),
                    };

                    assertTaskSessionDatesMatchParentR286(definition.sessionPlan,definition.schedule,definition.effectiveFromDate,definition.effectiveUntilDate??null);
                    transaction.saveDefinition(definition);
                    return;
                }

                if (
                    command.type === "set-definition-state"
                    || command.type === "archive-definition"
                ) {
                    const definition =
                        transaction.findDefinitionById(
                            userId,
                            command.definitionId,
                        );

                    if (!definition) {
                        throw new PersonalControlError(
                            "DEFINITION_NOT_FOUND",
                        );
                    }

                    if (command.type === "archive-definition") {
                        if (definition.state === "Archived") {
                            return;
                        }

                        transaction.saveDefinition({
                            ...definition,
                            state: "Archived",
                        });
                        return;
                    }

                    if (
                        definition.state !== "Active"
                        && definition.state !== "Paused"
                    ) {
                        throw new PersonalControlError(
                            "DEFINITION_STATE_CONFLICT",
                        );
                    }

                    transaction.saveDefinition({
                        ...definition,
                        state: command.state,
                    });
                    return;
                }

                const day = activePersonalDay(
                    transaction,
                    userId,
                    now,
                );

                const instance =
                    transaction.findDailyExecutionById(
                        userId,
                        command.executionId,
                    );

                if (!instance) {
                    throw new PersonalControlError(
                        "EXECUTION_NOT_FOUND",
                    );
                }

                if (instance.personalDayId !== day.id) {
                    throw new PersonalControlError(
                        "EXECUTION_NOT_CURRENT",
                    );
                }

                // The receipt writer resolves exact requestId replays before
                // calling this evaluator. Fresh intents must match the atomic
                // current status, revision and Personal Day before mutation.
                const guarded = command.expectedStatus !== undefined
                    || command.expectedVersion !== undefined
                    || command.expectedPersonalDayId !== undefined;
                if (guarded && (
                    instance.status !== command.expectedStatus
                    || instance.version !== command.expectedVersion
                    || instance.personalDayId !== command.expectedPersonalDayId
                )) throw new PersonalControlError("DEFINITION_STATE_CONFLICT");

                if (instance.status === "Suppressed") {
                    throw new PersonalControlError(
                        "EXECUTION_SUPPRESSED",
                    );
                }

                const toggledDefinition=transaction.findDefinitionById(userId,instance.definitionId);
                if(toggledDefinition?.beveragePlan)throw new Error("BEVERAGE_COMPLETION_FROM_SERVINGS_ONLY");
                if(toggledDefinition?.state === "Stopped") throw new PersonalControlError("DEFINITION_STATE_CONFLICT");
                if(command.completed&&toggledDefinition?.sessionPlan){
                    const plan=toggledDefinition.sessionPlan,log=toggledDefinition.activityLog??[];
                    if(plan.sessions.length===0||plan.sessions.some(s=>sessionStatus(s,log)!=="Completed"))
                        throw new Error("TASK_SESSIONS_NOT_COMPLETED");
                    if(toggledDefinition.measurement&&Math.round(log.reduce((n,e)=>n+e.amount,0)*1e6)<
                       Math.round(toggledDefinition.measurement.target*1e6))
                        throw new Error("TARGET_NOT_REACHED");
                }
                const status: ExecutionStatus =
                    command.completed
                        ? "Completed"
                        : defaultOpenStatus(instance);

                if (instance.status === status) {
                    return;
                }

                const updated: DailyExecutionInstance = {
                    ...instance,
                    status,
                    version: instance.version + 1,
                    updatedAt: now,
                };

                transaction.saveDailyExecution(updated);

                enqueueExecutionStatusEvent({
                    transaction,
                    idGenerator: this.dependencies.idGenerator,
                    now,
                    instance: updated,
                });
            },
        );
    }
}

function shiftLocalDate(
    localDateValue: LocalDate,
    days: number,
): LocalDate {
    const parsed = Date.parse(
        `${localDateValue}T00:00:00.000Z`,
    );

    return new Date(
        parsed + days * 86_400_000,
    )
        .toISOString()
        .slice(0, 10);
}

function countsTowardCompletion(
    status: ExecutionStatus,
): boolean {
    return (
        status !== "Suppressed"
        && status !== "Cancelled"
    );
}

function periodInsight(
    execution: readonly DailyExecutionInstance[],
    currentLocalDate: LocalDate | null,
    windowDays: number,
    definitions: ReadonlyMap<string, ExecutionDefinition>,
): PersonalPeriodInsight {
    if (!currentLocalDate) {
        return {
            windowDays,
            scheduled: 0,
            completed: 0,
            completionRate: 0,
            successfulDays: 0,
        };
    }

    const start = shiftLocalDate(
        currentLocalDate,
        -(windowDays - 1),
    );

    const inWindow = execution.filter(
        instance =>
            countsTowardCompletion(instance.status)
            && !definitions.get(instance.definitionId)?.beveragePlan
            && !["event","appointment"].includes(definitions.get(instance.definitionId)?.countdownPlan?.kind??"task")
            && instance.scheduleOccurrenceKey >= start
            && instance.scheduleOccurrenceKey <= currentLocalDate,
    );

    const completed = inWindow.filter(
        instance => instance.status === "Completed",
    ).length;

    const byDay = new Map<LocalDate, DailyExecutionInstance[]>();

    for (const instance of inWindow) {
        const values = byDay.get(
            instance.scheduleOccurrenceKey,
        ) ?? [];

        values.push(instance);
        byDay.set(instance.scheduleOccurrenceKey, values);
    }

    const successfulDays = [...byDay.values()]
        .filter(
            values =>
                values.length > 0
                && values.every(
                    value => value.status === "Completed",
                ),
        )
        .length;

    return {
        windowDays,
        scheduled: inWindow.length,
        completed,
        completionRate: (()=>{const total=inWindow.reduce((n,e)=>n+e.eligibility.weight,0);
            const done=inWindow.reduce((n,e)=>{
                const definition=definitions.get(e.definitionId);
                const share=definition?.sessionPlan
                    ?sessionDayCredit(definition.activityLog??[],e.scheduleOccurrenceKey)
                    :completedShareR331(e);
                return n+e.eligibility.weight*share;
            },0);
            return total?Math.round(done/total*100):0;})(),
        successfulDays,
    };
}

function streaks(
    execution: readonly DailyExecutionInstance[],
    currentLocalDate: LocalDate | null,
    definitions: ReadonlyMap<string, ExecutionDefinition>,
): Readonly<{
    current: number;
    best: number;
}> {
    if (!currentLocalDate) {
        return {
            current: 0,
            best: 0,
        };
    }

    const byDay = new Map<LocalDate, DailyExecutionInstance[]>();

    for (const instance of execution) {
        if (!countsTowardCompletion(instance.status)
            || definitions.get(instance.definitionId)?.beveragePlan
            || ["event","appointment"].includes(definitions.get(instance.definitionId)?.countdownPlan?.kind??"task")) {
            continue;
        }

        const values = byDay.get(
            instance.scheduleOccurrenceKey,
        ) ?? [];

        values.push(instance);
        byDay.set(instance.scheduleOccurrenceKey, values);
    }

    const successful = new Set(
        [...byDay.entries()]
            .filter(
                ([, values]) =>
                    values.length > 0
                    && values.every(
                        value => value.status === "Completed",
                    ),
            )
            .map(([date]) => date),
    );

    let current = 0;
    let cursor = currentLocalDate;

    while (successful.has(cursor)) {
        current += 1;
        cursor = shiftLocalDate(cursor, -1);
    }

    const ordered = [...successful].sort();
    let best = 0;
    let run = 0;
    let previous: LocalDate | undefined;

    for (const date of ordered) {
        if (
            previous
            && shiftLocalDate(previous, 1) === date
        ) {
            run += 1;
        } else {
            run = 1;
        }

        best = Math.max(best, run);
        previous = date;
    }

    return {
        current,
        best,
    };
}

/**
 * R152: the R98 migration can leave a Fajr-based PersonalDay and a civil
 * PersonalDay with the same local date. They remain stored for audit, but
 * statistics must count only one operational PersonalDay per local date.
 * Prefer the R98 civil key, then use stable source metadata for older data.
 * This is a read-model projection only: no persisted instance is changed.
 */
function selectedStatisticDayIds(personalDays: readonly PersonalDay[]): ReadonlySet<string> {
    const preferredByDate = new Map<LocalDate, PersonalDay>();
    const priority = (day: PersonalDay): string => [
        day.boundary.key.startsWith("personal-day-civil:") ? "0" : "1",
        day.boundary.startAt,
        day.createdAt,
        day.id,
    ].join("|");
    for (const day of personalDays) {
        const date = day.boundary.localDate;
        const previous = preferredByDate.get(date);
        if (!previous || priority(day) < priority(previous)) {
            preferredByDate.set(date, day);
        }
    }
    return new Set([...preferredByDate.values()].map(day => day.id));
}

export function buildPersonalWorkspace(
    userId: string,
    snapshot: PersonalFoundationSnapshotPort,
    evaluatedAt?: string,
): PersonalWorkspace {
    const definitions = snapshot.listDefinitions(userId);
    const personalDays = snapshot.listPersonalDays(userId).filter(day=>day.userId===userId);
    const selectedDayIds = selectedStatisticDayIds(personalDays);
    const knownDayIds = new Set(personalDays.map(day => day.id));
    // Keep orphaned legacy execution readable, but never double-count
    // executions belonging to a superseded PersonalDay for the same date.
    const execution = snapshot.listDailyExecutionForUser(userId).filter(
        instance => !knownDayIds.has(instance.personalDayId)
            || selectedDayIds.has(instance.personalDayId),
    );

    const currentLocalDate =
        personalDays
            .map(day => day.boundary.localDate)
            .sort()
            .at(-1)
        ?? null;

    const dayBoundaries=new Map(personalDays.map(d=>[d.id,d.boundary]));
    const days=new Map(personalDays.map(d=>[d.id,d.boundary.localDate])),defs=new Map(definitions.map(d=>[d.id,d]));
    const streak = streaks(execution,currentLocalDate,defs);
    type LogEntry=NonNullable<ExecutionDefinition["activityLog"]>[number];
    const logIndex=new Map<string,Map<string,LogEntry[]>>();
    const logFor=(definition:ExecutionDefinition|undefined,executionId:string):readonly LogEntry[]=>{
        if(!definition)return [];
        let grouped=logIndex.get(definition.id);
        if(!grouped){
            grouped=new Map();
            for(const entry of definition.activityLog??[]){
                const entries=grouped.get(entry.executionId);
                if(entries)entries.push(entry);else grouped.set(entry.executionId,[entry]);
            }
            logIndex.set(definition.id,grouped);
        }
        return grouped.get(executionId)??[];
    };
    const rows:PersonalStatisticRow[]=execution.flatMap(e=>{
        const date=days.get(e.personalDayId)??e.scheduleOccurrenceKey;
        if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!currentLocalDate||date>currentLocalDate)return [];
        const definition=defs.get(e.definitionId);
        const log=logFor(definition,e.id);
        if(definition?.sessionPlan?.sessions.length&&!sessionScheduledOnDateR286(definition.sessionPlan,date)&&e.status!=="Completed"&&!log.some(entry=>entry.taskRecoveryTargetR288!==undefined))return [];
        const weight=Number.isFinite(e.eligibility.weight)&&e.eligibility.weight>0?e.eligibility.weight:1;
        const completionDate=e.completionDateR367;
        const newestSessionRecovery=log.filter(entry=>entry.achievementDateR367).at(-1);
        const metadataDate=completionDate??newestSessionRecovery?.achievementDateR367;
        const share=completedShareR331(e);
        const measured=measuredRecoveryScoreR288(log,e.id);
        const sessionPlan=definition?.sessionPlan;
        const projected=!measured&&sessionPlan?sessionAchievementOnDate(sessionPlan,definition.activityLog??[],date):null;
        const recoveredShare=measured?measured.recoveredShare:completionDate?share:log.reduce((total,entry)=>{
            if(!entry.achievementDateR367)return total;
            const session=sessionPlan?.sessions.find(s=>s.id===entry.taskSessionId);
            return total+(session?recordedSessionAchievement(session,entry):0);
        },0);
        const row:PersonalStatisticRow={id:e.id,definitionId:e.definitionId,title:definition?.title??e.title,kind:e.kind,date,
            weight:weight*(projected?.scheduled||1),status:e.status,
            amount:log.reduce((n,a)=>n+a.amount,0),unit:definition?.measurement?.unit??"",
            ...(projected?{sessionWeight:weight}:{}),
            ...(definition?.kind==="Task"&&definition.measurement&&!sessionPlan?{measuredRecoveryBaselineR288:measuredRecoveryBaselineR288(log,e.id,measuredRecoveryTargetR288(log,e.id,definition.measurement.target),dayBoundaries.get(e.personalDayId))}:{}),
            ...(projected?.scheduled===0||definition?.beveragePlan||["event","appointment"].includes(definition?.countdownPlan?.kind??"task")?{nonAchievement:true}:{}),
            ...(metadataDate?{completionDate:metadataDate,recoveredWeight:Math.min(weight*(projected?.scheduled||1),weight*recoveredShare)}:{}),
            credit:measured?measured.credit:projected?projected.scheduled?projected.earned/projected.scheduled:0:share};
        return [row];
    });
    // Only owner-scoped, explicitly issued day snapshots can contribute.
    const prayerAchievementR334: {date:LocalDate;score:PrayerDayScoreR334}[]=[];
    if(evaluatedAt&&currentLocalDate&&Number.isFinite(Date.parse(evaluatedAt))&&personalDays.some(day=>day.prayerScoreSnapshotR334!==undefined)){
        const contexts=snapshot.listDailyIslamicContexts?.(userId)??[];
        const contextIndex=new Map<string,Array<(typeof contexts)[number]>>();
        for(const context of contexts){
            const matches=contextIndex.get(context.personalDayId);
            if(matches)matches.push(context);else contextIndex.set(context.personalDayId,[context]);
        }
        for(const day of personalDays){
            if(!selectedDayIds.has(day.id)||!validPrayerScoreSnapshotR334(day.prayerScoreSnapshotR334))continue;
            const matches=contextIndex.get(day.id)??[];
            if(matches.length!==1)continue;
            const score=prayerScoreFromTrustedDayR334({userId,day,context:matches[0]!,currentDate:currentLocalDate,evaluatedAt,snapshot:day.prayerScoreSnapshotR334});
            if(score)prayerAchievementR334.push({date:day.boundary.localDate,score});
        }
    }
    const prayerScorePolicyR334=snapshot.getPrayerScorePolicyR334?.(userId);
    const profile=snapshot.getPersonalProfile?.(userId);
    const historicalEvents=snapshot.listHistoricalEvents?.(userId);
    const notificationHistory=snapshot.listNotificationHistory?.(userId);
    // Preserve legacy insights when no prayer policy is effective. For effective
    // days the server and UI both consume the same frozen execution weights and
    // separately projected prayer credit.
    const prayerByDate=new Map(prayerAchievementR334.map(day=>[day.date,day.score]));
    const insightDates=[...new Set([...rows.map(row=>row.date),...prayerByDate.keys()])].sort();
    const needsDatedInsights=prayerAchievementR334.length||rows.some(row=>row.completionDate||row.sessionWeight);
    const eligibleByDate=new Map<string,PersonalStatisticRow[]>();
    if(needsDatedInsights)for(const row of rows){
        if(row.recoveryBonus||row.nonAchievement||!countsTowardCompletion(row.status))continue;
        const group=eligibleByDate.get(row.date);
        if(group)group.push(row);else eligibleByDate.set(row.date,[row]);
    }
    const insightInputs=needsDatedInsights?insightDates.map(date=>{
        const prayer=prayerByDate.get(date)??null;
        const eligible=eligibleByDate.get(date)??[];
        const counted=eligible.filter(row=>row.kind!=="Habit"||!prayer?.excludedHabitDefinitionIds.includes(row.definitionId));
        return {date,prayer,ordinary:eligible.map(row=>({definitionId:row.definitionId,kind:row.kind,weight:row.weight,credit:row.credit??(row.status==="Completed"?1:0)})),scheduled:counted.length+(prayer?.rows.length??0),completed:counted.filter(row=>row.status==="Completed").length+(prayer?.rows.filter(row=>row.recorded).length??0)};
    }):[];
    const periodR334=(windowDays:number):PersonalPeriodInsight=>{
        if(!currentLocalDate)return periodInsight(execution,currentLocalDate,windowDays,defs);
        const startDate=shiftLocalDate(currentLocalDate,-(windowDays-1));
        const usesDatedRecovery=rows.some(row=>(row.completionDate||row.sessionWeight)&&row.date>=startDate&&row.date<=currentLocalDate);
        if(!usesDatedRecovery&&!prayerAchievementR334.some(day=>day.date>=startDate&&day.date<=currentLocalDate))return periodInsight(execution,currentLocalDate,windowDays,defs);
        const input=insightInputs.filter(day=>day.date>=startDate&&day.date<=currentLocalDate);
        const score=projectPrayerAchievementPeriodR334({startDate,endDate:currentLocalDate,currentDate:currentLocalDate,days:input});
        if(!score)return periodInsight(execution,currentLocalDate,windowDays,defs);
        const weight=score.weight,earned=score.earnedWeight;
        return {windowDays,scheduled:input.reduce((n,day)=>n+day.scheduled,0),completed:input.reduce((n,day)=>n+day.completed,0),
            completionRate:weight?Math.min(100,Math.round(100*earned/weight)):0,
            successfulDays:input.filter(day=>day.scheduled>0&&day.scheduled===day.completed).length};
    };
    const successR334=new Set(insightInputs.filter(day=>day.scheduled>0&&day.scheduled===day.completed).map(day=>day.date));
    let streakCurrentR334=0,streakBestR334=0;
    if(currentLocalDate&&prayerAchievementR334.length){
        for(let date=currentLocalDate;successR334.has(date);date=shiftLocalDate(date,-1))streakCurrentR334++;
        let run=0,previous:string|null=null;
        for(const date of [...successR334].sort()){
            run=previous&&shiftLocalDate(previous,1)===date?run+1:1;
            streakBestR334=Math.max(streakBestR334,run);previous=date;
        }
    }
    return Object.freeze({
        ...(profile!==undefined?{profile}:{}),
        ...(historicalEvents!==undefined?{historicalEvents:[...historicalEvents]}:{}),
        ...(notificationHistory!==undefined?{notificationHistory:[...notificationHistory]}:{}),
        ...(validPrayerScoreSnapshotR334(prayerScorePolicyR334)?{prayerScorePolicyR334}:{}),
        ...(prayerAchievementR334.length?{prayerAchievementR334}:{}),
        prayerHistoryR331:personalDays.filter(day=>selectedDayIds.has(day.id)&&day.userId===userId&&day.prayerRecordsR331?.length).map(day=>({date:day.boundary.localDate,records:(day.prayerRecordsR331??[]).filter(validPrayerRecordR331)})),
        fridayMosqueVisits:snapshot.listFridayMosqueVisits?.(userId)??[],
        statistics:{currentDate:currentLocalDate,rows:rows.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))},
        categories:[...new Set([...(snapshot.getCategories?.(userId)??DEFAULT_PERSONAL_CATEGORIES),...snapshot.listDefinitions(userId).map(d=>d.category??"عام")])],
        finance: snapshot.getFinance?.(userId) ?? emptyFinanceLedger(userId),
        definitions: orderedDefinitions(definitions),
        insights: {
            currentLocalDate,
            currentStreakDays: prayerAchievementR334.length?streakCurrentR334:streak.current,
            bestStreakDays: prayerAchievementR334.length?streakBestR334:streak.best,
            periods: {
                week: periodR334(7),
                month: periodR334(30),
                quarter: periodR334(90),
                year: periodR334(365),
            },
        },
    });
}
