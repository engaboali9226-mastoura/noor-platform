import {createContext,useContext} from "react";
import {createNoorSessionHandoff} from "./noor-n2-session-handoff.js";
import {finishPersonalEntry} from "./noor-entry-timing.js";
import {NoorContextHelp} from "./noor-context-help-r382.js";
import {countDailyAchievementUnits} from "./noor-daily-achievement-units.js";
import {usePublicHistory,historyDateLabel} from "./noor-public-history-r381.js";
import {applyFinanceOperation} from "../../noor-personal/src/domain/model.js";
import { taskSessionRecoveryDueR288, prepareTaskSessionPlan, sessionEventCredit, sessionAchievementShare, sessionAchievementOnDate, recordedSessionAchievement } from "../../noor-personal/src/domain/task-sessions.js";
import { NoorWordmark } from "./noor-wordmark.js";
import {useDashboardDialog,useDialogViewport} from "./noor-dashboard-dialog.js";
import { measuredRecoveryRemainingR288, measuredRecoveryTargetR288, measuredRecoveryScoreR288, prayerCaseR288, prayerDayScoreR334, validPrayerScoreSnapshotR334, type PrayerScoreSnapshotR334, R331_PRAYERS, validPrayerRecordR331, recoveryCreditR367, canRecoverDueDate, RECOVERY_LOOKBACK_DAYS, type PrayerRecordR331, type PrayerKeyR331, type PrayerModeR331, type PrayerTimingR331 } from "../../noor-personal/src/domain/completion-r331.js";
import { NoorBrandHeader, NOOR_BRAND } from "./noor-brand-r329.js";
import {NoorR323Icon} from "./noor-r323-icons.js";
import {NoorPersonalInitialSetupR321} from "./noor-personal-initial-setup-r321.js";
import {quranQuarterR289,quranQuarterForDateR289,validQuranPlanR289,type QuranHabitPlanR289} from "./noor-quran-quarters-r289.js";
import {automaticTaskSessionSchedule,createAutomaticTaskSessionDrafts,TaskSessionPlannerR254,TaskSessionListR254,sessionFinishedR254,sessionProgressR254,TASK_SESSION_STYLES_R254,type StoredTaskSessionPlanR254,type StoredTaskSessionR254} from "./noor-task-sessions-r254.js";
import {NoorBeverageTrackerR294,type BeverageRowR294} from "./noor-beverage-tracker-r294.js";
import type {NoorBeveragePlanR294,NoorCountdownPlanR301} from "./noor-personal-today-client.js";
import {UpcomingCountdownR301} from "./noor-upcoming-countdown-r301.js";
import {appointmentInstantR324,remainingAppointment,religiousEventsR324} from "./noor-upcoming-events-r324.js";
import {createResumeRecovery} from "./noor-resume-retry.js";
import { isNoorDurableOutboxCommand, validateNoorDurableOutboxEntry, putNoorDurableOutboxEntry, listNoorDurableOutboxEntries, deleteNoorDurableOutboxEntry, settleNoorClaimedCompletion, type NoorDurableOutboxEntry } from "./noor-personal-durable-outbox-r410.js";
import {createNoorCompletionQueueController,type CanonicalProjection} from "./noor-n2-queue-controller.js";
import {createNoorRecoveryPolicy,type RecoveryItem} from "./noor-n2-recovery-policy.js";
import {shouldRefreshNoorOnResume} from "./noor-resume-sync-r259.js";
import {revokeNoorBrowserSessionR269} from "./noor-session-logout-client-r269.js";
import type {NoorTaskSessionDraft} from "./noor-personal-today-client.js";
import { noorCategoryOptions, noorExistingCategory, noorProposeCategory } from "./category-selection-r163.js";
import { NoorThreeSpacesR171 } from "./noor-three-spaces-r171.js";
import { NoorWellbeingLabR165 } from "./noor-wellbeing-lab-r165.js";
import { noorLinkedActivityInsightsR312 } from "./noor-linked-activity-insights-r312.js";
import { NoorReminderSettingsR314, NoorReminderRibbonR314 } from "./noor-reminder-settings-r314.js";
import { noorDueRemindersR314 } from "./noor-reminders-r314.js";
import { NoorNotificationCenterR338,recoveryReminder,recoveryReminderSchedule,type NoorNotificationAppointmentR338 } from "./noor-notification-center-r338.js";
import { parseNoorReminderPlanR314, type NoorReminderPlanR314 } from "../../noor-personal/src/domain/reminder-plan-r314.js";
import { NoorAccountSettingsR312 } from "./noor-account-settings-r312.js";
import { parseStatisticRows, summarizeProgress, statisticPeriods, statisticDays, statisticEligible, statisticInsights, statisticCalendar, shiftStatisticMonth, wholeWeekAchievement, yesterdayAchievement, validStatisticDate, shiftStatisticDate, weeklyCardSummaryR332, parsePrayerStatisticDaysR334, weightedStatisticRowsR334, statisticEarnedShareR285, type PrayerStatisticDayR334, type WeightedStatisticRow, type StatisticRow } from "./progress-statistics.js";
import { loadCurrentWeather,type CurrentWeatherR338 } from "./public-weather-client.js";
import type { UpcomingFridaySchedule } from "./noor-friday-story-r370.js";
import { NoorR232TimeWindows } from "./noor-time-windows-r232.js";
import {noorFridayDisplay} from "./noor-friday-visibility-r310.js";
import {fridayVirtueR284} from "./noor-friday-virtues-r284.js";
import { r232LocalWeekday, r283CarriedNightWindow, r232DailyWindows, type R283PrecedingNight } from "./noor-islamic-daylight-r232.js";
import { NoorHabitWeightManagerR251, NoorPrayerScoreApprovalR334, prayerHabitCandidateR334 } from "./noor-habit-weight-manager-r251.js";
import { NoorR232ControlLocation } from "./noor-time-location-control-r232.js";
import { readNoorR232Preferences,saveNoorR232Preferences,type NoorR232Preferences,type NoorR232City } from "./noor-time-display-preferences-r232.js";
import { NOOR_APPEARANCES, readAppearance, saveAppearance, type NoorAppearance } from "./appearance-preference-store.js";
import { createPortal, flushSync } from "react-dom";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";

import {
  financeSummary,
  debtElapsedPeriod,
  financeEditToken,
  fetchNoorPersonalToday,
  fetchNoorPersonalResumeToday,
  fetchNoorPersonalResumeLegacy,
  fetchNoorPersonalWorkspace,
  invalidateNoorPersonalReads,
  fetchLatestNoorPersonalWorkspaceAfterConflict,
  sendNoorPersonalCommandDetailed,
  createR386CommandIntent,
  sendR386CommandIntent,
  inspectR386CommandReceipt,
  supportsR386AtomicSave,
} from "./noor-personal-today-client.js";
import {createReceiptCycle,eligibleReceipt,receiptDisposition,persistedCompletionCandidate,persistedCompletionProjection,historicalCompletionProjection,type Candidate as ReceiptBatchCandidate} from "./noor-n2-receipt-batch.js";
import {guardCompletionIntent} from "./noor-n2-completion-guard.js";

import type {
  FinanceLedger,
  FinanceOperation,
  NoorPersonalCommandInput,
  R386CommandIntent,
  NoorPersonalCommandReply,
  NoorPersonalTodayResult,
  NoorPersonalWorkspaceResult,
} from "./noor-personal-today-client.js";

export interface NoorPersonalApplicationViewProps {
  readonly initialResult?: NoorPersonalTodayResult;
  readonly initialWorkspace?: NoorPersonalWorkspaceResult;
  readonly onInitialSessionExpired?:()=>void;
}

type FastCommand=Extract<NoorPersonalCommandInput,{type:'set-execution-completed'|'record-activity'|'edit-activity-note'|'correct-historical-execution'|'record-historical-progress'|'record-task-session-progress'|'complete-task-session'|'record-prayer-r331'|'create-definition'|'update-definition'|'adjust-beverage-serving'|'finance'|'set-personal-profile'|'configure-reminder'|'recover-historical-execution'|'recover-task-session-r331'|'edit-task-general-note'|'edit-task-session-note'}>;
type BeverageAdjustment=Extract<FastCommand,{type:"adjust-beverage-serving"}>;
function matchesBeverageDefinition(id:string,reference:string):boolean{
  return id===reference||reference.startsWith("pending:")&&id.startsWith("definition-request:")&&id.endsWith(`:${reference.slice(8)}`);
}
type DefinitionSave = Extract<FastCommand,{type:'create-definition'|'update-definition'}>;
function isDefinitionSave(command:NoorPersonalCommandInput):command is DefinitionSave {
  return command.type==='create-definition'||command.type==='update-definition';
}
function isSessionSave(command:NoorPersonalCommandInput):command is Extract<FastCommand,{type:'record-task-session-progress'|'complete-task-session'}> {
  return command.type==='record-task-session-progress'||command.type==='complete-task-session';
}
type FastCompletion=Extract<NoorPersonalCommandInput,{type:'set-execution-completed'|'correct-historical-execution'}>;
function isFastCompletion(command:NoorPersonalCommandInput):command is FastCompletion{return command.type==='set-execution-completed'||command.type==='correct-historical-execution';}
function sameCompletionTarget(a:ReceiptBatchCandidate['command'],b:ReceiptBatchCandidate['command']):boolean{return a.type===b.type&&a.executionId===b.executionId&&(a.type!=="correct-historical-execution"||(b.type==="correct-historical-execution"&&a.localDate===b.localDate));}
function makeCompletionProjection(owner:string,view:TodayViewModel|null,workspace:WorkspaceViewModel|null):CanonicalProjection|undefined{
  if(!view?.localDate||workspace?.finance?.userId!==owner)return undefined;
  return {ownerId:owner,todayDate:view.localDate,today:[...view.tasks,...view.habits],history:workspace.statistics.rows};
}
type RecoveryCommand=Extract<FastCommand,{type:"recover-historical-execution"|"recover-task-session-r331"}>;
function isRecoveryCommand(command:FastCommand):command is RecoveryCommand {
  return command.type==="recover-historical-execution"||command.type==="recover-task-session-r331";
}
function fastFailureKey(change:FastChange):string {
  const {command}=change;
  if(isFastCompletion(command))return `completion:${change.executionId}`;
  if(command.type==="record-prayer-r331")return `prayer:${command.localDate}:${command.key}`;
  if(isDefinitionSave(command))return `definition:${change.definitionId}`;
  if(command.type==="finance")return `finance:${command.operation.id}`;
  if(command.type==="set-personal-profile")return "profile";
  if(command.type==="configure-reminder")return `reminder:${command.definitionId}`;
  if(command.type==="recover-historical-execution")return `recovery:${change.executionId}`;
  if(command.type==="edit-task-general-note")return `task-note:${command.definitionId}`;
  if(command.type==="edit-task-session-note")return `session-note:${command.definitionId}:${command.taskSessionId}`;
  return `entry:${command.entryId}`;
}
type FastChange={
  command:FastCommand;
  executionId:string;
  definitionId:string;
  title:string;
  entry?:ActivityEntry;
  definition?:DefinitionItem;
  prayerAt?:string;
  beforeSave?:()=>Promise<void>;
  submittedAt?:string;
  // Only an explicitly retried ambiguous candidate write keeps these bytes.
  atomicAttempt?:{intent:R386CommandIntent;command:NoorPersonalCommandInput};
  atomicOwner?:string|null;
  // If an older absolute completion failed, keep the latest choice reviewable.
  // An ambiguous atomic predecessor must resolve its original receipt first.
  completionPredecessor?:FastChange;
  receiptPredecessorConfirmed?:boolean;
  receiptRejected?:boolean;
  completionOwner?:string|null;
};
type UnknownRecord = Record<string, unknown>;

type ExecutionItem = Readonly<{
  weight:number;
  credit?:number;
  completionDate?:string;
  recoveredWeight?:number;
  id: string;
  definitionId: string;
  title: string;
  status: string;
  kind: "Task" | "Habit";
}>;

type ActivityEntry = Readonly<{ id:string; executionId:string; localDate:string; at:string; note:string; amount:number; endReason:"achieved"|"expired"|"cancelled"|null; taskSessionId?:string; taskRecoveryTargetR288?:number; taskRecoveryBaselineR288?:number; sessionDayCredit?:number; sessionAchievementShare?:number; performedOnR331?:string; achievementDateR367?:string; beverageTime?:string }>;
type DefinitionItem = Readonly<{
  reminderPlan?:NoorReminderPlanR314;
  weight:number;
  displayOrder?:number;
  timeOfDay?:string;
  quranPlan?:QuranHabitPlanR289;
  beveragePlan?:NoorBeveragePlanR294;
  countdownPlan?:NoorCountdownPlanR301;
  revisionId:string;
  measurement?: {target:number;unit:string};
  activityLog: readonly ActivityEntry[];
  sessionPlan?: StoredTaskSessionPlanR254;
  taskGeneralNote?: string;
  description?: string;
  subcategory?: string;
  id: string;
  title: string;
  kind: "Task" | "Habit";
  state: string;
  category: string;
  scheduleKind: "OneTime" | "Daily" | "Weekdays";
  oneTimeDate?:string;
  weekdays: readonly number[];
  startDate: string;
  endDate: string | null;
  importance: string;
}>;

function previewDefinition(command:DefinitionSave,id:string,previous:DefinitionItem|undefined,at:string):DefinitionItem {
  const sessionPlan=command.sessionPlan===undefined?previous?.sessionPlan:prepareTaskSessionPlan(previous?.sessionPlan,command.sessionPlan,previous?.activityLog??[],command.measurement,at);
  const quranPlan=command.quranPlan===undefined?previous?.quranPlan:command.quranPlan;
  const beveragePlan=command.beveragePlan===undefined?previous?.beveragePlan:command.beveragePlan;
  const countdownPlan=command.countdownPlan===undefined?previous?.countdownPlan:command.countdownPlan;
  const description=command.description??previous?.description;
  const subcategory=command.subcategory??previous?.subcategory;
  return {
    id,revisionId:"",kind:command.kind,state:previous?.state??"Active",activityLog:previous?.activityLog??[],
    title:command.title,category:command.category,importance:command.importance,weight:command.weight??previous?.weight??1,
    scheduleKind:command.scheduleKind,...(command.scheduleKind==="OneTime"?{oneTimeDate:command.startDate}:{}),weekdays:command.weekdays,startDate:command.startDate,endDate:command.endDate,
    ...(previous?.displayOrder!==undefined?{displayOrder:previous.displayOrder}:{}),
    ...(previous?.taskGeneralNote?{taskGeneralNote:previous.taskGeneralNote}:{}),
    ...(previous?.reminderPlan?{reminderPlan:previous.reminderPlan}:{}),
    ...(command.measurement?{measurement:command.measurement}:{}),...(command.timeOfDay?{timeOfDay:command.timeOfDay}:{}),
    ...(sessionPlan?{sessionPlan}:{}),...(quranPlan?{quranPlan}:{}),...(beveragePlan?{beveragePlan}:{}),
    ...(countdownPlan?{countdownPlan}:{}),...(description?{description}:{}),...(subcategory?{subcategory}:{}),
  };
}

type PeriodInsight = Readonly<{
  windowDays: number;
  scheduled: number;
  completed: number;
  completionRate: number;
  successfulDays: number;
}>;

type WorkspaceViewModel = Readonly<{
  profile?:Readonly<{displayName:string;avatarUrl:string|null;birthDate:string|null;updatedAt:string}>|null;
  historicalEvents?:readonly Readonly<{id:string;userId:string;calendar:"gregorian"|"hijri";year:number|null;month:number;day:number;title:string;details:string;source:string;enabled:boolean;createdAt:string;updatedAt:string}>[];
  notificationHistory?:readonly Readonly<{id:string;userId:string;kind:"reminder"|"appointment";title:string;targetId:string;scheduledFor:string;occurredAt:string;readAt:string|null}>[];
  prayerScorePolicyR334?:PrayerScoreSnapshotR334|null;
  prayerAchievementR334?:readonly PrayerStatisticDayR334[];
  prayerHistoryR331:readonly Readonly<{date:string;records:readonly PrayerRecordR331[]}>[];
  fridayMosqueVisits:readonly Readonly<{localDate:string;hour:1|2|3|4|5}>[];
  statistics:Readonly<{currentDate:string|null;rows:readonly StatisticRow[]}>;
  categories:readonly string[];
  finance: FinanceLedger | null;
  definitions: readonly DefinitionItem[];
  currentStreakDays: number;
  bestStreakDays: number;
  periods: Readonly<{
    week: PeriodInsight;
    month: PeriodInsight;
    quarter: PeriodInsight;
    year: PeriodInsight;
  }>;
}>;

type TodayViewModel = Readonly<{
  localDate:string|null;
  timeZone: string;
  personalDayState: string;
  nextPrayer: Readonly<{
    name: string;
    at: string;
  }> | null;
  prayerTimes: readonly Readonly<{
    key: string;
    label: string;
    at: string;
  }>[];
  nextFajrAt: string | null;
  precedingNight?:R283PrecedingNight|null;
  upcomingFriday:UpcomingFridaySchedule|null;
  location: HeaderLocation | null;
  locationRevisionId:string|null;
  tasks: readonly ExecutionItem[];
  habits: readonly ExecutionItem[];
}>;

type HeaderLocation = Readonly<{
  city: string;
  country: string;
  latitude: number;
  longitude: number;
}>;

const PRAYER_NAMES: Readonly<Record<string, string>> = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
  Sunrise: "الشروق",
};

const STATUS_LABELS: Readonly<Record<string, string>> = {
  Planned: "مخطط",
  InProgress: "قيد التنفيذ",
  Pending: "بانتظار التنفيذ",
  Completed: "مكتمل",
  Deferred: "مؤجل",
  Cancelled: "ملغي",
  Skipped: "متجاوز",
  Missed: "فائت",
  Suppressed: "موقوف",
};

const WEEKDAYS = [
  [0, "الأحد"],
  [1, "الاثنين"],
  [2, "الثلاثاء"],
  [3, "الأربعاء"],
  [4, "الخميس"],
  [5, "الجمعة"],
  [6, "السبت"],
] as const;

const COMMON_CATEGORIES = [
  "الصحة والرياضة",
  "العبادات",
  "العمل",
  "التعلم",
  "الأسرة",
  "الشؤون الشخصية",
  "الأدوية والمكملات الغذائية",
] as const;

const PAGE_STYLES = `
.np-page button.np-day-remaining{border:0;background:transparent;color:inherit;cursor:pointer;font:inherit;border-radius:10px;padding:8px}
.np-page button.np-day-remaining:focus-visible{outline:3px solid #287b65;outline-offset:2px}
.np-r286-remaining-backdrop{position:fixed;inset:0;z-index:11000;display:grid;place-items:center;padding:14px;background:#12243777;direction:rtl}
.np-r286-remaining-dialog{width:min(100%,540px);max-height:calc(100dvh - 28px);overflow:auto;padding:20px;border-radius:20px;background:var(--panel,#fff);color:var(--text,#183b56);box-shadow:0 20px 60px #10203340}
.np-r286-remaining-dialog header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
.np-r286-remaining-dialog h2{margin:0;font-size:20px}
.np-r286-remaining-dialog ul{padding:0;list-style:none;margin:0;display:grid;gap:7px}
.np-r286-remaining-dialog li{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px;border:1px solid var(--border,#e5e8eb);border-radius:11px}
.np-r286-remaining-dialog li span:first-child{display:grid;gap:3px}
.np-r286-remaining-dialog li small{color:var(--muted,#637687)}
.np-r286-inline-category{display:flex;align-items:center;gap:7px;flex:1;flex-wrap:wrap}
.np-r286-inline-category input{flex:1 1 145px}

  :root { color-scheme: light; }
  body { margin:0; background:#f7f4ee; }
  .np-page,.np-page *{box-sizing:border-box}
  .np-page{
    --bg:#f7f4ee;
    --panel:#fffdf9;
    --panel-2:#ffffff;
    --panel-soft:#f9f7f2;
    --border:#e7dfd2;
    --border-strong:#d9c9ad;
    --text:#102a43;
    --muted:#6b7f92;
    --muted-2:#8d9baa;
    --gold:#b8862b;
    --gold-soft:#fff4d6;
    --surface-elevated:#ffffff;
    --green:#2f8f6b;
    min-height:100vh;
    color:var(--text);
    background:
      radial-gradient(circle at 92% 4%,rgba(219,191,130,.20),transparent 26rem),
      radial-gradient(circle at 6% 18%,rgba(202,220,226,.24),transparent 24rem),
      linear-gradient(180deg,#fbfaf7 0%,#f5f1e9 100%);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;
    position:relative;overflow-x:hidden;
  }
  .np-page::before{
    content:"";position:fixed;inset:0;pointer-events:none;opacity:.16;
    background-image:
      linear-gradient(30deg,transparent 24%,rgba(184,134,43,.10) 25%,rgba(184,134,43,.10) 26%,transparent 27%,transparent 74%,rgba(184,134,43,.10) 75%,rgba(184,134,43,.10) 76%,transparent 77%),
      linear-gradient(150deg,transparent 24%,rgba(184,134,43,.07) 25%,rgba(184,134,43,.07) 26%,transparent 27%,transparent 74%,rgba(184,134,43,.07) 75%,rgba(184,134,43,.07) 76%,transparent 77%);
    background-size:44px 76px;background-position:right -18px top -20px;
    mask-image:linear-gradient(90deg,transparent 0%,black 13%,black 87%,transparent 100%);
  }
  .np-watermark{display:none}
  .np-wrap{position:relative;z-index:1;width:min(1376px,calc(100% - 32px));margin:0 auto;padding:32px 0 60px}
  .np-topbar{
    min-height:132px;display:grid;grid-template-columns:minmax(0,1.03fr) minmax(0,.97fr);
    grid-template-areas:"calendar status";align-items:center;gap:22px;margin-bottom:18px;
    padding:6px 138px 6px;direction:ltr;position:relative;
    border:1px solid #e9e0d1;border-radius:26px;
    background:
      radial-gradient(circle at 84% 35%,rgba(203,218,223,.38),transparent 16rem),
      radial-gradient(circle at 12% 75%,rgba(221,203,166,.23),transparent 17rem),
      rgba(255,253,249,.96);
    box-shadow:0 16px 42px rgba(81,61,31,.10),inset 0 1px 0 rgba(255,255,255,.9)
  }
  .np-topbar::after{
    content:"";position:absolute;right:4%;left:4%;bottom:0;height:42px;pointer-events:none;opacity:.12;
    background:linear-gradient(90deg,transparent,#7393a7 18%,#5f7f91 33%,transparent 34%,transparent 66%,#5f7f91 67%,#7393a7 82%,transparent);
    clip-path:polygon(0 100%,0 86%,6% 86%,8% 55%,10% 86%,20% 86%,22% 40%,24% 86%,37% 86%,39% 64%,41% 86%,58% 86%,60% 34%,62% 86%,76% 86%,78% 60%,80% 86%,91% 86%,93% 48%,95% 86%,100% 86%,100% 100%);
  }
  .np-brand{position:absolute;right:24px;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;direction:rtl;z-index:2}
  .np-logo-frame{
    width:96px;height:96px;border-radius:50%;overflow:hidden;background:#fff;
    border:1.5px solid #c9a64a;box-shadow:0 10px 28px rgba(106,78,25,.16),0 0 0 6px rgba(255,255,255,.72);flex:0 0 auto
  }
  .np-platform-logo{display:block;width:100%;height:100%;object-fit:cover;object-position:center}
  .np-brand-subtitle{margin:0;color:var(--muted);font-size:11px;font-weight:700}
  .np-state-logo{display:block;width:76px;height:76px;object-fit:cover;object-position:center;border-radius:50%;background:#fff;border:1px solid #e6d7bc;margin:0 0 14px auto;box-shadow:0 8px 24px rgba(81,61,31,.10)}
  .np-top-actions{position:absolute;left:24px;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;direction:rtl;z-index:2}
  .np-icon-btn{
    width:54px;height:54px;display:grid;place-items:center;border:1px solid #e6d7bc;border-radius:17px;
    background:rgba(255,255,255,.94);color:#b8862b;cursor:pointer;transition:.18s ease;
    box-shadow:0 8px 22px rgba(89,63,23,.10)
  }
  .np-icon-btn:hover{background:#fffaf0;border-color:#c9a64a;transform:translateY(-2px)}
  .np-icon-btn svg{width:23px;height:23px}
  .np-r338-bell{position:relative}
  .np-r338-badge{position:absolute;top:-6px;right:-6px;min-width:19px;height:19px;padding:0 5px;display:grid;place-items:center;border:2px solid #fffdfa;border-radius:999px;background:#a65c4c;color:#fff;font-size:10px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
  .np-r338-alert-overlay{position:fixed;inset:0;z-index:5000;display:grid;place-items:center;padding:18px;background:rgba(19,31,40,.36);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
  .np-r338-alert-sheet{width:min(560px,100%);max-height:min(78dvh,760px);overflow:auto;overscroll-behavior:contain;padding:22px;border:1px solid rgba(220,224,225,.88);border-radius:24px;background:rgba(255,254,251,.98);color:#18364a;box-shadow:0 24px 70px rgba(24,43,57,.24)}
  .np-r338-alert-sheet>header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:14px;border-bottom:1px solid #e9e5dc}
  .np-r338-alert-sheet>header h2{margin:0;font-size:21px}.np-r338-alert-sheet>header p{margin:5px 0 0;color:#74818b;font-size:12px}
  .np-r338-alert-sheet>header>button{width:36px;height:36px;border:1px solid #e3e6e5;border-radius:12px;background:#f8f9f7;color:#526675;font:inherit;font-size:23px;line-height:1;cursor:pointer}
  .np-r338-alert-group{margin-top:16px}.np-r338-alert-group h3{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:14px}.np-r338-alert-group h3 span{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#f4eee2;color:#8c6e36;font-size:11px}
  .np-r338-alert-row{width:100%;min-height:58px;display:flex;align-items:center;gap:11px;margin-top:6px;padding:10px 12px;border:1px solid #e8e9e5;border-radius:15px;background:rgba(255,255,255,.78);color:inherit;text-align:right;font:inherit;cursor:pointer;transition:background .15s,border-color .15s}
  .np-r338-alert-row:hover{background:#f7f6f0;border-color:#d5c9aa}
  .np-r338-alert-mark{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;border-radius:12px;background:#f4eee2;color:#9b7a3e}.np-r338-alert-mark svg{width:18px;height:18px}.np-r338-alert-mark.appointment{font-size:22px}
  .np-r338-alert-copy{min-width:0;flex:1;display:grid;gap:3px}.np-r338-alert-copy strong{overflow-wrap:anywhere;font-size:13px}.np-r338-alert-copy small{color:#71808b;font-size:11px;line-height:1.6}.np-r338-alert-arrow{color:#9a8a68;font-size:24px;line-height:1}
  .np-r338-alert-empty{margin:18px 0;padding:16px;border:1px dashed #d8d9d4;border-radius:14px;color:#71808b;text-align:center;font-size:13px;line-height:1.8}
  .np-r338-alert-sheet>footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:17px;padding-top:14px;border-top:1px solid #e9e5dc}.np-r338-alert-sheet>footer button{min-height:38px;padding:8px 13px;border:1px solid #d9e1e4;border-radius:11px;background:#f3f7f7;color:#315367;font:inherit;font-size:12px;font-weight:700;cursor:pointer}.np-r338-alert-sheet>footer span{color:#7c8990;font-size:10px}
  .np-header-calendar{
    grid-area:calendar;direction:rtl;text-align:center;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-inline:8px
  }
  .np-header-day{
    margin:0 0 8px;font-family:"Al Bayan","Geeza Pro","Noto Naskh Arabic","Traditional Arabic",Tahoma,Arial,sans-serif;
    font-size:clamp(32px,3vw,38px);font-weight:700;line-height:1.05;color:#10354a;letter-spacing:.01em;position:relative
  }
  .np-header-day::after{content:"";display:block;width:170px;height:1px;background:linear-gradient(90deg,transparent,#c9a64a,transparent);margin:7px auto 0}
  .np-header-date-pair{width:100%;display:grid;grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr);align-items:center;column-gap:18px;padding-top:0;position:relative;direction:ltr}
  .np-header-date-block{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-family:"Al Bayan","Geeza Pro","Noto Naskh Arabic","Traditional Arabic",serif;direction:rtl}.np-header-date-block:first-child{justify-self:end}.np-header-date-block:last-child{justify-self:start}
  .np-header-date-main{color:#183b56;font-size:13px;font-weight:700;line-height:1.5;white-space:nowrap}
  .np-header-date-accessible{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
  .np-header-date-main.hijri{color:#52677b}
  .np-header-date-caption{color:#8293a6;font-size:10px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}
  .np-header-date-divider{width:1px;height:36px;background:#d7c8ae}
  .np-header-status{grid-area:status;direction:rtl;min-width:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:0 12px}
  .np-header-clock{color:#102a43;font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;font-size:clamp(32px,2.7vw,36px);font-weight:760;line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap}
  .np-header-location{margin-top:5px;display:flex;align-items:center;gap:7px;color:#6b7f92;font-size:13px;font-weight:650}
  .np-header-location svg{width:18px;height:18px;color:#315f7b;flex:0 0 auto}
  .np-header-weather{margin-top:5px;display:flex;align-items:center;gap:9px;color:#6b7f92;transform:translateX(18px)}
  .np-weather-details{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 9px;max-width:100%;color:#788692;font-size:10px;line-height:1.5}
  .np-weather-icon{width:44px;height:34px;position:relative;display:inline-block;flex:0 0 auto}
  .np-weather-icon::before{content:"";position:absolute;width:18px;height:18px;border-radius:50%;background:#f7c948;top:0;right:6px;box-shadow:0 0 0 6px rgba(247,201,72,.10)}
  .np-weather-icon::after{content:"";position:absolute;width:31px;height:15px;border-radius:14px 14px 9px 9px;background:#dbe8ef;bottom:1px;left:1px;box-shadow:10px -6px 0 -4px #dbe8ef}
  .np-header-temperature{color:#102a43;font-family:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;font-size:28px;font-weight:760;font-variant-numeric:tabular-nums}
  .np-weather-caption{font-size:11px;color:#8a99a8}
  .np-card{border:1px solid #e9e0d1;border-radius:30px;background:rgba(255,253,249,.96);box-shadow:0 12px 34px rgba(81,61,31,.08)}
  .np-prayer-card{padding:12px 18px;margin-bottom:14px;overflow:hidden;direction:rtl;position:relative}
  .np-prayer-card::before{
    content:"";position:absolute;inset:0;pointer-events:none;opacity:.28;
    background:
      radial-gradient(circle at 8% 8%,rgba(184,134,43,.10),transparent 10rem),
      radial-gradient(circle at 95% 92%,rgba(112,151,169,.10),transparent 13rem)
  }
  .np-prayer-card-head{display:flex;align-items:center;justify-content:flex-start;gap:8px;margin-bottom:8px;padding:0;position:relative}
  .np-prayer-card-icon{width:28px;height:28px;display:grid;place-items:center;color:#b8862b;flex:0 0 auto}
  .np-prayer-card-icon svg{width:26px;height:26px}
  .np-prayer-card-title{margin:0;color:#10354a;font-family:"Al Bayan","Geeza Pro","Noto Naskh Arabic","Traditional Arabic",serif;font-size:21px;font-weight:760;line-height:1}
  .np-prayer-times{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;direction:rtl;position:relative}
  .np-prayer{
    min-height:92px;padding:5px 7px;border:1px solid #e5e8eb;border-radius:15px;background:rgba(255,255,255,.94);
    text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:.18s ease;position:relative;
    box-shadow:0 5px 14px rgba(66,78,87,.045)
  }
  .np-prayer:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(66,78,87,.07)}
  .np-prayer-symbol{width:28px;height:28px;margin-bottom:2px;color:#2e5c7b;display:grid;place-items:center;border-radius:50%;background:#eef4f7}
  .np-prayer-symbol svg{width:16px;height:16px}
  .np-prayer-label{display:block;margin-bottom:3px;color:#183b56;font-family:"Al Bayan","Geeza Pro","Noto Naskh Arabic","Traditional Arabic",serif;font-size:14px;font-weight:700;line-height:1.15}
  .np-prayer-time{color:#102a43;font-family:"Al Bayan","Geeza Pro","Noto Naskh Arabic","Traditional Arabic",serif;font-size:16px;font-weight:760;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.1}
  .np-prayer.is-next{border-color:#d6a52f;background:linear-gradient(145deg,#fff8e7 0%,#fff0c7 100%);box-shadow:0 8px 20px rgba(184,134,43,.11)}
  .np-prayer.is-next .np-prayer-symbol{color:#9b6807;background:#fde8b0}
  .np-prayer.is-next .np-prayer-label{color:#8c5b00}.np-prayer.is-next .np-prayer-time{color:#6f4a00}
  .np-countdown{margin-top:3px;width:auto;display:flex;align-items:center;justify-content:center;gap:5px;min-height:20px;padding:3px 7px;border:0;border-radius:999px;background:linear-gradient(180deg,#d4a137,#b77d12);color:#fff;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;box-shadow:0 4px 9px rgba(154,103,14,.15)}
  .np-countdown svg{width:11px;height:11px;flex:0 0 auto}
  .np-night-event .np-prayer-symbol{color:#315f7b;background:#edf3f8}
  .np-main-grid{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(320px,430px);gap:18px;align-items:start;direction:ltr}
  .np-category-grid{display:grid;grid-template-columns:1fr;gap:16px;direction:rtl}
  .np-category{padding:18px;border-radius:22px}
  .np-category-head{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px}
  .np-category-title{margin:0;font-size:18px;font-weight:790;color:#183b56}
  .np-category-count{padding:4px 8px;border-radius:999px;background:#f2eee6;color:#6b7f92;font-size:10px}
  .np-list{display:grid;gap:12px}
  .np-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border:1px solid #e5e8eb;border-radius:16px;background:#fff;min-height:68px}
  .np-item-main{min-width:0}.np-item-title{margin:0;font-size:15px;font-weight:720;color:#102a43}
  .np-item-meta{display:flex;gap:8px;align-items:center;margin-top:6px;color:#6b7f92;font-size:10.5px}
  .np-kind-badge{padding:4px 8px;border-radius:999px;background:#eef3f6;color:#52677b}
  .np-btn{border:1px solid #c9d7df;border-radius:10px;background:#f6fafb;color:#315f7b;padding:7px 10px;cursor:pointer;font:inherit;font-size:10.5px;font-weight:730;transition:.16s ease}
  .np-btn:hover:not(:disabled){background:#edf5f7;transform:translateY(-1px)}
  .np-btn.secondary{width:34px;height:34px;padding:0;border-radius:50%;border-color:#7cc2a8;background:#eef9f4;color:#287a5e;font-size:0}.np-btn.secondary::after{content:"↺";font-size:15px}
  .np-btn.complete{width:34px;height:34px;padding:0;border-radius:50%;border-color:#d2ae5b;background:#fff8e7;color:#946400;font-size:0}.np-btn.complete::after{content:"✓";font-size:15px}
  .np-btn.danger{border-color:#efb7b7;background:#fff3f3;color:#b14a4a}.np-btn:disabled{opacity:.45;cursor:not-allowed;transform:none}
  .np-side-stack{display:grid;gap:14px;direction:rtl}
  .np-side-card{padding:16px;border-radius:18px}
  .np-side-title,.np-summary-heading{margin:0 0 2px;font-size:22px;color:#183b56;font-weight:760}
  .np-metric-card{padding:16px;border-radius:18px;min-height:104px;display:flex;flex-direction:column;justify-content:center;gap:8px;background:#fff;border-color:#e5e8eb}
  .np-metric-label{color:#6b7f92;font-size:12px}.np-metric-value{color:#8c5b00;font-size:28px;font-weight:820;font-variant-numeric:tabular-nums}.np-metric-copy{color:#8d9baa;font-size:10.5px}
  .np-status-row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;color:var(--muted);font-size:10.5px}.np-status-row+.np-status-row{border-top:1px solid #edf0f2}.np-status-value{color:#183b56;font-weight:760}
  .np-mini-stat{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0}.np-mini-stat-label{color:var(--muted);font-size:10px}.np-mini-stat-value{font-size:16px;font-weight:820}
  .np-empty{padding:22px 15px;border:1px dashed #d8dee3;border-radius:13px;color:var(--muted);text-align:center}.np-empty strong{display:block;margin-bottom:5px;color:#183b56;font-size:12px}.np-empty span{font-size:10.5px}
  .np-insights{margin-top:22px;padding:20px;border-radius:24px}.np-insights-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:12px}.np-insights-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
  .np-insight{padding:16px;border:1px solid #e5e8eb;border-radius:18px;background:#fff;min-height:112px}.np-insight-label{color:#6b7f92;font-size:12px}.np-insight-rate{margin:8px 0 4px;font-size:28px;font-weight:820;color:#8c5b00}.np-insight-copy{color:#8d9baa;font-size:10px}.np-streaks{color:#6b7f92;font-size:10.5px}
  .np-action-error{margin:0 0 12px;padding:10px 12px;border:1px solid #efb7b7;border-radius:11px;background:#fff3f3;color:#b14a4a;font-size:11px}
  .np-control{padding:22px}.np-control-head{display:flex;justify-content:space-between;gap:16px;align-items:center;margin-bottom:18px}.np-control-title{margin:0;font-size:23px;color:#183b56}.np-control-subtitle{margin:5px 0 0;color:var(--muted);font-size:11px}
  .np-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;padding:17px;border:1px solid #e5e8eb;border-radius:15px;background:#fbfaf7;margin-bottom:18px}.np-field{display:grid;gap:6px}.np-field.full{grid-column:1/-1}.np-label{font-size:10.5px;color:#52677b;font-weight:700}
  .np-input,.np-select{width:100%;border:1px solid #dce3e7;border-radius:10px;background:#fff;color:#102a43;padding:9px 10px;outline:none;font:inherit;font-size:11px}.np-input:focus,.np-select:focus{border-color:#8fb5c8;box-shadow:0 0 0 3px rgba(79,130,158,.08)}
  .np-weekdays{display:flex;flex-wrap:wrap;gap:6px}.np-weekday{display:flex;align-items:center;gap:4px;padding:6px 8px;border:1px solid #e1e6e9;border-radius:9px;background:#fff;font-size:9.5px;color:#52677b}
  .np-form-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:8px}.np-definitions{display:grid;gap:8px}.np-definition{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid #e5e8eb;border-radius:12px;background:#fff}.np-definition-name{font-weight:740;font-size:12px}.np-definition-copy{margin-top:4px;color:var(--muted);font-size:9.5px}.np-definition-actions{display:flex;gap:6px;flex-wrap:wrap}
  .np-platform-title{color:#183b56;font-weight:800}
  .np-eyebrow{color:#8d9baa}
  @media(max-width:1180px){
    .np-wrap{width:min(100% - 28px,1376px)}.np-topbar{min-height:126px;padding:6px 116px;gap:16px}.np-logo-frame{width:88px;height:88px}.np-header-day{font-size:35px}.np-header-date-main{font-size:14px}.np-header-clock{font-size:32px}
    .np-main-grid{grid-template-columns:minmax(0,1.75fr) minmax(280px,360px)}.np-prayer-times{grid-template-columns:repeat(8,minmax(0,1fr));gap:7px}.np-prayer{min-height:88px;padding-inline:6px}.np-prayer-time{font-size:15px}
  }
  @media(max-width:900px){
    .np-topbar{min-height:122px;padding:6px 90px;gap:10px}.np-logo-frame{width:72px;height:72px}.np-brand{right:12px}.np-top-actions{left:12px}.np-icon-btn{width:48px;height:48px;border-radius:15px}
    .np-header-day{font-size:31px;margin-bottom:7px}.np-header-date-pair{column-gap:12px;grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr)}.np-header-date-main{font-size:11px}.np-header-date-caption{display:none}.np-header-clock{font-size:27px}.np-header-location{font-size:10px;margin-top:5px}.np-header-weather{margin-top:5px;transform:translateX(14px)}.np-weather-caption{display:none}.np-weather-icon{transform:scale(.82)}.np-header-temperature{font-size:24px}
    .np-prayer-card{padding:10px 8px}.np-prayer-times{grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}.np-prayer{min-height:84px;padding:4px}.np-prayer-label{font-size:12px}.np-prayer-time{font-size:14px}.np-main-grid{grid-template-columns:1fr}.np-side-stack{grid-template-columns:repeat(2,minmax(0,1fr));direction:rtl}.np-summary-heading{grid-column:1/-1}.np-insights-grid{grid-template-columns:repeat(2,1fr)}
  }
  @media(max-width:600px){
    .np-wrap{width:min(100% - 18px,1376px);padding-top:12px}.np-topbar{min-height:auto;grid-template-columns:1fr;grid-template-areas:"calendar" "status";padding:88px 14px 20px;gap:16px;border-radius:24px}
    .np-brand{right:12px;top:12px;transform:none}.np-top-actions{left:12px;top:20px;transform:none}.np-logo-frame{width:66px;height:66px}.np-header-calendar{padding:0}.np-header-day{font-size:31px}.np-header-date-pair{grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr);column-gap:10px}.np-header-date-main{font-size:12px}.np-header-status{padding:14px 0 0;border-top:1px solid #e7dfd2}.np-header-clock{font-size:30px}.np-header-weather{transform:none}
    .np-prayer-card-title{font-size:20px}.np-prayer-times{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.np-prayer{min-height:88px}.np-side-stack{grid-template-columns:1fr}.np-insights-grid{grid-template-columns:1fr}.np-item,.np-definition{align-items:flex-start}.np-form{grid-template-columns:1fr}.np-field.full,.np-form-actions{grid-column:auto}
  }

/* NOOR_READABILITY_APPROVED_V1 BEGIN; verified preview CSS preserved verbatim. */
/* NOOR preview only. No colors, font families, logos, routes or application logic changed. */
.np-page .np-label { font-size:13px; line-height:1.5; }
.np-page .np-control-subtitle, .np-page .np-brand-subtitle, .np-page .np-metric-copy,
.np-page .np-kind-badge, .np-page .np-category-count, .np-page .np-header-date-caption,
.np-page .np-weather-caption, .np-page .np-item-meta > span:not(.np-kind-badge),
.np-page .np-empty > span,
.np-page .np-insight-copy, .np-page .np-streaks { font-size:12px; line-height:1.5; }
.np-page .np-btn:not(.secondary):not(.complete) { font-size:13px; line-height:1.4; }
.np-page .np-input, .np-page .np-select { font-size:14px; line-height:1.5; }
.np-page .np-item-meta { flex-wrap:wrap; row-gap:6px; }
@media (max-width:600px) { .np-page .np-input, .np-page .np-select { font-size:16px; } }
@media (max-width:900px) { .np-page .np-header-location > span { font-size:12px; line-height:1.5; } }
@media (min-width:601px) and (max-width:900px) { .np-page .np-header-date-main { font-size:12px; line-height:1.5; } }
/* NOOR_READABILITY_APPROVED_V1 END */

/* NOOR_DASHBOARD_R63 BEGIN */
.np-topbar[data-testid="platform-topbar"]{direction:ltr;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"status calendar"}
.np-control-icon{color:#315f7b;background:linear-gradient(145deg,#fff,#eef3f6);border-color:#d6e0e5;box-shadow:0 5px 14px rgba(24,59,86,.09),inset 0 1px 0 #fff}
.np-control-icon:focus-visible{outline:3px solid #8fb5c8;outline-offset:4px}
.np-execution-stack,.np-habits-section{min-width:0;display:grid;gap:16px;direction:rtl}
.np-section-heading{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:2px 4px}
.np-section-heading h2{margin:0;font-size:22px;color:#183b56}
.np-section-heading>span{font-size:12px;color:#52677b}
.np-category-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));align-items:start}
.np-habit-category{min-width:0;padding:18px;background:linear-gradient(155deg,#fffefa,#fff);border-color:#e7dfd0}
.np-category-heading{min-width:0;display:grid;gap:8px;justify-items:start}
.np-category-heading .np-category-title{overflow-wrap:anywhere;line-height:1.55}
.np-category-progress{position:relative;width:64px;height:64px;flex:0 0 64px;color:#a47a22;direction:ltr}
.np-category-progress svg{width:100%;height:100%;transform:rotate(-90deg)}
.np-category-progress circle{fill:none;stroke-width:4.5}
.np-ring-track{stroke:#efe9dd}
.np-ring-value{stroke:currentColor;stroke-linecap:round}
.np-category-progress>span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:750;font-variant-numeric:tabular-nums;color:#183b56}
.np-category-progress small{font-size:11px;margin-left:1px}
.np-category-progress.is-complete{color:#287a5e}
.np-habit-category .np-item{padding:12px;gap:10px;min-width:0;align-items:center}
.np-execution-stack .np-item-title{overflow-wrap:anywhere;line-height:1.6}
.np-execution-stack .np-item .np-btn{flex-shrink:0;min-width:34px}
.np-habits-empty{grid-column:1/-1}
@media(max-width:600px){
 .np-topbar[data-testid="platform-topbar"]{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"status calendar";gap:10px;padding:88px 10px 20px}
 .np-topbar[data-testid="platform-topbar"] .np-header-status{border-top:0;padding:0}
 .np-topbar[data-testid="platform-topbar"] .np-header-day{font-size:28px}
 .np-topbar[data-testid="platform-topbar"] .np-header-day::after{width:100%;max-width:130px}
 .np-topbar[data-testid="platform-topbar"] .np-header-date-pair{display:flex;flex-direction:column;gap:5px}
 .np-topbar[data-testid="platform-topbar"] .np-header-date-divider{width:36px;height:1px}
 .np-topbar[data-testid="platform-topbar"] .np-header-location{flex-wrap:wrap;justify-content:center;gap:4px}
 .np-topbar[data-testid="platform-topbar"] .np-header-location>span{overflow-wrap:anywhere;text-align:center}
 .np-topbar[data-testid="platform-topbar"] .np-header-clock{font-size:27px}
}
/* NOOR_HEADER_POSITION_R63B */
/* NOOR_DASHBOARD_R63 END */
/* NOOR_HEADER_CENTER_R63C BEGIN */
.np-topbar[data-testid="platform-topbar"] .np-header-calendar,
.np-topbar[data-testid="platform-topbar"] .np-header-status{align-items:center;text-align:center}
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;width:100%}
.np-topbar[data-testid="platform-topbar"] .np-header-date-block{align-items:center;justify-content:center;justify-self:center;text-align:center;max-width:100%}
.np-topbar[data-testid="platform-topbar"] .np-header-date-divider{width:32px;height:1px;flex:0 0 1px;margin-inline:auto}
.np-topbar[data-testid="platform-topbar"] .np-header-location,
.np-topbar[data-testid="platform-topbar"] .np-header-weather{align-self:center;justify-content:center;max-width:100%;margin-inline:auto;text-align:center;transform:none}
/* NOOR_HEADER_CENTER_R63C END */



/* NOOR_DATES_PRAYER_TIMERS_R64 BEGIN */
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair{display:flex;flex-direction:row;flex-wrap:nowrap;justify-content:center;align-items:center;gap:10px;width:100%;direction:ltr}
.np-topbar[data-testid="platform-topbar"] .np-header-date-block{flex:0 1 auto;min-width:0;text-align:center;align-items:center;justify-self:center}
.np-topbar[data-testid="platform-topbar"] .np-header-date-divider{width:1px;height:30px;flex:0 0 1px;margin:0}
.np-date-compact{display:none}
.np-prayer-times{grid-template-columns:repeat(auto-fit,minmax(min(100%,110px),1fr));align-items:stretch}
.np-prayer{min-width:0;display:flex;flex-direction:column;align-items:center;overflow:hidden}
.np-prayer .np-countdown{box-sizing:border-box;max-width:100%;min-width:0;flex:0 0 auto;align-self:center;justify-content:center;padding:4px 6px;gap:4px;line-height:1.35;direction:ltr;white-space:nowrap;font-size:11px}
.np-prayer .np-countdown>span{min-width:0;font-variant-numeric:tabular-nums}
.np-prayer .np-countdown svg{flex:0 0 11px}
.np-night-event .np-countdown{background:linear-gradient(180deg,#47758f,#315f7b);box-shadow:0 4px 9px rgba(49,95,123,.14)}
@media(max-width:900px){
 .np-date-full{display:none}
 .np-date-compact{display:inline}
 .np-topbar[data-testid="platform-topbar"] .np-header-date-pair{gap:5px}
 .np-topbar[data-testid="platform-topbar"] .np-header-date-main{font-size:12px}
}
/* NOOR_DATES_PRAYER_TIMERS_R64 END */

/* NOOR_ARABIC_MONTHS_SINGLE_PRAYER_ROW_R64B BEGIN */
.np-topbar[data-testid="platform-topbar"] .np-date-full{display:inline}
.np-topbar[data-testid="platform-topbar"] .np-date-compact{display:none}
/* NOOR_DATE_ALIGNMENT_R66C */
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair{display:grid;grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr);align-items:center;gap:8px;direction:ltr;width:100%}
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair>.np-header-date-block{width:fit-content;min-width:0;max-width:100%;grid-row:1}
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair>.np-header-date-block:first-child{grid-column:3;justify-self:start}
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair>.np-header-date-block:last-child{grid-column:1;justify-self:end}
.np-topbar[data-testid="platform-topbar"] .np-header-date-pair>.np-header-date-divider{grid-column:2;grid-row:1;justify-self:center;margin:0}
.np-topbar[data-testid="platform-topbar"] .np-header-day{align-self:center;text-align:center;margin-inline:0}
.np-topbar[data-testid="platform-topbar"] .np-header-date-block{justify-self:stretch;min-width:0}
.np-topbar[data-testid="platform-topbar"] .np-header-date-main{white-space:normal;text-wrap:balance;line-height:1.55;max-width:100%;overflow-wrap:normal}
.np-topbar[data-testid="platform-topbar"] .np-header-date-divider{justify-self:center}
.np-topbar[data-testid="platform-topbar"] .np-header-weather{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);direction:rtl;align-items:center;gap:6px;width:100%;max-width:100%;transform:none}
.np-topbar[data-testid="platform-topbar"] .np-header-temperature{grid-column:2;grid-row:1;justify-self:center}
.np-topbar[data-testid="platform-topbar"] .np-weather-icon{grid-column:1;grid-row:1;justify-self:end}
.np-topbar[data-testid="platform-topbar"] .np-weather-caption{grid-column:3;grid-row:1;justify-self:start;white-space:nowrap}
.np-prayer-times{display:flex;flex-wrap:nowrap;gap:8px;align-items:stretch;overflow-x:auto;overflow-y:hidden;padding:2px 2px 9px;scroll-padding-inline:2px;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}
.np-prayer-times:focus-visible{outline:2px solid #8fb5c8;outline-offset:-2px}
.np-prayer-times .np-prayer{flex:1 0 110px;min-width:110px;margin:0}
/* NOOR_ARABIC_MONTHS_SINGLE_PRAYER_ROW_R64B END */

/* NOOR_EIGHT_PRAYERS_FIT_R64C BEGIN */
.np-prayer-times{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;overflow:visible;padding:2px 0 8px}
.np-prayer-times .np-prayer{min-width:0;width:100%;padding:6px 4px;flex:initial}
.np-countdown-full{display:inline}
.np-countdown-compact{display:none}
@media(max-width:900px){
 .np-prayer-times{gap:4px}
 .np-prayer .np-countdown{padding:3px 2px;gap:0;max-width:100%}
 .np-prayer .np-countdown>svg{display:none}
 .np-prayer .np-countdown-full{display:none}
 .np-prayer .np-countdown-compact{display:grid;gap:1px;text-align:center;font-size:11px;line-height:1.3}
 .np-countdown-compact>span{display:flex;justify-content:center;align-items:baseline;gap:2px;direction:ltr}
 .np-countdown-compact small{font-size:9px;font-weight:600}
 .np-prayer-time{white-space:normal;line-height:1.4}
}
@media(max-width:600px){
 .np-prayer-card{padding:10px 5px}
 .np-prayer-times{gap:2px}
 .np-prayer-times .np-prayer{padding:5px 1px;border-radius:9px}
 .np-prayer-label{font-size:10.5px;line-height:1.5;overflow-wrap:anywhere}
 .np-prayer-time{font-size:10.5px;line-height:1.5;overflow-wrap:normal}
 .np-prayer-symbol{width:22px;height:22px;flex:0 0 22px}
 .np-prayer-symbol svg{width:14px;height:14px}
}
/* NOOR_EIGHT_PRAYERS_FIT_R64C END */

/* NOOR_HORIZONTAL_COUNTDOWN_R64D BEGIN */
.np-prayer .np-countdown{display:flex;flex-direction:row;align-items:center;justify-content:center;font-size:11px;line-height:1.35;white-space:nowrap;direction:ltr}
.np-prayer .np-countdown-digits{display:block;white-space:nowrap;font-size:11px;line-height:1.35;font-variant-numeric:tabular-nums}
@media(max-width:900px){
 .np-prayer .np-countdown{padding:4px 1px}
 .np-prayer .np-countdown>svg{display:none}
}
@media(max-width:600px){
 .np-prayer-card{width:calc(100% + 10px);margin-inline:-5px;padding-inline:4px}
 .np-prayer-times{gap:1px}
 .np-prayer-times .np-prayer{padding-inline:0}
 .np-prayer .np-countdown{width:100%;max-width:100%;padding:4px 0;border-radius:8px}
 .np-prayer .np-countdown-digits{font-family:Arial,sans-serif;font-size:11px;letter-spacing:-.3px}
}
/* NOOR_HORIZONTAL_COUNTDOWN_R64D END */

/* NOOR_WIDE_COUNTDOWN_PILL_R64E BEGIN */
.np-prayer .np-countdown{width:100%;max-width:100%;box-sizing:border-box;min-height:24px;align-self:stretch;padding:4px 2px;border-radius:999px;justify-content:center}
.np-prayer .np-countdown-digits{flex:0 0 auto}
@media(max-width:600px){.np-prayer .np-countdown{padding:4px 0}}
/* NOOR_WIDE_COUNTDOWN_PILL_R64E END */
/* NOOR_CONTROL_CENTER_R65 BEGIN */
.np-cc{padding:0;overflow:hidden;border-radius:24px;background:#faf9f6}
.np-cc-header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:22px 26px;border-bottom:1px solid #e4e4df;background:rgba(255,255,255,.8)}
.np-cc-kicker{font-size:12px;color:#6b7f92;margin:0 0 5px;line-height:1.6}
.np-cc-layout{display:grid;grid-template-columns:180px minmax(0,1fr) 260px;align-items:start;direction:rtl;min-height:540px}
.np-cc-layout:has(.np-cc-themes){grid-template-columns:180px minmax(0,1fr)}
.np-cc-nav{padding:20px 12px;display:grid;gap:6px;align-content:start;min-width:0}
.np-cc-nav-item{display:flex;align-items:center;gap:10px;padding:11px 12px;border:0;border-radius:11px;background:transparent;color:#52677b;font:inherit;font-size:14px;text-align:right;cursor:pointer}
.np-cc-nav-item svg,.np-cc-row-icon svg{width:21px;height:21px;flex-shrink:0}
.np-cc-nav-item small{margin-inline-start:auto;font-size:12px;font-variant-numeric:tabular-nums}
.np-cc-nav-item.is-selected{background:#e7ecee;color:#183b56;font-weight:750}
.np-cc-nav-note{font-size:12px;color:#6b7f92;line-height:1.9;padding:14px 10px}
.np-cc-main{min-width:0;min-height:540px;background:#fff;padding:25px;border-inline:1px solid #e9e9e4}
.np-cc-title{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:22px}
.np-cc-title h2{margin:0;font-size:24px;color:#183b56}.np-cc-title p{margin:5px 0 0;font-size:13px;color:#6b7f92}
.np-cc-button{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:8px 13px;border:1px solid #d8dfe3;border-radius:10px;background:#fff;color:#315f7b;cursor:pointer;font:inherit;font-size:13px;font-weight:650;line-height:1.5;gap:6px}
.np-cc-button.primary{background:#315f7b;color:#fff;border-color:#315f7b}.np-cc-button.danger{color:#ad4545;background:#fff7f6;border-color:#edcfcb}
.np-cc-button:disabled{opacity:.5;cursor:wait}.np-cc button:focus-visible,.np-cc input:focus-visible,.np-cc select:focus-visible{outline:3px solid #8fb5c8;outline-offset:2px}
.np-cc-tools{display:grid;grid-template-columns:minmax(0,1fr) 140px;gap:10px}.np-cc-tools .np-input,.np-cc-tools .np-select{min-height:42px}
.np-cc-results{font-size:12px;color:#6b7f92;margin:16px 0 8px}.np-cc-list{display:grid;gap:4px}
.np-cc-row{width:100%;display:flex;gap:12px;align-items:center;padding:14px 11px;text-align:right;border:1px solid transparent;border-radius:13px;background:transparent;cursor:pointer;font:inherit;color:#183b56;min-width:0}
.np-cc-row:hover{background:#f6f8f9}.np-cc-row.is-selected{background:#eef4f7;border-color:#d9e7ee}.np-cc-row-icon{display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border-radius:11px;background:#f0f2f3;color:#52677b}
.np-cc-row-copy{display:grid;gap:6px;flex:1;min-width:0}.np-cc-row-copy strong{font-size:14px;overflow-wrap:anywhere}.np-cc-row-copy>span{font-size:12px;line-height:1.8;color:#6b7f92;overflow-wrap:anywhere}
.np-cc-status{font-size:11px;white-space:nowrap;padding:4px 7px;border-radius:7px;background:#eaf4ef;color:#32765d}.np-cc-status.paused{background:#fff3d9;color:#91671b}.np-cc-status.archived{background:#eceff1;color:#67747d}
.np-cc-inspector{padding:25px 20px;min-width:0}.np-cc-inspector h2{font-size:20px;line-height:1.7;margin:0 0 20px;overflow-wrap:anywhere}.np-cc-inspector dl{margin:0;display:grid;gap:7px}.np-cc-inspector dt{font-size:12px;color:#6b7f92}.np-cc-inspector dd{font-size:13px;line-height:1.9;margin:0 0 12px;overflow-wrap:anywhere}
.np-cc-actions{display:grid;gap:10px;margin-top:20px}.np-cc-help{font-size:12px;line-height:1.9;color:#6b7f92}.np-cc-confirm{padding:12px;border:1px solid #edcfcb;border-radius:12px;background:#fff7f6}.np-cc-confirm p{font-size:13px;line-height:1.8}.np-cc-confirm .np-cc-button{margin:3px}
.np-cc-create{margin-top:20px;padding:18px;background:#f8f9fa;border:1px solid #e4e8eb;border-radius:14px}.np-cc-create[hidden]{display:none}.np-cc-create h3{margin:0 0 18px}.np-cc-create .np-form{margin:0}
.np-cc-create .np-form-actions .np-btn.complete{width:auto;height:auto;min-height:40px;font-size:13px;padding:8px 16px;border-radius:10px}.np-cc-create .np-form-actions .np-btn.complete::after{content:none}
.np-cc-themes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:16px}.np-cc-theme{border:1px solid #dce2e5;border-radius:16px;padding:12px;background:#fff;display:grid;gap:10px;color:#183b56;text-align:right;font:inherit;cursor:pointer}.np-cc-theme[aria-pressed=true]{outline:2px solid #527d93;outline-offset:2px}.np-cc-theme>span:not(.np-cc-theme-preview),.np-cc-theme small{font-size:12px;line-height:1.8;color:#6b7f92}
.np-cc-theme-preview{display:flex;gap:7px;background:#f7f1e6;padding:18px 12px;border-radius:9px;height:90px;align-items:stretch}.np-cc-theme-preview i{background:#fffaf0;border:1px solid #dccb9b;border-radius:5px;flex:1}.np-cc-theme.light .np-cc-theme-preview{background:#edf1f4}.np-cc-theme.light i{background:white;border-color:#cfd7df}.np-cc-theme.dark .np-cc-theme-preview{background:#19222c}.np-cc-theme.dark i{background:#303d4b;border-color:#536477}
.np-page[data-appearance=light]{background:#f2f4f6;--bg:#f2f4f6;--panel:#fff;--border:#e0e4e8}.np-page[data-appearance=light]::before{opacity:.04}.np-page[data-appearance=light] .np-topbar,.np-page[data-appearance=light] .np-card{background:#fff;border-color:#e0e4e8}
.np-page[data-appearance=dark]{background:#151c24;color:#e2eaf2;--text:#e2eaf2;--muted:#afbdca;--border:#3a4959;--panel:#202b36;--panel-2:#202b36;--panel-soft:#263340}.np-page[data-appearance=dark]::before{opacity:.035}
.np-page[data-appearance=dark] :is(.np-card,.np-topbar,.np-prayer,.np-item,.np-insight,.np-cc-main,.np-cc-theme,.np-cc-header,.np-cc-create,.np-cc-row-icon){background:#202b36;border-color:#3a4959;color:#e2eaf2}
.np-page[data-appearance=dark] :is(h1,h2,h3,.np-item-title,.np-header-day,.np-header-clock,.np-header-date-main,.np-header-temperature,.np-prayer-label,.np-prayer-time,.np-metric-value,.np-metric-label,.np-insight-rate,.np-cc-row,.np-category-progress>span){color:#e2eaf2}
.np-page[data-appearance=dark] :is(.np-header-date-caption,.np-header-location,.np-weather-caption,.np-metric-copy,.np-cc-help,.np-cc-kicker,.np-cc-results,.np-cc-title p,.np-cc-row-copy>span,.np-cc-inspector dt,.np-cc-nav-note,.np-cc-theme>span:not(.np-cc-theme-preview),.np-cc-theme small){color:#afbdca}
.np-page[data-appearance=dark] :is(.np-input,.np-select,.np-cc-button){background:#18232e;border-color:#4b5f70;color:#e2eaf2}.np-page[data-appearance=dark] .np-cc-button.primary{background:#396c8a;color:#fff}.np-page[data-appearance=dark] .np-cc-button.danger{background:#38282e;color:#ffb7b0}.np-page[data-appearance=dark] .np-cc-confirm{background:#38282e;border-color:#805257}
.np-page[data-appearance=dark] :is(.np-cc-row.is-selected,.np-cc-nav-item.is-selected){background:#304759;color:#eef6ff;border-color:#4c708a}.np-page[data-appearance=dark] .np-cc-nav-item{color:#bdcad6}.np-page[data-appearance=dark] .np-prayer.is-next{background:#473a20;border-color:#b28d43}
@media(max-width:1100px){.np-cc-layout{grid-template-columns:150px minmax(0,1fr)}.np-cc-inspector{grid-column:2;border-top:1px solid #e4e8eb}.np-cc-main{min-height:350px}}
@media(max-width:700px){.np-cc-header{padding:18px 14px;align-items:flex-start}.np-cc-header .np-control-title{font-size:22px}.np-cc-layout,.np-cc-layout:has(.np-cc-themes){display:flex;flex-direction:column;min-height:0}.np-cc-nav{display:flex;width:100%;padding:10px;gap:5px;border-bottom:1px solid #e4e8eb}.np-cc-nav-item{flex:1;justify-content:center;font-size:13px;padding:10px 5px;gap:5px}.np-cc-nav-note{display:none}.np-cc-nav-item svg{width:17px;height:17px}.np-cc-main,.np-cc-inspector{width:100%;padding:18px 12px;min-height:0;border-inline:0}.np-cc-tools{grid-template-columns:minmax(0,1fr) 110px}.np-cc-row{flex-wrap:wrap;padding:12px 8px;gap:8px}.np-cc-row-copy{flex-basis:calc(100% - 48px)}.np-cc-status{margin-inline-start:44px}.np-cc-create{padding:12px}}
/* NOOR_CONTROL_CENTER_R65 END */

/* NOOR_CONTROL_HEADER_R65B BEGIN */
.np-cc-header{min-height:108px;direction:rtl;align-items:center;padding:20px 24px;gap:18px}
.np-cc-heading{display:flex;align-items:center;gap:16px;min-width:0}
.np-cc-heading-copy{min-width:0;text-align:right}
.np-cc-heading-copy .np-control-title{margin:0;line-height:1.5;font-size:27px}
.np-cc-heading-copy .np-cc-kicker{margin:0 0 3px;font-size:12px;letter-spacing:0}
.np-cc-header-logo{width:64px;height:64px;flex:0 0 64px;border-radius:50%;box-shadow:0 4px 12px rgba(81,61,31,.08)}
.np-cc-header>.np-cc-button{flex-shrink:0;margin-inline-start:auto}
@media(max-width:700px){
 .np-cc-header{min-height:88px;padding:15px 12px;gap:10px}
 .np-cc-heading{gap:10px}
 .np-cc-header-logo{width:46px;height:46px;flex-basis:46px}
 .np-cc-heading-copy .np-control-title{font-size:21px}
 .np-cc-header>.np-cc-button{font-size:12px;padding:7px 9px}
}
/* NOOR_CONTROL_HEADER_R65B END */

/* NOOR_CONTROL_MODAL_R65C BEGIN */
.np-cc-shell{display:grid;gap:18px}
.np-cc-shell>.np-cc-header{border:1px solid #e4e4df;border-radius:22px;background:#fff;box-shadow:0 5px 20px rgba(24,59,86,.04)}
.np-cc-modal-backdrop[hidden]{display:none}
.np-cc-modal-backdrop{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(13,25,38,.42);backdrop-filter:blur(6px);direction:rtl}
.np-cc-modal{width:min(680px,100%);max-height:calc(100dvh - 40px);display:flex;flex-direction:column;background:#fff;color:#183b56;border:1px solid #e1e6e9;border-radius:22px;box-shadow:0 24px 90px rgba(8,21,34,.25);outline:none;overflow:hidden}
.np-cc-modal-head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 24px;border-bottom:1px solid #e6e9ec;flex-shrink:0}
.np-cc-modal-head h2{font-size:23px;margin:0;line-height:1.5}
.np-cc-modal-body{padding:22px 24px;overflow-y:auto;min-height:0;overscroll-behavior:contain}
/* NOOR_R130_MODAL_SCROLL_SAVE: keep editing actions visible on narrow screens. */
.np-cc-modal-backdrop{overflow-y:auto;overscroll-behavior:contain}
.np-cc-modal{min-height:0;max-height:calc(100dvh - 20px)}
.np-cc-modal-body{flex:1 1 auto;min-height:0;max-height:calc(100dvh - 175px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.np-definition-footer-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.np-cc-modal-footer .np-definition-save-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:10px 17px;background:#287b65;color:#fff;border:1px solid #287b65;border-radius:11px;font-weight:700;cursor:pointer}
.np-cc-modal-footer .np-definition-save-button:disabled{opacity:.65;cursor:wait}
.np-cc-modal-footer .np-definition-save-button svg{display:block;flex:0 0 18px}
@media(max-width:600px){.np-cc-modal-footer{flex-wrap:wrap;gap:8px}.np-definition-footer-actions{width:100%;justify-content:stretch}.np-definition-footer-actions>.np-cc-button{flex:1 1 0}.np-cc-modal-body{max-height:calc(100dvh - 155px)}}
.np-cc-modal-body .np-form{margin:0}
.np-cc-modal .np-form-actions .np-btn.complete{width:auto;height:auto;min-height:42px;font-size:13px;padding:9px 18px;border-radius:10px}
.np-cc-modal .np-form-actions .np-btn.complete::after{content:none}
.np-cc-modal-footer{padding:12px 24px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid #e6e9ec;flex-shrink:0}
.np-cc-modal-footer>span{font-size:12px;color:#6b7f92}
.np-cc-modal button:focus-visible,.np-cc-modal input:focus-visible,.np-cc-modal select:focus-visible{outline:3px solid #8fb5c8;outline-offset:2px}
.np-page[data-appearance=dark] .np-cc-modal{background:#202b36;color:#e2eaf2;border-color:#3a4959}
.np-page[data-appearance=dark] :is(.np-cc-modal-head,.np-cc-modal-footer){border-color:#3a4959}
.np-page[data-appearance=dark] .np-cc-modal-footer>span{color:#afbdca}
@media(max-width:600px){.np-cc-shell{gap:12px}.np-cc-modal-backdrop{padding:10px}.np-cc-modal{max-height:calc(100dvh - 20px);border-radius:18px}.np-cc-modal-head{padding:16px}.np-cc-modal-body{padding:18px 16px}.np-cc-modal-footer{padding:12px 16px}.np-cc-modal .np-form{grid-template-columns:1fr}.np-cc-modal-head h2{font-size:21px}}
/* NOOR_CONTROL_MODAL_R65C END */

/* NOOR_INLINE_DETAILS_R65D BEGIN */
.np-cc-layout,.np-cc-layout:has(.np-cc-themes){grid-template-columns:180px minmax(0,1fr)}
/* NOOR_R135_CONTROL_CARDS_AND_PORTAL_MODAL_BEGIN */
.np-cc-tools.np-cc-tools-habit-cards-r135{grid-template-columns:minmax(0,1fr) minmax(130px,150px) minmax(150px,200px)}
.np-cc-category-groups-r135{display:grid;gap:12px;min-width:0}
.np-cc-category-card-r135{min-width:0;overflow:hidden;border:1px solid var(--border);border-radius:17px;background:var(--panel);box-shadow:0 3px 15px #1020330b}
.np-cc-category-card-r135>summary{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:16px;min-height:58px;cursor:pointer;list-style:none;color:var(--text);font-size:15px}
.np-cc-category-card-r135>summary::-webkit-details-marker{display:none}
.np-cc-category-card-r135>summary:focus-visible{outline:3px solid #86b29f;outline-offset:-3px}
.np-cc-category-card-r135[open]>summary{border-bottom:1px solid var(--border)}
.np-cc-category-card-heading-r135{display:grid;gap:5px;min-width:0}
.np-cc-category-card-heading-r135 strong{overflow-wrap:anywhere}
.np-cc-category-card-heading-r135 small{font-size:12px;color:var(--muted)}
.np-cc-category-chevron-r135{flex:0 0 10px;width:10px;height:10px;border-inline-end:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .15s ease}
.np-cc-category-card-r135[open] .np-cc-category-chevron-r135{transform:rotate(225deg)}
.np-cc-category-items-r135{display:grid;gap:4px;padding:8px;min-width:0}
.np-cc-category-items-r135 .np-cc-expandable{border-color:var(--border)}
/* This overlay is portaled beside .np-page, outside clipped .np-cc and animated .np-wrap. */
.np-cc-modal-backdrop{z-index:12000;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;padding:clamp(7px,2vh,18px);align-items:center;justify-content:center}
.np-cc-modal-backdrop,.np-cc-modal-backdrop *{box-sizing:border-box}
.np-cc-modal-backdrop .np-cc-modal{position:relative;min-width:0;width:min(680px,100%);min-height:0;max-height:100%;display:flex;flex-direction:column;overflow:hidden;flex:0 1 680px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}
.np-cc-modal-backdrop .np-cc-modal-head,.np-cc-modal-backdrop .np-cc-modal-footer{flex:0 0 auto}
.np-cc-modal-backdrop .np-cc-modal-body{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.np-cc-modal-backdrop[data-appearance="dark"] .np-cc-modal{background:#202b36;color:#e2eaf2;border-color:#3a4959}
.np-cc-modal-backdrop[data-appearance="dark"] .np-cc-modal-head,.np-cc-modal-backdrop[data-appearance="dark"] .np-cc-modal-footer{border-color:#3a4959}
.np-cc-modal-backdrop[data-appearance="dark"] .np-cc-modal-footer>span{color:#afbdca}
.np-cc-modal-backdrop[data-appearance="dark"] .np-cc-modal .np-input,.np-cc-modal-backdrop[data-appearance="dark"] .np-cc-modal .np-select{background:#24363e;color:#e2eaf2;border-color:#465963}
@media(max-width:700px){.np-cc-tools.np-cc-tools-habit-cards-r135{grid-template-columns:1fr 1fr}.np-cc-tools-habit-cards-r135 .np-input{grid-column:1/-1}.np-cc-modal-backdrop .np-cc-modal{max-height:100%;border-radius:16px}.np-cc-modal-backdrop .np-cc-modal-head{padding:12px 14px}.np-cc-modal-backdrop .np-cc-modal-body{padding:15px 14px}.np-cc-modal-backdrop .np-cc-modal-footer{padding:9px 12px}.np-cc-category-card-r135>summary{padding:13px}}
@media(max-width:420px){.np-cc-tools.np-cc-tools-habit-cards-r135{grid-template-columns:1fr}.np-cc-tools-habit-cards-r135 .np-input{grid-column:auto}.np-cc-modal-footer>span{display:none}}
/* NOOR_R135_CONTROL_CARDS_AND_PORTAL_MODAL_END */
.np-cc-expandable{min-width:0;border:1px solid transparent;border-radius:14px;overflow:hidden}
.np-cc-expandable:has(.np-cc-inline-detail){border-color:#d9e7ee;background:#f8fafb}
.np-cc-row{border-radius:12px}
.np-cc-inline-detail{padding:20px 22px;border-top:1px solid #dde7ed;min-width:0}
.np-cc-inline-detail h2{margin:0 0 16px;font-size:20px;overflow-wrap:anywhere}
.np-cc-inline-detail dl{margin:0;display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px 18px;font-size:13px;line-height:1.9}
.np-cc-inline-detail dt{color:#6b7f92}.np-cc-inline-detail dd{margin:0;overflow-wrap:anywhere}
.np-cc-inline-detail .np-cc-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.np-cc-inline-detail .np-cc-confirm{flex-basis:100%}
.np-page[data-appearance=dark] .np-cc-expandable:has(.np-cc-inline-detail){background:#1d2a35;border-color:#4c708a}
.np-page[data-appearance=dark] .np-cc-inline-detail{border-color:#3a4959}.np-page[data-appearance=dark] .np-cc-inline-detail dt{color:#afbdca}
@media(max-width:1100px){.np-cc-layout{grid-template-columns:150px minmax(0,1fr)}}
@media(max-width:700px){.np-cc-inline-detail{padding:16px 12px}.np-cc-inline-detail dl{grid-template-columns:90px minmax(0,1fr);gap:8px 12px}}
/* NOOR_INLINE_DETAILS_R65D END */

/* NOOR_COMPACT_VISIBLE_DETAILS_R65E BEGIN */
.np-cc-inline-detail{padding:14px 16px;max-height:min(440px,calc(100dvh - 48px));overflow-y:auto;overscroll-behavior:contain;scroll-margin-block:20px;scrollbar-gutter:stable}
.np-cc-inline-detail h2{font-size:17px;margin:0 0 10px;line-height:1.6}
.np-cc-inline-detail .np-cc-kicker{margin-bottom:3px}
.np-cc-inline-detail dl{grid-template-columns:100px minmax(0,1fr);gap:6px 12px;font-size:12px;line-height:1.8}
.np-cc-inline-detail .np-cc-actions{margin-top:12px;gap:8px}
.np-cc-inline-detail .np-cc-button{min-height:36px;padding:6px 11px;font-size:12px}
@media(max-width:700px){.np-cc-inline-detail{padding:12px;max-height:calc(100dvh - 48px)}.np-cc-inline-detail dl{grid-template-columns:85px minmax(0,1fr)}}
/* NOOR_COMPACT_VISIBLE_DETAILS_R65E END */

/* NOOR_PERMANENT_DELETE_R66 */
.np-cc-heading-copy{display:flex;align-items:center;min-height:64px}
.np-cc-heading-copy .np-control-title{margin:0}
@media(max-width:700px){.np-cc-heading-copy{min-height:46px}}

/* NOOR_PROGRESS_R67 */
.np-activity-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}.np-pencil{display:grid;place-items:center;min-width:40px;min-height:40px;padding:8px}.np-habit-check{width:24px;height:24px;accent-color:#287b65;cursor:pointer}.np-progress-copy{display:grid;gap:6px;font-size:13px;margin-top:9px}.np-progress-copy progress{width:100%;height:7px;accent-color:#287b65}.np-activity-note{font-size:13px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0;color:#657589}.np-activity-backdrop{position:fixed;inset:0;z-index:10000;background:#12243766;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}.np-activity-dialog{box-sizing:border-box;width:min(100%,480px);max-height:calc(100dvh - 32px);overflow:auto;background:#fff;color:#183b56;border-radius:22px;padding:24px;box-shadow:0 20px 70px #10203340}.np-activity-dialog h2{font-size:21px;margin:0 0 8px}.np-activity-dialog form{display:grid;gap:14px}.np-activity-dialog label{display:grid;gap:7px;font-size:14px;line-height:1.7}.np-activity-dialog input,.np-activity-dialog textarea,.np-activity-dialog select{box-sizing:border-box;width:100%;font:inherit;border:1px solid #ccd5dd;border-radius:10px;padding:10px;background:#f8fafb;color:#183b56}.np-activity-dialog textarea{resize:vertical}.np-activity-dialog small,.np-activity-help{font-size:12px;line-height:1.8;color:#66778a}.np-activity-footer{display:flex;gap:10px;justify-content:flex-end}.np-activity-history{margin-top:20px;border-top:1px solid #e2e7ec;padding-top:12px;font-size:13px}.np-activity-history>div{padding:10px 0;border-bottom:1px solid #eee}.np-activity-history p{white-space:pre-wrap;overflow-wrap:anywhere}.np-note-tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.np-note-tools .np-btn{min-height:40px;font-size:12px}.np-activity-dialog .np-note-delete{background:#fff0eb;color:#a53f2a}.np-note-editor{margin-top:10px;padding:12px;border:1px solid #d7e0e5;border-radius:12px;background:#f8fafb}.np-note-editor p{line-height:1.8}
.np-activity-history summary{cursor:pointer}.np-activity-dialog .np-btn{padding:10px 16px;border:0;border-radius:10px;cursor:pointer;font:inherit}.np-activity-dialog .secondary{background:#edf1f4;color:#304c61}.np-activity-dialog .complete{background:#287b65;color:white}.np-activity-dialog button:disabled{opacity:.55;cursor:wait}
@media(max-width:600px){.np-activity-item{flex-wrap:wrap}.np-activity-item .np-item-main{flex:1;min-width:110px}.np-activity-dialog{padding:18px}}

/* NOOR_ACTIVITY_BUTTONS_R67B */
.np-activity-actions .np-btn::before,.np-activity-actions .np-btn::after,
.np-activity-dialog .np-btn::before,.np-activity-dialog .np-btn::after{content:none;display:none}
.np-activity-actions .np-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;height:40px;min-height:40px;border:1px solid #d5dfe3;border-radius:12px;padding:0 14px;font-size:13px;font-weight:600;line-height:1.4;transform:none;box-shadow:0 1px 2px #163d4c08}
.np-activity-actions .np-btn.np-pencil{width:40px;min-width:40px;padding:0;background:#f3f6f7;border-color:#dce4e7;color:#526b7b;border-radius:12px}
.np-activity-actions .np-pencil svg{display:block;width:18px;height:18px;flex:none}
.np-activity-actions .np-btn.complete{min-width:64px;background:#edf6f2;border-color:#cce2d8;color:#24674f}
.np-activity-actions .np-btn:hover:not(:disabled){background:#e8f1ed;border-color:#b6cfc4;transform:none}
.np-activity-dialog .np-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;height:42px;min-height:42px;min-width:82px;padding:0 18px;border:1px solid transparent;border-radius:12px;font-size:14px;font-weight:600;line-height:1.4;transform:none;box-shadow:none}
.np-activity-dialog .np-btn.secondary{background:#f1f4f6;border-color:#dce3e8;color:#486071}
.np-activity-dialog .np-btn.complete{background:#287b65;border-color:#287b65;color:#fff}
.np-activity-dialog .np-btn.complete:hover:not(:disabled){background:#216652}
.np-activity-dialog .np-btn.secondary:hover:not(:disabled){background:#e7edf0}
.np-activity-actions .np-btn:focus-visible,.np-activity-dialog .np-btn:focus-visible{outline:3px solid #83b8d1;outline-offset:3px}
@media(max-width:600px){.np-activity-actions .np-btn{height:44px;min-height:44px}.np-activity-actions .np-btn.np-pencil{width:44px;min-width:44px}.np-activity-dialog .np-btn{height:44px;min-height:44px}}

/* NOOR_MATCHED_ACTIVITY_CONTROLS_R67C */
.np-activity-actions{display:flex;align-items:center;justify-content:center;gap:10px;min-height:44px}
.np-activity-actions .np-btn.np-pencil{box-sizing:border-box;position:relative;isolation:isolate;display:inline-grid;place-items:center;width:24px;min-width:24px;height:24px;min-height:24px;padding:0;margin:0;border:1px solid #b9c8ce;border-radius:6px;background:#f7faf9;color:#376557;box-shadow:none;overflow:visible;vertical-align:middle}
.np-activity-actions .np-btn.np-pencil svg{width:15px;height:15px;display:block;pointer-events:none}
.np-activity-actions .np-habit-check{box-sizing:border-box;appearance:none;-webkit-appearance:none;position:relative;display:inline-block;flex:0 0 24px;width:24px;min-width:24px;height:24px;margin:0;border:1px solid #b9c8ce;border-radius:6px;background:#f7faf9;box-shadow:none;cursor:pointer;vertical-align:middle;accent-color:#287b65}
.np-activity-actions .np-habit-check:checked{border-color:#287b65;background-color:#287b65;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='m6 12 4 4 8-9' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-position:center;background-repeat:no-repeat;background-size:22px}
.np-activity-actions .np-btn.np-pencil:hover:not(:disabled),.np-activity-actions .np-habit-check:hover:not(:disabled):not(:checked){border-color:#83ac9c;background-color:#edf6f2}
.np-activity-actions .np-habit-check:focus-visible{outline:3px solid #83b8d1;outline-offset:3px}
.np-activity-actions .np-habit-check:disabled{opacity:.45;cursor:not-allowed}
/* Expanded transparent hit regions preserve the 24px visual controls. */
.np-activity-actions .np-btn.np-pencil::before{content:"";display:block;position:absolute;inset:-10px;z-index:-1;border-radius:10px}
.np-habit-check-target{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:-10px;cursor:pointer}
.np-activity-actions:has(.np-habit-check-target){gap:20px}
@media(forced-colors:active){.np-activity-actions .np-habit-check{appearance:auto;-webkit-appearance:auto}}

/* NOOR_FINANCE_R68 */
.nf{direction:rtl;min-width:0;color:#233f50}.nf *{box-sizing:border-box}.nf h2{margin:0;font-size:26px;letter-spacing:-.4px}.nf h3{margin:0;font-size:17px}.nf p{line-height:1.8;overflow-wrap:anywhere}.nf-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:22px}.nf-heading p{margin:4px 0;color:#758591;font-size:13px}.nf-heading .nf-eyebrow{font-size:11px;font-weight:650;color:#938060}.nf-button{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:9px 15px;border:1px solid #dce4e7;border-radius:11px;background:#f6f8f8;color:#365562;font:inherit;font-size:13px;font-weight:600;cursor:pointer;line-height:1.4;white-space:normal;transition:background .15s}.nf-button.primary{background:#287b65;border-color:#287b65;color:white}.nf-button:hover:not(:disabled){filter:brightness(.96)}.nf-button:disabled{opacity:.45;cursor:not-allowed}.nf-tabs{display:flex;gap:5px;padding:5px;background:#eef2f3;border-radius:12px;margin-bottom:20px;flex-wrap:wrap}.nf-tabs button{flex:1;border:0;border-radius:9px;background:transparent;min-height:36px;padding:8px;color:#6b7c86;font:inherit;font-size:12px;cursor:pointer}.nf-tabs .is-active{background:white;color:#234b50;box-shadow:0 1px 4px #183b5614;font-weight:650}.nf-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:22px}.nf-actions{display:flex;gap:7px;flex-wrap:wrap}.nf-period{font-size:12px;color:#6c8089;display:flex;align-items:center;gap:8px}.nf input,.nf select,.nf textarea{font:inherit;font-size:13px;min-width:0;max-width:100%;padding:9px 10px;border:1px solid #dce4e7;border-radius:9px;background:#fff;color:#2d4b5c}.nf-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.nf-metric{padding:16px;border:1px solid #e3e8e9;border-radius:16px;background:#f9fbfa;display:grid;gap:12px}.nf-metric span{font-size:12px;color:#768790}.nf-metric strong{font-size:19px;font-weight:650;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.nf-metric.featured{background:#edf6f0;border-color:#d5e9dc}.nf-help{font-size:12px;color:#768792;line-height:1.8;margin:14px 0}.nf-transactions{margin-top:24px}.nf-list-heading{display:flex;gap:12px;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap}.nf-list-heading>div{display:flex;gap:7px;max-width:100%;flex-wrap:wrap}.nf-entry,.nf-debt{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid #e9edef;min-width:0}.nf-entry>div:first-child,.nf-debt>div{min-width:0;flex:1}.nf-entry p,.nf-debt p{font-size:12px;color:#778793;margin:5px 0;white-space:pre-wrap}.nf-entry strong{font-size:14px}.nf-badge{display:inline-block;background:#edf3f4;color:#55737b;border-radius:6px;padding:3px 6px;font-size:10px;margin-inline-end:7px}.nf-entry-amount{display:grid;gap:8px;text-align:left;flex-shrink:0;font-variant-numeric:tabular-nums}.nf-entry.is-void{opacity:.6}.nf-entry.is-void .nf-entry-amount>strong{text-decoration:line-through}.nf-link{border:0;background:none;padding:3px;color:#8c7770;font:inherit;font-size:11px;cursor:pointer}.nf-entry-amount>span{font-size:11px;color:#8a7a71}.nf-empty{padding:24px;border:1px dashed #d7e0e4;border-radius:15px;margin:16px 0;text-align:center;color:#7a8c94;font-size:14px;line-height:1.9}.nf-empty p{font-size:13px}.nf-account-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.nf-account{padding:20px;border:1px solid #e0e7e7;border-radius:18px;background:#fafcfb;display:grid;gap:13px}.nf-account>strong{font-size:23px}.nf-account p{font-size:12px;color:#7a8b92;margin:0}.nf-account .nf-button{justify-self:start}.nf-debt h3{display:inline-block;font-size:15px}.nf-debt strong{display:block;margin-top:9px;font-size:20px}.nf-backdrop{position:fixed;inset:0;z-index:10010;background:#142c3e66;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}.nf-dialog{width:min(100%,470px);max-height:calc(100dvh - 32px);overflow:auto;background:white;color:#294655;border:1px solid #e2e8ea;border-radius:22px;padding:24px;box-shadow:0 24px 80px #143b4c35;box-sizing:border-box}.nf-dialog h2{font-size:21px;margin:0 0 22px}.nf-dialog fieldset{border:0;margin:0;padding:0;min-width:0;display:grid;gap:13px}.nf-dialog label{display:grid;gap:6px;font-size:13px;line-height:1.8}.nf-dialog input,.nf-dialog select,.nf-dialog textarea{box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid #d7e0e5;border-radius:10px;background:#f9fbfc;color:#284652;font:inherit;font-size:14px}.nf-dialog textarea{resize:vertical}.nf-dialog small{color:#7a8c95;font-size:11px;line-height:1.8}.nf-dialog .nf-help{margin:0}.nf-modal-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:10px}.nf-error{color:#ad4444;background:#fff1f0;border-radius:9px;padding:10px;font-size:13px;line-height:1.8}.nf-button:focus-visible,.nf input:focus-visible,.nf-dialog :is(input,select,textarea):focus-visible,.nf-tabs button:focus-visible{outline:3px solid #83b8d1;outline-offset:2px}
.np-page[data-appearance=dark] .nf{color:#dbe5eb}.np-page[data-appearance=dark] :is(.nf-account,.nf-metric,.nf-empty){background:#26333c;border-color:#40505a}.np-page[data-appearance=dark] .nf-tabs{background:#17252d}.np-page[data-appearance=dark] .nf-tabs .is-active{background:#34454e;color:#eff6f5}.np-page[data-appearance=dark] .nf :is(input,select){background:#24363e;color:#dbe5eb;border-color:#465963}
@media(max-width:1100px){.nf-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.nf-heading{align-items:flex-start;flex-wrap:wrap}.nf-heading h2{font-size:23px}.nf-metric{padding:13px}.nf-metric strong{font-size:17px}.nf-account-grid{grid-template-columns:1fr}.nf-tabs button{flex:1 1 40%;font-size:12px}.nf-entry,.nf-debt{align-items:flex-start;gap:10px}.nf-entry-amount>strong{font-size:12px}.nf-debt{flex-wrap:wrap}.nf-dialog{padding:18px}.nf-button{min-height:44px}.np-cc-nav{flex-wrap:wrap}}

/* NOOR_SPEED_R69 */
.np-sync-status{margin:0 0 10px;font-size:12px;line-height:1.7;color:#637e85;text-align:center}
/* NOOR_MOBILE_LAYOUT_R75: mobile presentation; all eight prayer events remain visible. */
@media(max-width:600px){
 .np-page .np-wrap{width:calc(100% - 20px);padding-top:12px;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}
 .np-page .np-topbar[data-testid="platform-topbar"]{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:8px;min-height:0;padding:65px 10px 16px;margin-bottom:12px;border-radius:22px;box-shadow:0 8px 24px rgba(81,61,31,.07)}
 .np-page .np-topbar .np-brand{top:12px;right:14px}
 .np-page .np-topbar .np-logo-frame{width:44px;height:44px;box-shadow:0 3px 10px rgba(106,78,25,.10),0 0 0 3px rgba(255,255,255,.7)}
 .np-page .np-topbar .np-top-actions{top:12px;left:14px}
 .np-page .np-topbar .np-icon-btn{width:44px;height:44px;border-radius:14px}
 .np-page .np-topbar .np-icon-btn svg{width:22px;height:22px}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-calendar{padding:0;min-width:0}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-day{font-size:27px;line-height:1.25;margin:0 0 8px}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-day::after{margin-top:5px;width:90px}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-date-pair{gap:5px;grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr)}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-date-pair>.np-header-date-block{width:100%;justify-self:stretch}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-date-main{font-size:12px;line-height:1.6;text-wrap:initial}
 .np-page .np-date-month{display:block;white-space:normal;text-wrap:balance}
 .np-page .np-date-year{display:block;white-space:nowrap;color:#6b7f92;font-size:11px}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-date-divider{height:38px;align-self:center}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-status{padding:0;gap:0;align-self:center}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-clock{font-size:clamp(22px,6vw,28px);letter-spacing:-.5px;line-height:1.2}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-location{gap:3px;margin-top:5px;flex-wrap:nowrap}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-location>span{font-size:11px;line-height:1.5}
 .np-page .np-topbar .np-header-location svg{width:14px;height:14px}
 .np-page .np-topbar[data-testid="platform-topbar"] .np-header-weather{margin-top:3px;gap:2px}
 .np-page .np-topbar .np-header-temperature{font-size:23px;line-height:1.3}
 .np-page .np-topbar .np-weather-icon{transform:scale(.72);width:34px;height:28px;transform-origin:center}
 .np-page .np-topbar::after{height:22px;opacity:.07}
 .np-page .np-prayer-card{width:100%;margin-inline:0;margin-bottom:16px;padding:12px 4px 8px;border-radius:22px;box-shadow:0 6px 20px rgba(81,61,31,.06)}
 .np-page .np-prayer-card-head{gap:5px;padding-inline:8px;margin-bottom:10px}
 .np-page .np-prayer-card-title{font-size:19px;line-height:1.3}
 .np-page .np-prayer-card-icon{width:23px;height:23px}
 .np-page .np-prayer-card-icon svg{width:23px;height:23px}
 .np-page .np-prayer-times{grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;padding:0 0 4px;overflow:visible;align-items:stretch}
 .np-page .np-prayer-times .np-prayer{display:grid;grid-template-rows:22px 34px 31px 24px;align-items:center;justify-items:center;align-content:center;gap:3px;min-height:128px;padding:6px 0;border-radius:11px;box-shadow:none}
 .np-page .np-prayer-symbol{margin:0;width:22px;height:22px}
 .np-page .np-prayer-label{width:100%;margin:0;font-size:11px;line-height:1.4;overflow-wrap:normal;text-wrap:balance}
 .np-page .np-prayer-time{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums}
 .np-page .np-prayer-period{font-size:10px;line-height:1.2;color:#6b7f92}
 .np-page .np-prayer .np-countdown{grid-row:4;width:100%;min-width:0;min-height:24px;margin:0;padding:3px 0;box-shadow:none;border-radius:999px}
 .np-page .np-prayer .np-countdown-digits{font-family:Arial,sans-serif;font-size:11px;line-height:1.4;letter-spacing:-.65px;font-weight:700}
 .np-page .np-main-grid{gap:16px}
 .np-page .np-execution-stack,.np-page .np-habits-section{gap:10px}
 .np-page .np-section-heading{padding:0 4px;gap:6px}
 .np-page .np-section-heading h2,.np-page .np-summary-heading{font-size:21px;line-height:1.5}
 .np-page .np-section-heading>span{font-size:11px}
 .np-page .np-category-grid{gap:12px}
 .np-page .np-category{padding:14px;border-radius:20px}
 .np-page .np-habits-empty{padding:12px}
 .np-page .np-habits-empty .np-empty{padding:16px 12px;border-radius:14px;line-height:1.7}
 .np-page .np-habits-empty .np-empty strong{font-size:14px;margin-bottom:5px}
 .np-page .np-habits-empty .np-empty span{font-size:12px}
 .np-page .np-side-stack{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .np-page .np-summary-heading{grid-column:1/-1;margin:0;padding-inline:4px}
 .np-page .np-metric-card{padding:13px;min-height:102px;border-radius:18px;gap:5px;box-shadow:0 4px 14px rgba(81,61,31,.04)}
 .np-page .np-metric-label{font-size:12px;line-height:1.5}
 .np-page .np-metric-value{font-size:25px;line-height:1.2}
 .np-page .np-metric-copy{font-size:11px;line-height:1.5}
 .np-page .np-insights{margin-top:16px;padding:14px;border-radius:20px}
 .np-page .np-insights-head{gap:8px;align-items:center;flex-wrap:wrap}
 .np-page .np-insights-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .np-page .np-insight{padding:12px;min-height:100px;border-radius:15px}
 .np-page .np-insight-rate{font-size:25px}
}

.np-order-saving{font-size:12px;color:var(--muted);margin:8px 0}
.np-order-group{border:1px solid var(--border);border-radius:14px;padding:10px 12px;margin-top:12px;background:var(--panel)}.np-order-group h3{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px;font-size:15px}.np-order-group h3 small{font-size:12px;font-weight:400;color:var(--muted)}.np-order-group li:last-child{border-bottom:0}
.np-stat-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:18px}.np-stat-filters label{display:grid;gap:7px;font-size:13px}.np-stat-overview{display:flex;flex-wrap:wrap;gap:14px;margin:18px 0}.np-stat-overview>div{flex:1;min-width:170px;display:grid;gap:6px;padding:18px;border:1px solid var(--border);background:var(--panel-soft);border-radius:16px}.np-stat-overview strong,.np-stat-rate{font-size:32px;font-weight:750;font-variant-numeric:tabular-nums;color:var(--text)}.np-stat-overview small,.np-stat-help,.np-stat-panel>p{color:var(--muted);font-size:12px;line-height:1.9}.np-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:16px 0}.np-stat-panel{padding:18px;border:1px solid var(--border);border-radius:18px;background:var(--panel);min-width:0}.np-stat-panel h3{margin:0;font-size:17px}.np-stat-panel progress{display:block;width:100%;height:9px;accent-color:#287b65;margin:12px 0}.np-stat-days{display:grid;grid-template-columns:repeat(auto-fit,minmax(48px,1fr));gap:8px}.np-stat-day{display:flex;flex-direction:column;align-items:center;gap:7px;padding:10px 3px;border-radius:10px;background:var(--panel-soft);font-size:11px;font-variant-numeric:tabular-nums}.np-stat-day meter{width:100%;max-width:45px;height:12px;accent-color:#287b65}.np-stat-day small{font-size:10px;color:var(--muted)}.np-stat-week{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.np-stat-week span{display:grid;font-size:10px;gap:4px;padding:7px;background:var(--panel-soft);border-radius:8px}.np-page .np-weighted-today{position:relative;overflow:hidden;border-color:#c7d9cf;background:linear-gradient(145deg,var(--panel),var(--panel-soft))}.np-weighted-today:after{content:"";position:absolute;inset-inline-end:18px;top:22px;width:44px;height:44px;border-radius:50%;background:conic-gradient(#287b65 var(--today-progress),#dbe5df 0);mask:radial-gradient(circle,transparent 52%,#000 55%)}.np-weighted-today .np-metric-value{color:#287b65}@media(max-width:500px){.np-stat-grid{grid-template-columns:1fr}.np-stat-filters{grid-template-columns:1fr}.np-stat-panel{padding:14px}.np-stat-week{grid-template-columns:repeat(4,minmax(0,1fr))}}

/* NOOR statistics r92: overview, scheduled-day trend, interactive calendar and drilldown. */
.ns-center{--ns-accent:#287b65;--ns-soft:#e6f1eb;min-width:0;color:var(--text)}.ns-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin:2px 0 22px}.ns-header h2{font-size:28px;line-height:1.4;margin:5px 0;font-weight:750;letter-spacing:-.5px}.ns-header p{margin:0;font-size:13px;color:var(--muted);line-height:1.8}.ns-eyebrow{font-size:11px;font-weight:650;color:var(--muted)}.ns-date{font-size:12px;white-space:nowrap;color:var(--muted);padding:8px 10px;background:var(--panel-soft);border-radius:9px}.ns-toolbar{display:grid;grid-template-columns:minmax(130px,1fr) minmax(180px,1.5fr);gap:12px;padding:14px;background:var(--panel-soft);border:1px solid var(--border);border-radius:16px;margin-bottom:18px}.ns-toolbar label{display:grid;gap:6px;color:var(--muted);font-size:11px}.ns-toolbar .np-select{min-height:42px;background:var(--panel);font-size:13px}.ns-periods{display:flex;gap:6px;overflow-x:auto;padding:4px;border-radius:14px;background:var(--panel-soft);margin-bottom:18px}.ns-periods button{flex:1;min-width:86px;display:grid;gap:4px;text-align:center;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--muted);padding:10px 12px;font:inherit;font-size:13px;cursor:pointer}.ns-periods button small{font-size:10px;white-space:nowrap}.ns-periods button.is-active{background:var(--panel);border-color:var(--border);color:var(--text);box-shadow:0 2px 6px #10203309;font-weight:700}.ns-hero{display:grid;grid-template-columns:168px minmax(0,1fr);align-items:center;gap:24px;padding:24px;border:1px solid var(--border);border-radius:22px;background:linear-gradient(130deg,var(--panel),var(--panel-soft));margin-bottom:14px}.ns-score{position:relative;width:160px;height:160px;display:grid;place-items:center}.ns-ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}.ns-ring circle{fill:none;stroke-width:8}.ns-ring-track{stroke:var(--border)}.ns-ring-value{stroke:var(--ns-accent);stroke-linecap:round}.ns-score>div{display:grid;text-align:center;gap:5px}.ns-score strong{font-size:36px;line-height:1.1;letter-spacing:-1px;font-variant-numeric:tabular-nums}.ns-score span{font-size:11px;color:var(--muted)}.ns-hero-copy{display:grid;gap:9px;min-width:0}.ns-hero-copy h3{font-size:22px;margin:0;line-height:1.55}.ns-hero-copy p{font-size:12px;margin:0;color:var(--muted)}.ns-points{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}.ns-points small{font-size:12px;font-weight:400;color:var(--muted)}.ns-change{font-size:11px;color:var(--ns-accent);font-weight:650}.ns-change.down{color:#ac7047}.ns-quiet{font-size:11px;color:var(--muted);line-height:1.7}.ns-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:22px}.ns-metrics>div{padding:15px;border:1px solid var(--border);border-radius:15px;display:grid;gap:9px;background:var(--panel);min-width:0}.ns-metrics>div>span{font-size:12px;color:var(--muted)}.ns-metrics strong{font-size:26px;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums}.ns-metrics strong small{font-size:10px;font-weight:400;color:var(--muted);display:inline-block}.ns-metrics p{margin:0;font-size:10px;color:var(--muted);line-height:1.6}.ns-panel{border:1px solid var(--border);border-radius:18px;background:var(--panel);padding:18px;min-width:0}.ns-panel-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px}.ns-panel-head h3{font-size:15px;margin:0;line-height:1.7}.ns-panel-head p{font-size:11px;color:var(--muted);margin:3px 0 0;line-height:1.7}.ns-unit{font-size:10px;color:var(--muted);white-space:nowrap}.ns-chart{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(28px,1fr);gap:7px;overflow-x:auto;overscroll-behavior-x:contain;padding:8px 0 10px;min-width:0}.ns-chart-day{display:grid;grid-template-rows:18px 124px 18px;align-items:end;justify-items:center;gap:8px;border:0;background:transparent;color:var(--muted);font:inherit;padding:0;cursor:pointer;min-width:28px;border-radius:6px}.ns-chart-value{font-size:9px;font-variant-numeric:tabular-nums}.ns-chart-label{font-size:10px}.ns-chart-track{height:124px;display:flex;align-items:flex-end;width:26px;max-width:90%;border-radius:6px;background:var(--panel-soft);overflow:hidden}.ns-chart-track i{display:block;width:100%;border-radius:6px;background:var(--ns-accent)}.ns-chart-day.is-selected .ns-chart-label{font-weight:750;color:var(--text);text-decoration:underline;text-underline-offset:5px}.ns-center [data-level=empty]{background:var(--panel-soft);color:var(--muted)}.ns-center [data-level=missed]{background:#f1e2d6;color:#895d40}.ns-center [data-level=partial]{background:#d1e7dc;color:#285e4e}.ns-center [data-level=strong]{background:#78b29b;color:#143f30}.ns-center [data-level=complete]{background:#287b65;color:#fff}.ns-detail-grid{display:grid;grid-template-columns:minmax(240px,1fr) minmax(0,1.05fr);gap:14px;margin-top:14px}.ns-calendar-nav{gap:8px}.ns-calendar-nav button{width:36px;height:36px;border:1px solid var(--border);border-radius:10px;background:var(--panel-soft);color:var(--text);font:inherit;font-size:23px;cursor:pointer}.ns-calendar-nav button:disabled{opacity:.35;cursor:default}.ns-calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.ns-weekday{font-size:10px;color:var(--muted);text-align:center;padding:4px 0 9px}.ns-calendar-day{aspect-ratio:1;min-width:0;min-height:30px;padding:0;border:2px solid transparent;border-radius:9px;font:inherit;font-size:12px;font-variant-numeric:tabular-nums;cursor:pointer}.ns-calendar-day:disabled{opacity:.32;cursor:default}.ns-calendar-day.is-selected{border-color:var(--text);box-shadow:0 0 0 2px var(--panel)}.ns-calendar-day.is-today{font-weight:800}.ns-legend{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;font-size:9px;color:var(--muted)}.ns-legend span{display:inline-flex;gap:4px;align-items:center}.ns-legend i{width:9px;height:9px;border-radius:3px;display:inline-block}.ns-day-details .ns-panel-head>strong{font-size:23px;font-variant-numeric:tabular-nums}.ns-day-details ul{list-style:none;padding:0;margin:0;max-height:320px;overflow:auto;overscroll-behavior:contain}.ns-day-details li{display:flex;align-items:center;gap:9px;padding:12px 0;border-top:1px solid var(--border)}.ns-status-dot{width:25px;height:25px;flex:0 0 25px;border-radius:50%;background:var(--panel-soft);color:var(--muted);display:grid;place-items:center}.ns-status-dot.done{background:var(--ns-soft);color:var(--ns-accent)}.ns-day-details li>div{min-width:0;display:grid;gap:5px}.ns-day-details li>div strong{font-size:12px;overflow-wrap:anywhere}.ns-day-details li>div small{font-size:10px;color:var(--muted)}.ns-row-points{font-size:13px;font-weight:700;margin-inline-start:auto;flex-shrink:0;font-variant-numeric:tabular-nums}.ns-row-points small{font-size:10px;font-weight:400;color:var(--muted)}.ns-day-empty{font-size:12px;line-height:1.9;color:var(--muted);padding:26px 8px;text-align:center}.ns-next-period{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 3px;color:var(--muted);font-size:11px}.ns-next-period strong{font-weight:500}.ns-method{margin-top:8px;padding-top:14px;border-top:1px solid var(--border);color:var(--muted);font-size:11px;line-height:1.9}.ns-method summary{cursor:pointer}.ns-empty{display:grid;justify-items:center;text-align:center;gap:12px;padding:50px 20px;border:1px dashed var(--border);border-radius:20px;color:var(--muted)}.ns-empty h3{margin:0;font-size:18px;color:var(--text)}.ns-empty p{font-size:13px;line-height:1.9;max-width:360px;margin:0}.ns-center button:focus-visible{outline:3px solid #78a9bd;outline-offset:3px}.np-page[data-appearance=dark] .ns-center{--ns-accent:#8bc7ae;--ns-soft:#294a3c}.np-page[data-appearance=dark] .ns-center [data-level=complete]{background:#427f66;color:#fff}.np-page[data-appearance=dark] .ns-center [data-level=missed]{background:#4a3b32;color:#e4b594}.np-page[data-appearance=dark] .ns-center [data-level=partial]{background:#324e42;color:#c1dfd1}.np-page[data-appearance=dark] .ns-center [data-level=strong]{background:#47765e;color:#e9fff3}@media(max-width:1000px){.ns-detail-grid{grid-template-columns:1fr}}@media(max-width:500px){.ns-header{gap:8px;flex-wrap:wrap;margin-bottom:16px}.ns-header h2{font-size:25px}.ns-toolbar{grid-template-columns:1fr;padding:12px}.ns-hero{grid-template-columns:118px minmax(0,1fr);padding:16px 12px;gap:12px;border-radius:18px}.ns-score{width:116px;height:116px}.ns-score strong{font-size:28px}.ns-score span{font-size:9px}.ns-hero-copy h3{font-size:17px}.ns-hero-copy p,.ns-points small{font-size:10px}.ns-points{font-size:17px}.ns-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ns-metrics>div{padding:12px 8px;gap:7px}.ns-metrics>div>span{font-size:10px}.ns-metrics strong{font-size:22px}.ns-metrics strong small{display:block;margin-top:5px}.ns-metrics p{display:none}.ns-panel{padding:14px}.ns-panel-head{gap:6px}.ns-unit{display:none}.ns-chart-track{height:110px;width:22px}.ns-chart-day{grid-template-rows:18px 110px 18px}.ns-calendar-day{min-height:32px}.ns-calendar{gap:6px}.ns-metrics>div:nth-child(4){grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}.ns-metrics>div:nth-child(4) strong small{display:inline-block}}

.np-page .np-main-grid.np-daily-only{grid-template-columns:minmax(0,1fr)}
.np-page .np-day-achievement{display:grid;grid-template-columns:62px minmax(0,1fr) auto;align-items:center;gap:12px 18px;margin:0 0 16px;padding:16px 20px;border:1px solid var(--border);border-radius:14px;background:var(--panel);box-shadow:none;direction:rtl}
.np-day-ring{width:62px;height:62px;position:relative;display:grid;place-items:center;color:var(--text)}.np-day-ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}.np-day-ring circle{fill:none;stroke-width:5;stroke-linecap:round}.np-day-ring-track{stroke:var(--border)}.np-day-ring-fill{stroke:var(--text);opacity:.8}.np-day-ring strong{font-size:17px;font-weight:650;font-variant-numeric:tabular-nums}
.np-day-achievement-copy{min-width:0}.np-day-achievement-copy h2{font-size:18px;margin:0 0 5px;line-height:1.5;font-weight:650}.np-day-achievement-copy h2 small{font-size:10px;font-weight:400;color:var(--muted);margin-inline-start:6px}.np-day-achievement-copy p{font-size:12px;color:var(--muted);margin:0;line-height:1.75}.np-day-remaining{display:grid;justify-items:center;gap:3px;padding-inline-start:18px;border-inline-start:1px solid var(--border)}.np-day-remaining strong{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}.np-day-remaining span{font-size:10px;color:var(--muted)}
.np-day-context{grid-column:1/-1;display:grid;grid-template-columns:minmax(160px,.6fr) minmax(0,2fr);gap:18px;padding-top:13px;border-top:1px solid var(--border);min-width:0}
.np-yesterday{display:grid;grid-template-columns:minmax(0,1fr) auto;align-content:start;gap:7px;padding:4px 0 4px 16px;border:0;border-inline-end:1px solid var(--border);border-radius:0;background:none;min-width:0;align-self:start}.np-yesterday-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;font-weight:600}.np-yesterday-heading time{font-size:10px;color:var(--muted);font-weight:400}.np-yesterday-score{grid-column:2;grid-row:1/3;align-self:center;margin:0}.np-yesterday-score>strong{font-size:23px;line-height:1.3;font-weight:600;font-variant-numeric:tabular-nums}.np-yesterday-score>span{display:none}.np-yesterday>p{grid-column:1;font-size:10px;line-height:1.7;color:var(--muted);margin:0}.np-yesterday-details{grid-column:1/-1;font-size:10px;margin:0}.np-yesterday-details summary{cursor:pointer;color:var(--muted);width:fit-content}.np-yesterday-details summary:hover{color:var(--text)}.np-yesterday-details ul{list-style:none;padding:0;margin:8px 0 0;max-height:170px;overflow:auto;overscroll-behavior:contain}.np-yesterday-details li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--border)}.np-yesterday-details li>span{min-width:0;overflow-wrap:anywhere;font-size:11px}.np-yesterday-details li small{display:block;font-size:9px;color:var(--muted);margin-top:3px;font-weight:400}.np-yesterday-details li>strong{flex-shrink:0;font-size:12px;font-variant-numeric:tabular-nums}
.np-week-achievement{min-width:0}.np-week-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}.np-week-heading h3{margin:0;font-size:12px;font-weight:600}.np-week-heading>span{font-size:10px;color:var(--muted);font-variant-numeric:tabular-nums}.np-week-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px}.np-week-day{display:grid;justify-items:center;align-content:start;gap:5px;padding:6px 2px;min-width:0;border:0;border-radius:0;font-variant-numeric:tabular-nums}.np-week-day+.np-week-day{border-inline-start:1px solid var(--border)}.np-week-day.is-today{background:var(--panel-soft);border-radius:6px}.np-week-name{font-size:10px;font-weight:400;white-space:nowrap;color:var(--muted)}.np-week-value{height:23px;display:grid;place-items:center;width:100%}.np-week-value strong{font-size:14px;font-weight:600;color:var(--text)}.np-week-day time{font-size:9px;color:var(--muted);white-space:nowrap}.np-week-day>small{font-size:9px;color:var(--muted);min-height:11px;white-space:nowrap}.np-week-day.is-today>small{color:var(--text);font-weight:600}.np-week-day.is-future .np-week-name,.np-week-day.is-future time{opacity:.7}
@media(max-width:700px){.np-page .np-day-achievement{grid-template-columns:54px minmax(0,1fr) auto;padding:14px;gap:12px;border-radius:12px}.np-day-ring{width:54px;height:54px}.np-day-ring strong{font-size:15px}.np-day-achievement-copy h2{font-size:16px;margin-bottom:3px}.np-day-achievement-copy p{font-size:11px}.np-day-achievement-copy h2 small{font-size:9px}.np-day-remaining{padding-inline-start:10px}.np-day-remaining strong{font-size:19px}.np-day-remaining span{font-size:9px}.np-day-context{grid-template-columns:minmax(0,1fr);gap:12px;padding-top:12px}.np-yesterday{grid-template-columns:auto auto minmax(0,1fr);gap:6px 12px;align-items:center;padding:0 0 10px;border-inline-end:0;border-bottom:1px solid var(--border)}.np-yesterday-heading{justify-content:start;font-size:11px}.np-yesterday-heading time{display:none}.np-yesterday-score{grid-column:2;grid-row:1;align-self:center}.np-yesterday-score>strong{font-size:18px}.np-yesterday>p{grid-column:3;font-size:10px;text-align:end}.np-yesterday-details{grid-column:1/-1}.np-week-day{padding:5px 1px;gap:4px}.np-week-name{font-size:9px}.np-week-value strong{font-size:12px}.np-week-day time,.np-week-day>small{font-size:9px}.np-week-heading h3{font-size:11px}}

.np-order-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.np-order-tabs [aria-pressed=true]{background:#e7ecee;color:#183b56;font-weight:700}.np-order-list{list-style:none;padding:0;margin:0;display:grid;gap:8px}.np-order-list li{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #dce3e8;padding:10px 0}.np-order-list li>span{min-width:0;overflow-wrap:anywhere}.np-order-list li>div{display:flex;gap:6px;flex-shrink:0}.np-order-list button{min-width:44px;min-height:44px}.np-order-list button:disabled{opacity:.4;cursor:default}
/* NOOR_HABIT_TRACKER_CARDS_R76: category groups with independent completion and note controls. */
.np-page .np-category-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}
.np-page .np-habit-category{padding:0;border-radius:22px;border-color:var(--border);background:var(--panel);box-shadow:0 7px 24px rgba(32,55,67,.055);overflow:hidden}
.np-page .np-habit-category>.np-category-head{padding:14px 16px 12px;margin:0;gap:12px;min-height:76px}
.np-page .np-habit-category .np-category-heading{display:grid;grid-template-columns:36px minmax(0,1fr);column-gap:10px;row-gap:3px;align-items:center;min-width:0}
.np-page .np-category-symbol{grid-column:1;grid-row:1 / 3;display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:var(--panel-soft);border:1px solid var(--border);color:#527485}
.np-page .np-category-symbol svg{width:20px;height:20px}
.np-page .np-habit-category .np-category-title{grid-column:2;margin:0;color:var(--text);font-size:17px;line-height:1.55;font-weight:750;overflow-wrap:anywhere}
.np-page .np-habit-category .np-category-count{grid-column:2;padding:0;background:none;border-radius:0;color:var(--muted);font-size:12px;line-height:1.6}
.np-page .np-habit-category .np-category-progress{width:54px;height:54px;flex:0 0 54px}
.np-page .np-habit-category .np-category-progress>span{color:var(--text);font-size:15px;font-weight:700}
.np-page .np-habit-category .np-category-progress small{font-size:10px}
.np-page .np-habit-category .np-ring-track{stroke:var(--border)}
.np-page .np-habit-category>.np-list{gap:0;padding:0 12px 6px}
.np-page .np-habit-category .np-habit-row{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:6px;min-width:0;min-height:54px;padding:4px 0;margin:0;border:0;border-top:1px solid var(--border);border-radius:0;background:transparent;box-shadow:none;direction:rtl}
.np-page .np-habit-row>.np-item-main{grid-column:2;grid-row:1;min-width:0}
.np-page .np-habit-row .np-item-title{color:var(--text);font-size:14px;font-weight:650;line-height:1.65;overflow-wrap:anywhere}
.np-page .np-habit-row .np-item-meta{gap:0;margin-top:3px;font-size:12px;line-height:1.5;color:var(--muted)}
.np-page .np-habit-row .np-kind-badge{display:none}
.np-page .np-habit-row .np-activity-actions{display:contents}
.np-page .np-habit-row .np-habit-check-target{grid-column:1;grid-row:1;justify-self:center;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:0;padding:0}
.np-page .np-habit-row .np-btn.np-pencil{grid-column:3;grid-row:1;justify-self:center;align-self:center;width:24px;min-width:24px;height:24px;min-height:24px;border-radius:7px;border-color:#b9c8ce;background:#f5f8f8;color:#526f7c;padding:0;margin:0}
.np-page .np-habit-row .np-btn.np-pencil svg{width:15px;height:15px}
.np-page .np-habit-row .np-btn.np-pencil::before{content:"";display:block;position:absolute;inset:-10px;border-radius:12px;z-index:-1}
.np-page .np-habit-row .np-habit-check{width:24px;min-width:24px;height:24px;min-height:24px;flex:0 0 24px;border-radius:7px;border-color:#b9c8ce;background-color:#f5f8f8}
.np-page .np-habit-row .np-habit-check:checked{border-color:#287b65;background-color:#287b65}
.np-page .np-habit-row.is-completed .np-item-title{color:#287b65}
.np-page .np-habit-row.is-completed .np-item-meta{color:#468471}
.np-page .np-habit-row .np-activity-note{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin:3px 0 0;padding:4px 8px;border-inline-start:2px solid #bed3cb;border-radius:0 5px 5px 0;background:var(--panel-soft);color:var(--muted);font-size:12px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
.np-page .np-habit-row .np-progress-copy{font-size:12px;line-height:1.6;margin-top:6px}
.np-page[data-appearance=dark] .np-habit-row .np-btn.np-pencil,.np-page[data-appearance=dark] .np-habit-row .np-habit-check:not(:checked){background-color:#263744;border-color:#64808d;color:#c1d5de}
.np-page[data-appearance=dark] .np-habit-row.is-completed .np-item-title,.np-page[data-appearance=dark] .np-habit-row.is-completed .np-item-meta{color:#8bd0b4}
.np-page[data-appearance=dark] .np-category-symbol{color:#b5ccd6}
@media(max-width:600px){
 .np-page .np-category-grid{grid-template-columns:1fr;gap:12px}
 .np-page .np-habit-category>.np-category-head{padding:12px 14px 10px;min-height:70px}
 .np-page .np-habit-category .np-category-title{font-size:16px}
 .np-page .np-habit-category>.np-list{padding:0 8px 8px}
 .np-page .np-habit-category .np-habit-row{gap:4px;min-height:54px;padding:4px 0}
 .np-page .np-habit-row .np-item-title{font-size:14px}
}

/* NOOR_NATURAL_MASONRY_R105_BEGIN */
/* R105: original R76 card appearance; only responsive, gap-free column packing. */
/* Auto-fit grid made uneven rows and stretched the last card in an incomplete row. */
.np-page .np-habits-section .np-category-grid{
  display:block;
  columns:300px;
  column-gap:14px;
  direction:rtl;
}
.np-page .np-habits-section .np-habit-category{
  display:inline-block;
  width:100%;
  vertical-align:top;
  margin:0 0 14px;
  break-inside:avoid;
  -webkit-column-break-inside:avoid;
}
/* Intrinsic height: no card scrolling, no equal-size boxes, no clipping of habits. */
@media (max-width:600px){
  .np-page .np-habits-section .np-category-grid{
    columns:1;
    column-gap:0;
  }
  .np-page .np-habits-section .np-habit-category{
    margin-bottom:12px;
  }
}
/* NOOR_NATURAL_MASONRY_R105_END */

/* NOOR_COMPACT_ALIGNED_CARDS_R106_BEGIN */
/* Retain R105 natural-height masonry; align each column at the top without inline baselines. */
.np-page .np-habits-section .np-category-grid{
  column-gap:12px;
}
.np-page .np-habits-section .np-habit-category{
  display:block;
  width:100%;
  margin:0 0 12px;
  break-inside:avoid;
  -webkit-column-break-inside:avoid;
}
/* Conservative compression: same appearance, controls and uncut content. */
.np-page .np-habits-section .np-habit-category>.np-category-head{
  min-height:68px;
  padding:11px 13px 9px;
  gap:9px;
  align-items:center;
}
.np-page .np-habits-section .np-habit-category .np-category-heading{
  grid-template-columns:32px minmax(0,1fr);
  column-gap:8px;
  row-gap:1px;
}
.np-page .np-habits-section .np-habit-category .np-category-symbol{
  width:32px;
  height:32px;
  border-radius:11px;
}
.np-page .np-habits-section .np-habit-category .np-category-symbol svg{
  width:18px;
  height:18px;
}
.np-page .np-habits-section .np-habit-category .np-category-title{
  font-size:16px;
  line-height:1.45;
}
.np-page .np-habits-section .np-habit-category .np-category-count{
  font-size:11px;
  line-height:1.45;
}
.np-page .np-habits-section .np-habit-category .np-category-progress{
  width:50px;
  height:50px;
  flex:0 0 50px;
}
.np-page .np-habits-section .np-habit-category>.np-list{
  padding:0 10px 5px;
}
@media(min-width:601px){
  .np-page .np-habits-section .np-habit-category .np-habit-row{
    min-height:50px;
    padding:3px 0;
    gap:5px;
  }
}
/* Keep full-size touch targets and intrinsic card heights on mobile. */
@media(max-width:600px){
  .np-page .np-habits-section .np-habit-category{
    margin-bottom:12px;
  }
  .np-page .np-habits-section .np-habit-category .np-habit-row{
    min-height:54px;
  }
}
/* NOOR_COMPACT_ALIGNED_CARDS_R106_END */

/* NOOR_R290_ARABIC_MULTILINE_INPUTS: preserve the RTL caret on blank newlines,
   including React portals outside .np-page (Control Center, My Space and notes). */
.np-page textarea,.np-cc-modal-backdrop textarea,.np-activity-dialog textarea,
.nw165-dialog textarea,.nr171-modal textarea {
  direction:rtl;
  text-align:start;
  unicode-bidi:normal;
  white-space:pre-wrap;
  overflow-wrap:anywhere;
  line-height:1.8;
}
/* NOOR_R289_QURAN_QUARTER_FORM_AND_PREVIEW */
.np-page .np-quran-plan-r289{grid-column:1/-1;border:1px solid var(--border);padding:12px;border-radius:12px;background:var(--panel-soft);display:grid;gap:10px}
.np-page .np-quran-plan-r289>label{display:flex;align-items:center;gap:8px;cursor:pointer}
.np-page .np-quran-plan-fields-r289{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}
.np-page .np-quran-plan-fields-r289 label{display:grid;gap:5px}
.np-page .np-quran-plan-fields-r289 :is(input,select){min-width:0;width:100%;min-height:42px;border:1px solid var(--border-strong);border-radius:9px;padding:8px;background:var(--panel);color:var(--text);font:inherit}
.np-page .np-quran-plan-fields-r289 p{grid-column:1/-1;margin:0;color:var(--muted);font-size:12px;line-height:1.8}
.np-page .np-quran-habit-detail-r289{padding:5px 0;border-top:1px solid var(--border);margin-top:7px}
.np-page .np-quran-habit-detail-r289 a{color:var(--text);text-decoration:underline}
/* NOOR_CONTEXTUAL_HABIT_DETAILS_R288 */
.np-page .np-habit-title-with-help-r288{display:flex;align-items:flex-start;gap:7px;min-width:0;flex-wrap:wrap}
.np-page .np-habit-title-with-help-r288>.np-item-title{min-width:0;flex:1 1 130px}
.np-page .np-habit-help-r288{min-width:24px;max-width:100%;font-size:11px}
.np-page .np-habit-help-r288>summary{list-style:none;cursor:pointer;display:grid;place-items:center;width:24px;height:24px;border:1px solid var(--border-strong);border-radius:50%;background:var(--panel-soft);color:var(--muted);font-weight:750}
.np-page .np-habit-help-r288>summary::-webkit-details-marker{display:none}
.np-page .np-habit-help-r288>summary:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.np-page .np-habit-help-r288[open]{flex-basis:100%}
.np-page .np-habit-help-r288-content{padding:8px 10px;border:1px solid var(--border);border-radius:9px;background:var(--panel-soft);color:var(--text);line-height:1.7}
.np-page .np-habit-help-r288-content p{margin:3px 0;overflow-wrap:anywhere}
/* NOOR R295 CAFFEINE ADVISORY CARD */
.np-page .np-caffeine-summary-r295{display:grid;gap:10px}
.np-page .np-caffeine-tally-r295{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.np-page .np-caffeine-tally-r295>div{display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;min-width:0;padding:11px 6px;border:1px solid var(--border);background:var(--panel-soft);border-radius:12px}
.np-page .np-caffeine-tally-r295 span{font-size:11px;color:var(--muted);text-align:center}
.np-page .np-caffeine-tally-r295 strong{font-size:23px;font-variant-numeric:tabular-nums}
.np-page .np-caffeine-signal-r295{display:flex;gap:7px 10px;align-items:center;flex-wrap:wrap;border-radius:12px;padding:10px 12px;border:1px solid var(--border)}
.np-page .np-caffeine-signal-r295 strong{font-size:13px}
.np-page .np-caffeine-signal-r295 span:last-child{font-size:12px;line-height:1.6}
.np-page .np-caffeine-led-r295{width:11px;height:11px;border-radius:50%;display:block;flex:0 0 11px}
.np-page .np-caffeine-green{background:#e9f5ee;color:#205b42;border-color:#b9dfc9}
.np-page .np-caffeine-green .np-caffeine-led-r295{background:#21965d}
.np-page .np-caffeine-yellow{background:var(--panel-soft);color:var(--text);border-color:var(--border-strong);border-inline-start:3px solid #bd913a}
.np-page .np-caffeine-yellow .np-caffeine-led-r295{background:#d8a12f}
.np-page .np-caffeine-red{background:#fff0ee;color:#8e3437;border-color:#e5b4b0}
.np-page .np-caffeine-red .np-caffeine-led-r295{background:#db525a}
.np-page .np-caffeine-controls-r295,.np-page .np-caffeine-quick-r295,.np-page .np-caffeine-picker-actions-r295{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.np-page .np-caffeine-controls-r295{padding:8px 0;justify-content:space-between}
.np-page .np-caffeine-quick-r295>button{font-weight:700}
.np-page .np-caffeine-bedtime-r295{display:flex;gap:8px;align-items:center;font-size:12px}
.np-page .np-beverages-r294 .np-caffeine-bedtime-r295 input{width:115px}
.np-page .np-caffeine-time-picker-r295{padding:13px;border:1px solid var(--border-strong);border-radius:13px;background:var(--panel-soft);display:grid;gap:10px}
.np-page .np-caffeine-time-options-r295{display:flex;gap:6px;flex-wrap:wrap}
.np-page .np-caffeine-time-options-r295 button{min-height:38px;font-size:12px}
.np-page .np-caffeine-time-options-r295 button{border-radius:999px;padding:8px 12px;white-space:normal}
.np-page .np-caffeine-time-hint-r297{font-size:11px;line-height:1.7;color:var(--muted)}
.np-page .np-caffeine-pending-r297{font-size:12px;color:var(--muted);margin:6px 0}
.np-page .np-caffeine-yellow .np-caffeine-reason-r296{color:var(--muted)}
.np-page .np-caffeine-signal-r295{padding:8px 11px;border-radius:10px}

.np-page .np-caffeine-time-options-r295 button[aria-pressed=true]{background:var(--text);border-color:var(--text);color:var(--panel)}
.np-page .np-caffeine-time-picker-r295 label{display:flex;gap:7px;align-items:center}
.np-page .np-beverages-r294 .np-caffeine-time-picker-r295 label input{width:130px}
.np-page .np-caffeine-picker-actions-r295>button:first-child{background:var(--text);color:var(--panel);font-weight:700}
.np-page .np-caffeine-history-r295{display:grid;gap:7px}
.np-page .np-caffeine-history-r295>strong{font-size:12px}
.np-page .np-caffeine-history-r295 ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:7px}
.np-page .np-caffeine-history-r295 li{padding:5px 9px;border:1px solid var(--border);border-radius:9px;background:var(--panel-soft);font-size:11px;display:flex;align-items:center;gap:8px}
.np-page .np-caffeine-history-r295 time{font-variant-numeric:tabular-nums;font-weight:700}
@media(max-width:600px){.np-page .np-caffeine-controls-r295{align-items:stretch}.np-page .np-caffeine-tally-r295 strong{font-size:19px}.np-page .np-caffeine-bedtime-r295{justify-content:space-between}.np-page .np-beverages-r294 .np-caffeine-bedtime-r295 input{width:125px}}
/* NOOR R294 BEVERAGE TRACKER */
.np-page .np-beverages-r294{display:grid;gap:12px;padding:16px;border:1px solid var(--border);border-radius:16px;margin-top:10px}
.np-page .np-beverages-head-r294{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.np-page .np-beverages-head-r294 h2{margin:0;font-size:18px}
.np-page .np-beverages-head-r294 p,.np-page .np-beverages-empty-r294,.np-page .np-beverage-foot-r294{font-size:12px;line-height:1.8;color:var(--muted);margin:2px 0}
.np-page .np-beverages-r294 button{cursor:pointer;min-height:38px;padding:7px 10px;border-radius:9px;border:1px solid var(--border-strong);background:var(--panel);color:var(--text);font:inherit}
.np-page .np-beverages-r294 button:disabled{opacity:.5;cursor:default}
.np-page .np-beverages-form-r294,.np-page .np-beverage-edit-r294{display:flex;gap:9px;flex-wrap:wrap;align-items:end;background:var(--panel-soft);padding:11px;border-radius:11px}
.np-page .np-beverages-form-r294 label,.np-page .np-beverage-edit-r294 label{display:grid;gap:5px;flex:1 1 140px;font-size:12px}
.np-page .np-beverages-r294 input,.np-page .np-beverages-r294 select{width:100%;box-sizing:border-box;min-height:40px;border:1px solid var(--border-strong);background:var(--panel);color:var(--text);border-radius:8px;padding:7px;font:inherit;min-width:0}
.np-page .np-beverages-suggest-r294{display:flex;flex-wrap:wrap;gap:6px;width:100%}
.np-page .np-beverages-list-r294{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:9px}
.np-page .np-beverage-row-r294{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:var(--panel-soft);padding:11px;border:1px solid var(--border);border-radius:11px;min-width:0}
.np-page .np-beverage-title-r294{display:grid;gap:4px;flex:1 1 110px;min-width:0}
.np-page .np-beverage-title-r294 strong{font-size:14px}
.np-page .np-beverage-title-r294 small{font-size:11px;color:var(--muted)}
.np-page .np-beverage-title-r294 progress{width:100%;height:6px;accent-color:var(--gold)}
.np-page .np-beverage-actions-r294{display:flex;align-items:center;gap:7px;flex-wrap:wrap;justify-content:flex-end}
.np-page .np-beverage-actions-r294>button{min-width:38px}
.np-page .np-beverage-actions-r294 span{font-size:11px;color:var(--muted)}
.np-page .np-beverage-actions-r294 span.np-beverage-goal-r294{color:var(--text)}
.np-page .np-beverage-edit-r294{flex-basis:100%}
.np-page .np-beverage-error-r294{color:#a43f49;font-size:12px}
@media(max-width:700px){.np-page .np-beverages-r294{padding:12px}.np-page .np-beverages-list-r294{grid-template-columns:minmax(0,1fr)}}
/* NOOR R296: quiet, compact drinks card. More detail stays one tap away. */
.np-page .np-beverages-r294{width:min(100%,550px);justify-self:start;padding:11px 13px;gap:8px;border-radius:18px;margin:8px 0 14px;background:linear-gradient(135deg,var(--panel),var(--panel-soft));box-shadow:0 6px 20px rgba(21,37,48,.05)}
.np-page .np-beverages-head-r294{flex-wrap:nowrap;gap:8px}
.np-page .np-beverages-head-r294 h2{font-size:15px;font-weight:750}
.np-page .np-beverages-head-r294 button{min-height:32px;padding:4px 11px;font-size:12px}
.np-page .np-caffeine-summary-r295{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.np-page .np-caffeine-tally-r295{display:flex;flex:1;align-items:center;gap:5px;min-width:0}
.np-page .np-caffeine-tally-r295>div{flex:1;min-width:0;border:0;border-inline-end:1px solid var(--border);border-radius:0;background:transparent;padding:3px;gap:2px}
.np-page .np-caffeine-tally-r295>div:last-child{border:0}
.np-page .np-caffeine-tally-r295 span{font-size:10px;white-space:nowrap}
.np-page .np-caffeine-tally-r295 strong{font-size:19px}
.np-page .np-caffeine-signal-r295{flex:0 0 auto;padding:7px 8px;border-radius:24px;gap:5px;max-width:126px}
.np-page .np-caffeine-signal-r295 strong{font-size:11px;line-height:1.3}
.np-page .np-caffeine-led-r295{width:8px;height:8px;flex-basis:8px}
.np-page .np-caffeine-reason-r296{position:absolute;width:1px;height:1px;clip:rect(0,0,0,0);overflow:hidden;white-space:nowrap}
.np-page .np-caffeine-quick-r295{display:flex;gap:7px}
.np-page .np-caffeine-quick-r295 button{flex:1;min-height:34px;padding:5px 8px;font-weight:650;font-size:12px;background:var(--panel-soft)}
.np-page .np-caffeine-details-r296{border-top:1px solid var(--border);padding-top:7px;min-width:0}
.np-page .np-caffeine-details-r296>summary{cursor:pointer;color:var(--muted);font-size:11px;line-height:1.6;list-style-position:inside}
.np-page .np-caffeine-details-r296[open]{display:grid;gap:10px}
.np-page .np-caffeine-details-r296[open]>summary{margin-bottom:3px}
.np-page .np-caffeine-bedtime-settings-r296{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.np-page .np-caffeine-bedtime-settings-r296 button{min-height:33px;font-size:11px}
.np-page .np-caffeine-history-r295 ol{max-height:120px;overflow:auto}
.np-page .np-beverages-empty-r294{margin:2px 0}
.np-page .np-reconnect-notice-r296{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--muted);font-size:12px}
.np-page .np-reconnect-notice-r296 button,.np-page .np-reconnect-state-r296{border:1px solid var(--border-strong);background:var(--panel);border-radius:10px;padding:8px 10px;color:var(--text);cursor:pointer}
.np-page .np-reconnect-notice-r296 button:disabled{opacity:.5}
@media(max-width:600px){.np-page .np-beverages-r294{width:100%;padding:10px 11px}.np-page .np-caffeine-tally-r295 strong{font-size:17px}.np-page .np-caffeine-tally-r295 span{font-size:10px}.np-page .np-caffeine-signal-r295 strong{font-size:10px}.np-page .np-caffeine-signal-r295{max-width:112px}}
/* R298 mobile-first full-width green / amber / red advisory */
.np-page .np-caffeine-summary-r295{display:grid;grid-template-columns:minmax(0,1fr);gap:9px}
.np-page .np-caffeine-tally-r295{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;width:100%}
.np-page .np-caffeine-tally-r295>div{min-width:0;align-items:center}
.np-page .np-caffeine-green{--np-caffeine-accent:#21885a}
.np-page .np-caffeine-yellow{--np-caffeine-accent:#bb881a}
.np-page .np-caffeine-red{--np-caffeine-accent:#ca3d49}
.np-page .np-caffeine-signal-r295{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;width:100%;max-width:none;gap:6px;padding:11px 13px;border-radius:12px;color:var(--text);background:color-mix(in srgb,var(--np-caffeine-accent) 9%,var(--panel));border:1px solid color-mix(in srgb,var(--np-caffeine-accent) 35%,var(--border));border-inline-start:4px solid var(--np-caffeine-accent);box-shadow:0 2px 10px rgba(0,0,0,.025)}
.np-page .np-caffeine-signal-heading-r298{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}
.np-page .np-caffeine-signal-r295 .np-caffeine-led-r295{display:block;flex:0 0 10px;width:10px;height:10px;background:var(--np-caffeine-accent);border-radius:50%;box-shadow:0 0 0 3px color-mix(in srgb,var(--np-caffeine-accent) 18%,transparent)}
.np-page .np-caffeine-signal-r295 strong{font-size:13px;line-height:1.5;color:var(--text)}
.np-page .np-caffeine-status-tag-r298{margin-inline-start:auto;padding:3px 9px;border-radius:100px;background:color-mix(in srgb,var(--np-caffeine-accent) 17%,var(--panel));border:1px solid color-mix(in srgb,var(--np-caffeine-accent) 30%,transparent);color:var(--text);font-size:11px;font-weight:750}
.np-page .np-caffeine-signal-r295 .np-caffeine-reason-r296{display:block;position:static;width:auto;height:auto;clip:auto;overflow:visible;white-space:normal;overflow-wrap:anywhere;font-size:12px;line-height:1.65;color:var(--text);opacity:.85}
.np-page .np-caffeine-quick-r295 button{min-height:44px;border-radius:12px;font-size:13px}
.np-page .np-caffeine-time-options-r295 button{min-height:44px;font-size:13px}
.np-page .np-caffeine-picker-actions-r295 button{min-height:44px}
@media(max-width:600px){
 .np-page .np-beverages-r294{width:100%;min-width:0;gap:11px;padding:12px;max-width:100%}
 .np-page .np-caffeine-summary-r295{gap:9px}
 .np-page .np-caffeine-signal-r295{max-width:none;padding:10px 12px;border-radius:12px}
 .np-page .np-caffeine-signal-r295 strong{font-size:13px}
 .np-page .np-caffeine-status-tag-r298{font-size:11px}
 .np-page .np-caffeine-tally-r295 span{font-size:11px;white-space:normal;line-height:1.3}
 .np-page .np-caffeine-tally-r295 strong{font-size:20px}
 .np-page .np-caffeine-time-options-r295{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 .np-page .np-caffeine-time-options-r295 button{width:100%;white-space:normal;font-size:12px}
 .np-page .np-caffeine-time-picker-r295{padding:10px}
 .np-page .np-beverages-r294 input,.np-page .np-beverages-r294 select{font-size:16px}
}
/* R302: countdown discovery and direct add on mobile */
.np-page .np-upcoming-r301[data-countdown-empty="true"]{gap:10px}
.np-page .np-upcoming-head-r301>div{flex:1;min-width:0}
.np-page .np-upcoming-add-r302{flex:none;min-height:42px;min-width:72px;padding:8px 12px;
 border:1px solid var(--border-strong);border-radius:11px;background:var(--panel);color:var(--text);
 font-size:12px;font-weight:750;cursor:pointer}
.np-page .np-upcoming-empty-r302{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
 border:1px dashed var(--border-strong);border-radius:12px;background:var(--panel-soft);padding:11px}
.np-page .np-upcoming-empty-r302>div{display:grid;gap:4px;flex:1 1 180px;min-width:0}
.np-page .np-upcoming-empty-r302 strong{font-size:12px;color:var(--text)}
.np-page .np-upcoming-empty-r302 small{font-size:11px;color:var(--muted);line-height:1.6}
.np-page .np-upcoming-empty-icon-r302{width:32px;height:32px;display:grid;place-items:center;
 border-radius:10px;background:var(--panel);color:var(--muted);font-size:22px}
.np-page .np-upcoming-empty-add-r302{min-height:44px;padding:9px 13px;border:1px solid var(--border-strong);
 border-radius:11px;background:var(--text);color:var(--panel);font-weight:750;font-size:12px;cursor:pointer}
.np-page .np-upcoming-add-r302:focus-visible,.np-page .np-upcoming-empty-add-r302:focus-visible{
 outline:3px solid var(--gold);outline-offset:2px}
@media(max-width:600px){
 .np-page .np-upcoming-r301[data-countdown-empty="true"]{margin-block:7px 10px}
 .np-page .np-upcoming-empty-r302{padding:10px;gap:8px}
 .np-page .np-upcoming-empty-r302>div{flex:1 1 calc(100% - 52px)}
 .np-page .np-upcoming-empty-add-r302{width:100%}
}
/* R301 upcoming timers — inline, touch-friendly and civil-time aware */
.np-page .np-upcoming-r301{display:grid;gap:10px;padding:12px 14px;border-radius:18px;margin:8px 0 12px;min-width:0;background:linear-gradient(135deg,var(--panel),var(--panel-soft));border:1px solid var(--border);box-shadow:0 5px 18px rgba(18,35,48,.045)}
.np-page .np-upcoming-head-r301{display:flex;gap:10px;align-items:center}
.np-page .np-upcoming-head-r301 h2{font-size:15px;margin:0;line-height:1.4}
.np-page .np-upcoming-head-r301 small{color:var(--muted);font-size:11px}
.np-page .np-upcoming-icon-r301{width:32px;height:32px;display:grid;place-items:center;border-radius:11px;background:var(--panel-soft);border:1px solid var(--border);color:var(--text);font-size:23px}
.np-page .np-upcoming-list-r301{display:grid;gap:7px}
.np-page .np-upcoming-item-r301{display:flex;align-items:center;gap:9px;padding:9px 11px;border:1px solid var(--border);border-radius:12px;background:var(--panel-soft);min-width:0}
.np-page .np-upcoming-copy-r301{display:grid;gap:3px;flex:1;min-width:0}
.np-page .np-upcoming-copy-r301 strong{font-size:12px;color:var(--text);overflow-wrap:anywhere}
.np-page .np-upcoming-copy-r301 small{font-size:10.5px;color:var(--muted);line-height:1.5}
.np-page .np-upcoming-value-r301{display:grid;gap:3px;text-align:center;min-width:94px;padding:6px 9px;border-radius:10px;background:var(--panel);border:1px solid var(--border);font-variant-numeric:tabular-nums}
.np-page .np-upcoming-value-r301 span{font-size:10px;color:var(--muted)}
.np-page .np-upcoming-value-r301 strong{font-size:13px;font-weight:800;color:var(--text);white-space:nowrap}
.np-page .np-upcoming-today-r301,.np-page .np-upcoming-begun-r301{border-color:color-mix(in srgb,#bd8218 37%,var(--border));background:color-mix(in srgb,#edb950 12%,var(--panel))}
.np-page .np-upcoming-today-r301 .np-upcoming-value-r301,.np-page .np-upcoming-begun-r301 .np-upcoming-value-r301{background:color-mix(in srgb,#edb950 18%,var(--panel));border-color:color-mix(in srgb,#bd8218 28%,var(--border))}
.np-page .np-upcoming-today-r301 .np-upcoming-value-r301 strong,.np-page .np-upcoming-begun-r301 .np-upcoming-value-r301 strong{color:var(--text)}
.np-page .np-upcoming-today-indicator-r301{font-size:10px;color:#ad7514}
.np-page .np-upcoming-foot-r301{font-size:10px;color:var(--muted);line-height:1.6}
.np-page .np-countdown-form-r301{display:grid;gap:9px;border:1px solid var(--border);padding:12px;border-radius:12px;background:var(--panel-soft)}
.np-page .np-countdown-form-r301>small{font-size:11px;color:var(--muted);line-height:1.7}
.np-page .np-countdown-fields-r301{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.np-page .np-countdown-fields-r301 label{display:grid;gap:5px;min-width:0;font-size:12px;color:var(--text)}
.np-page .np-countdown-fields-r301 input{min-width:0;box-sizing:border-box;width:100%;min-height:46px;border:1px solid var(--border-strong);border-radius:9px;background:var(--panel);color:var(--text);font-size:16px;padding:8px}
@media(max-width:600px){
 .np-page .np-upcoming-r301{padding:10px 11px;gap:8px}
 .np-page .np-upcoming-item-r301{padding:9px 8px;gap:6px}
 .np-page .np-upcoming-value-r301{min-width:84px;padding:6px}
 .np-page .np-upcoming-value-r301 strong{font-size:12px}
 .np-page .np-upcoming-copy-r301 small{font-size:10px}
 .np-page .np-countdown-fields-r301{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
}
@media(max-width:360px){
 .np-page .np-upcoming-item-r301{flex-wrap:wrap}
 .np-page .np-upcoming-value-r301{min-width:100px}
 .np-page .np-countdown-fields-r301{grid-template-columns:minmax(0,1fr)}
}
/* R303 compact premium upcoming card — mobile first, no oversized empty hero */
.np-page .np-upcoming-r301.np-upcoming-r303{
  box-sizing:border-box;width:100%;min-width:0;max-width:100%;
  margin:7px 0 11px;padding:11px 12px;display:grid;gap:9px;
  background:var(--panel);border:1px solid var(--border);border-radius:17px;
  box-shadow:0 3px 13px rgba(26,46,57,.045);
}
.np-page .np-upcoming-r303 .np-upcoming-head-r301{display:flex;align-items:center;gap:9px;min-height:40px}
.np-page .np-upcoming-r303 .np-upcoming-head-r301>div{flex:1;min-width:0;display:grid;gap:2px}
.np-page .np-upcoming-r303 .np-upcoming-head-r301 h2{font-size:14px;font-weight:800;line-height:1.35}
.np-page .np-upcoming-r303 .np-upcoming-head-r301 small{font-size:10px;line-height:1.3;white-space:normal}
.np-page .np-upcoming-r303 .np-upcoming-icon-r301{
 flex:0 0 36px;width:36px;height:36px;border-radius:11px;
 background:color-mix(in srgb,#7870bc 13%,var(--panel));
 border:1px solid color-mix(in srgb,#7870bc 18%,var(--border));
 color:#6763a7;font-size:initial;
}
.np-page .np-upcoming-r303 .np-upcoming-icon-r301 svg{width:21px;height:21px}
.np-page .np-upcoming-r303 .np-upcoming-add-r302{
 min-height:40px;min-width:71px;padding:7px 11px;border-radius:100px;
 border:1px solid color-mix(in srgb,#16866a 40%,var(--border));
 background:color-mix(in srgb,#16866a 7%,var(--panel));
 color:var(--text);font-size:11px;font-weight:750;
}
.np-page .np-upcoming-r303 .np-upcoming-empty-r302.np-upcoming-empty-r303{
 display:grid;grid-template-columns:39px minmax(0,1fr);
 align-items:center;gap:8px 10px;min-width:0;padding:11px;
 border-radius:13px;border:1px solid color-mix(in srgb,#817abf 19%,var(--border));
 background:linear-gradient(135deg,color-mix(in srgb,#968bdb 8%,var(--panel)),
    color-mix(in srgb,#c3b5ee 11%,var(--panel)));
}
.np-page .np-upcoming-r303 .np-upcoming-empty-icon-r302{
 width:39px;height:39px;display:grid;place-items:center;grid-row:auto;
 border:0;border-radius:12px;color:#7a6abc;
 background:color-mix(in srgb,#9183d7 11%,var(--panel));font-size:inherit;
}
.np-page .np-upcoming-r303 .np-upcoming-empty-icon-r302 svg{width:33px;height:33px}
.np-page .np-upcoming-r303 .np-upcoming-empty-r303>div{min-width:0;display:grid;gap:3px}
.np-page .np-upcoming-r303 .np-upcoming-empty-r303 strong{font-size:12px;line-height:1.35}
.np-page .np-upcoming-r303 .np-upcoming-empty-r303 small{font-size:10.5px;line-height:1.4}
.np-page .np-upcoming-r303 .np-upcoming-empty-add-r302{
 grid-column:1/-1;display:block;width:100%;min-height:42px;padding:8px 12px;
 border-radius:11px;background:#087a5a;border:1px solid #087a5a;
 color:white;font-size:12px;font-weight:800;
}
.np-page .np-upcoming-r303 .np-upcoming-list-r303{display:grid;gap:7px;min-width:0}
.np-page .np-upcoming-r303 .np-upcoming-feature-r303{
 display:grid;gap:9px;min-width:0;padding:11px 12px;
 border:1px solid color-mix(in srgb,#1b9b77 28%,var(--border));
 border-radius:14px;
 background:linear-gradient(125deg,color-mix(in srgb,#32c898 9%,var(--panel)),
     color-mix(in srgb,#6dd4bd 5%,var(--panel)));
 box-shadow:0 3px 10px rgba(14,102,75,.04);
}
.np-page .np-upcoming-r303 .np-upcoming-feature-today-r303,
.np-page .np-upcoming-r303 .np-upcoming-feature-begun-r303{
 border-color:color-mix(in srgb,#c95560 30%,var(--border));
 background:linear-gradient(125deg,color-mix(in srgb,#ee8791 12%,var(--panel)),
   color-mix(in srgb,#ecb1a3 6%,var(--panel)));
 box-shadow:0 3px 10px rgba(169,65,77,.045);
}
.np-page .np-upcoming-r303 .np-upcoming-feature-main-r303{display:flex;align-items:center;gap:9px;min-width:0}
.np-page .np-upcoming-r303 .np-upcoming-feature-icon-r303{
 display:grid;place-items:center;flex:0 0 41px;width:41px;height:41px;
 border-radius:12px;background:color-mix(in srgb,#078a65 12%,var(--panel));
 color:#097955;font-size:24px;line-height:1;
}
.np-page .np-upcoming-r303 .np-upcoming-feature-today-r303 .np-upcoming-feature-icon-r303,
.np-page .np-upcoming-r303 .np-upcoming-feature-begun-r303 .np-upcoming-feature-icon-r303{
 color:#bb3c4b;background:color-mix(in srgb,#d95462 13%,var(--panel));
}
.np-page .np-upcoming-r303 .np-upcoming-feature-copy-r303{display:grid;gap:3px;flex:1;min-width:0}
.np-page .np-upcoming-r303 .np-upcoming-feature-copy-r303>strong{
 font-size:14px;line-height:1.3;font-weight:800;color:var(--text);
 text-overflow:ellipsis;white-space:nowrap;overflow:hidden;display:block;
}
.np-page .np-upcoming-r303 .np-upcoming-meta-r303{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.np-page .np-upcoming-r303 .np-upcoming-type-r303{font-size:10px;line-height:1.35;color:var(--muted)}
.np-page .np-upcoming-r303 .np-upcoming-today-badge-r303{
 display:inline-flex;align-items:center;padding:2px 7px;font-size:10px;
 font-weight:800;color:#aa253d;background:color-mix(in srgb,#e76d79 16%,var(--panel));
 border-radius:100px;
}
.np-page .np-upcoming-r303 .np-upcoming-feature-copy-r303 small{
 font-size:10.5px;line-height:1.4;color:var(--muted);font-variant-numeric:tabular-nums;
}
.np-page .np-upcoming-r303 .np-upcoming-countdown-strip-r303{
 display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;
}
.np-page .np-upcoming-r303 .np-upcoming-countdown-lead-r303{
 flex:1;min-width:0;color:var(--text);opacity:.85;font-size:11px;font-weight:750;
}
.np-page .np-upcoming-r303 .np-upcoming-counter-r303{
 display:grid;justify-items:center;align-content:center;gap:1px;
 min-width:49px;min-height:46px;padding:4px 7px;
 background:color-mix(in srgb,#41b994 13%,var(--panel));
 border:1px solid color-mix(in srgb,#41b994 20%,var(--border));
 border-radius:11px;color:var(--text);font-variant-numeric:tabular-nums;
}
.np-page .np-upcoming-r303 .np-upcoming-feature-today-r303 .np-upcoming-counter-r303,
.np-page .np-upcoming-r303 .np-upcoming-feature-begun-r303 .np-upcoming-counter-r303{
 background:color-mix(in srgb,#e97984 14%,var(--panel));
 border-color:color-mix(in srgb,#e97984 19%,var(--border));
}
.np-page .np-upcoming-r303 .np-upcoming-counter-r303 strong{font-size:18px;line-height:1.05;font-weight:850}
.np-page .np-upcoming-r303 .np-upcoming-counter-r303 small{font-size:10px;line-height:1.2}
.np-page .np-upcoming-r303 .np-upcoming-counter-days-r303{
 display:flex;align-items:baseline;gap:6px;min-width:85px;padding-inline:12px;
 background:color-mix(in srgb,#078a65 15%,var(--panel));
}
.np-page .np-upcoming-r303 .np-upcoming-counter-days-r303 strong{font-size:25px}
.np-page .np-upcoming-r303 .np-upcoming-clock-r303{display:flex;gap:5px;flex:none;min-width:0}
.np-page .np-upcoming-r303 .np-upcoming-due-r303{min-width:100px}
.np-page .np-upcoming-r303 .np-upcoming-due-r303 strong{font-size:14px;color:#af3444}
.np-page .np-upcoming-r303 .np-upcoming-following-r303{
 display:grid;gap:0;background:var(--panel);border-radius:12px;min-width:0;
}
.np-page .np-upcoming-r303 .np-upcoming-following-item-r303{
 display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;
 padding:6px 4px;border-bottom:1px solid var(--border);
}
.np-page .np-upcoming-r303 .np-upcoming-following-item-r303:last-child{border-bottom:0}
.np-page .np-upcoming-r303 .np-upcoming-following-icon-r303{
 flex:0 0 31px;display:grid;place-items:center;height:31px;
 border-radius:10px;background:var(--panel-soft);color:var(--muted);font-size:18px;
}
.np-page .np-upcoming-r303 .np-upcoming-following-item-r303>div{display:grid;gap:2px;flex:1;min-width:0}
.np-page .np-upcoming-r303 .np-upcoming-following-item-r303 strong{
 font-size:11.5px;font-weight:750;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--text);
}
.np-page .np-upcoming-r303 .np-upcoming-following-item-r303 small{font-size:10px;color:var(--muted)}
.np-page .np-upcoming-r303 .np-upcoming-following-time-r303{
 flex:none;text-align:end;font-size:10.5px;color:var(--text);opacity:.8;white-space:nowrap;
}
.np-page .np-upcoming-r303 .np-upcoming-more-r303{font-size:11px;color:var(--muted)}
.np-page .np-upcoming-r303 .np-upcoming-more-r303>summary{cursor:pointer;padding:6px 2px}
.np-page .np-upcoming-r303 .np-upcoming-more-r303>div{
 display:flex;justify-content:space-between;gap:8px;padding:7px 4px;border-top:1px solid var(--border);
}
.np-page .np-upcoming-r303 .np-upcoming-more-r303 strong{font-size:11px;color:var(--text)}
.np-page .np-upcoming-r303 .np-upcoming-more-r303 small{font-size:10px}
@media(max-width:600px){
 .np-page .np-upcoming-r301.np-upcoming-r303{padding:10px 11px;gap:8px}
 .np-page .np-upcoming-r303 .np-upcoming-feature-r303{padding:10px;gap:7px}
 .np-page .np-upcoming-r303 .np-upcoming-head-r301 h2{font-size:13px}
 .np-page .np-upcoming-r303 .np-upcoming-head-r301 small{font-size:10px}
 .np-page .np-upcoming-r303 .np-upcoming-feature-copy-r303>strong{font-size:13px}
 .np-page .np-upcoming-r303 .np-upcoming-counter-r303{min-width:45px;min-height:45px;padding:4px 5px}
 .np-page .np-upcoming-r303 .np-upcoming-counter-r303 strong{font-size:17px}
 .np-page .np-upcoming-r303 .np-upcoming-counter-days-r303 strong{font-size:23px}
}
@media(max-width:355px){
 .np-page .np-upcoming-r303 .np-upcoming-head-r301 small{font-size:9px}
 .np-page .np-upcoming-r303 .np-upcoming-icon-r301{flex-basis:32px;width:32px;height:32px}
 .np-page .np-upcoming-r303 .np-upcoming-add-r302{padding-inline:8px;min-width:66px}
 .np-page .np-upcoming-r303 .np-upcoming-countdown-strip-r303{gap:4px}
 .np-page .np-upcoming-r303 .np-upcoming-countdown-lead-r303{font-size:10px}
 .np-page .np-upcoming-r303 .np-upcoming-clock-r303{gap:3px}
 .np-page .np-upcoming-r303 .np-upcoming-counter-r303{min-width:40px;padding-inline:3px}
}
/* R299: approved compact, whole-card status tint (iPhone-first). */
.np-page .np-caffeine-card-green-r299{--np-drink-accent:#208657;--np-drink-soft:#e4f4e9}
.np-page .np-caffeine-card-yellow-r299{--np-drink-accent:#ae780f;--np-drink-soft:#fff2d4}
.np-page .np-caffeine-card-red-r299{--np-drink-accent:#bd3542;--np-drink-soft:#fde7e6}
.np-page .np-beverages-r294.np-caffeine-card-r299{
  width:min(100%,550px);max-width:100%;min-width:0;box-sizing:border-box;
  display:grid;gap:8px;padding:12px 13px;border-radius:18px;
  background:var(--np-drink-soft);background:color-mix(in srgb,var(--panel) 78%,var(--np-drink-accent) 22%);
  border:1px solid color-mix(in srgb,var(--np-drink-accent) 28%,var(--border));
  box-shadow:0 5px 16px rgba(24,32,38,.06);
}
.np-page .np-caffeine-card-r299 .np-beverages-head-r294{display:flex;align-items:center;justify-content:space-between;flex-wrap:nowrap;gap:8px}
.np-page .np-caffeine-card-heading-r299{display:flex;align-items:center;gap:8px;min-width:0}
.np-page .np-caffeine-card-heading-r299 h2{font-size:15px;line-height:1.4;margin:0;color:var(--text)}
.np-page .np-caffeine-card-dot-r299{
 display:block;flex:0 0 11px;width:11px;height:11px;border-radius:50%;
 background:var(--np-drink-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--np-drink-accent) 17%,transparent);
}
.np-page .np-caffeine-card-r299 .np-beverages-head-r294>button{min-height:38px;min-width:48px;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,var(--panel) 88%,transparent)}
.np-page .np-caffeine-card-content-r299{display:flex;align-items:center;gap:10px;min-width:0}
.np-page .np-caffeine-card-r299 .np-caffeine-summary-r295{
 display:grid;grid-template-columns:minmax(0,1fr);gap:6px;min-width:0;flex:1;
}
.np-page .np-caffeine-card-r299 .np-caffeine-tally-r295{
 display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;min-width:0;width:100%;
}
.np-page .np-caffeine-card-r299 .np-caffeine-tally-r295>div{
 display:flex;flex-direction:row;align-items:center;justify-content:center;gap:4px;
 flex-wrap:nowrap;min-width:0;min-height:32px;padding:5px 4px;
 border:1px solid color-mix(in srgb,var(--np-drink-accent) 12%,var(--border));
 border-radius:10px;background:color-mix(in srgb,var(--panel) 72%,transparent);
}
.np-page .np-caffeine-card-r299 .np-caffeine-tally-r295 span{
 color:var(--text);opacity:.78;font-size:11px;line-height:1.3;
 overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.np-page .np-caffeine-card-r299 .np-caffeine-tally-r295 strong{
 font-size:17px;line-height:1;flex:none;font-weight:750;
 font-variant-numeric:tabular-nums;color:var(--text);
}
.np-page .np-caffeine-card-r299 .np-caffeine-signal-r295{
 display:grid;grid-template-columns:minmax(0,1fr);gap:2px;max-width:none;width:100%;min-width:0;
 flex:initial;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:var(--text);
}
.np-page .np-caffeine-card-r299 .np-caffeine-signal-r295 strong{
 font-size:13px;line-height:1.35;font-weight:780;color:var(--np-drink-accent);
}
.np-page .np-caffeine-card-r299 .np-caffeine-signal-r295 .np-caffeine-reason-r296{
 display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;
 position:static;width:auto;height:auto;clip:auto;overflow:hidden;white-space:normal;
 color:var(--text);opacity:.8;font-size:11px;line-height:1.45;
 overflow-wrap:anywhere;
}
.np-page .np-caffeine-cup-r299{
 display:grid;place-items:center;flex:0 0 53px;width:53px;height:64px;
 color:var(--np-drink-accent);border-radius:13px;
 background:color-mix(in srgb,var(--panel) 58%,transparent);
 border:1px solid color-mix(in srgb,var(--np-drink-accent) 9%,var(--border));
}
.np-page .np-caffeine-cup-r299 svg{display:block;width:43px;height:43px;max-width:100%}
.np-page .np-caffeine-card-r299 .np-caffeine-quick-r295{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.np-page .np-caffeine-card-r299 .np-caffeine-quick-r295 button{
 min-height:44px;font-size:13px;border-radius:11px;
 background:color-mix(in srgb,var(--panel) 78%,transparent);
}
.np-page .np-caffeine-card-r299 .np-caffeine-details-r296{
 padding-top:6px;border-top:1px solid color-mix(in srgb,var(--np-drink-accent) 16%,var(--border));
}
.np-page .np-caffeine-card-r299 .np-caffeine-details-r296>summary{color:var(--text);opacity:.8}
@media(max-width:600px){
 .np-page .np-beverages-r294.np-caffeine-card-r299{width:100%;padding:10px 11px;gap:7px;margin-block:7px 12px}
 .np-page .np-caffeine-card-r299 .np-caffeine-tally-r295 strong{font-size:16px}
 .np-page .np-caffeine-card-r299 .np-caffeine-tally-r295 span{font-size:10px}
 .np-page .np-caffeine-card-r299 .np-caffeine-cup-r299{flex-basis:45px;width:45px;height:57px}
 .np-page .np-caffeine-card-r299 .np-caffeine-cup-r299 svg{width:37px;height:37px}
 .np-page .np-caffeine-card-r299 .np-caffeine-signal-r295 strong{font-size:12px}
 .np-page .np-caffeine-card-r299 .np-caffeine-signal-r295 .np-caffeine-reason-r296{font-size:10.5px}
}
@media(max-width:350px){
 .np-page .np-caffeine-card-content-r299{gap:6px}
 .np-page .np-caffeine-card-r299 .np-caffeine-cup-r299{flex-basis:36px;width:36px;height:50px}
 .np-page .np-caffeine-card-r299 .np-caffeine-cup-r299 svg{width:31px;height:31px}
 .np-page .np-caffeine-card-r299 .np-caffeine-tally-r295>div{gap:2px;padding-inline:2px}
}
.np-page .np-definition-description-r293{white-space:pre-wrap;overflow-wrap:anywhere;unicode-bidi:plaintext;line-height:1.8}
/* NOOR_COLLAPSIBLE_HABIT_CARDS_R107_BEGIN */
/* Replace masonry with stable aligned rows for compact CLOSED categories. */
.np-page .np-habits-section .np-category-grid{
  display:grid;
  columns:auto;
  grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));
  align-items:start;
  gap:12px;
  direction:rtl;
}
.np-page .np-habits-section details.np-habit-category{
  display:block;
  margin:0;
  width:100%;
  min-width:0;
  break-inside:auto;
}
/* Native details summary: keyboard accessible and safe for all row controls. */
.np-page .np-habits-section details.np-habit-category>summary.np-category-head{
  display:flex;
  min-height:76px;
  padding:11px 14px;
  margin:0;
  cursor:pointer;
  list-style:none;
  user-select:none;
  -webkit-user-select:none;
}
.np-page .np-habits-section details.np-habit-category>summary.np-category-head::marker{content:"";}
.np-page .np-habits-section details.np-habit-category>summary.np-category-head::-webkit-details-marker{display:none;}
.np-page .np-habits-section details.np-habit-category>summary.np-category-head:focus-visible{
  outline:3px solid var(--gold);
  outline-offset:-4px;
  border-radius:20px;
}
/* The original .np-list uses display:grid. Override that ONLY while closed. */
.np-page .np-habits-section details.np-habit-category:not([open])>.np-list{display:none;}
.np-page .np-habits-section details.np-habit-category[open]>.np-list{display:grid;}
/* Keep the exact R106 title markup for its regression test; use a CSS chevron. */
.np-page .np-habits-section details.np-habit-category>summary.np-category-head{position:relative;}
.np-page .np-habits-section details.np-habit-category>summary.np-category-head::after{
  content:"";
  width:9px;
  height:9px;
  position:absolute;
  left:74px;
  top:50%;
  border-inline-end:2px solid var(--muted);
  border-bottom:2px solid var(--muted);
  transform:translateY(-65%) rotate(45deg);
  transition:transform .16s ease;
}
.np-page .np-habits-section details.np-habit-category[open]>summary.np-category-head::after{
  transform:translateY(-25%) rotate(225deg);
}
.np-page .np-habits-section details.np-habit-category[open]{box-shadow:0 9px 25px rgba(32,55,67,.09);}
@media(max-width:600px){
  .np-page .np-habits-section .np-category-grid{
    grid-template-columns:1fr;
    gap:10px;
  }
  .np-page .np-habits-section details.np-habit-category>summary.np-category-head{min-height:72px;}
}
@media(prefers-reduced-motion:reduce){
  .np-page .np-habits-section details.np-habit-category>summary.np-category-head::after{transition:none;}
}
/* NOOR_COLLAPSIBLE_HABIT_CARDS_R107_END */

/* NOOR_HISTORY_EDITOR_R108: independent from R107 native card disclosures. */
/* NOOR_R130_FILTER_STYLES */
.nf-person-filters-r130{display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:8px 0 14px}
.nf .nf-amount{display:inline-flex;align-items:baseline;gap:.35em;white-space:nowrap;font-variant-numeric:tabular-nums lining-nums}
.nf .nf-amount .nf-currency{font-size:.68em;font-weight:600;opacity:.8}
.nf .nf-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}
.nf .nf-metric strong{font-size:clamp(14px,3.9vw,24px);line-height:1.3}
.nf .nf-metric .nf-amount>span:first-child{font-size:inherit;font-weight:inherit;color:inherit}
.nf .nf-metric .nf-amount>.nf-currency{font-size:.68em;font-weight:600;color:inherit}
.nf .nf-metric.featured{grid-column:span 2}
.nf .nf-metric.featured strong{font-size:clamp(23px,5vw,35px)}
.nf .nf-person-balances{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,110px),1fr));gap:8px}
.nf .nf-person-balances>span{display:grid;justify-items:start;gap:3px;min-width:0;padding:8px;border-radius:10px;background:var(--panel-soft)}
.nf .nf-person-balances strong{font-size:inherit}
.nf-dialog input[name=amount]{text-align:right;font-variant-numeric:tabular-nums}
.np-page .np-wrap:has(.nf-ledger-expanded){width:calc(100% - 24px);max-width:none}
.np-page[data-appearance] .np-cc-shell:has(.nf-ledger-expanded) .np-cc-layout{display:block}
.np-page[data-appearance] .np-cc-shell:has(.nf-ledger-expanded) .np-cc-nav{display:none}
.nf-ledger-expanded .nf-debt-filters{display:flex;flex-wrap:wrap}
.nf-ledger-expanded .nf-debt-filters>*{flex:1 1 155px;min-width:0}
@media(max-width:600px){.nf .nf-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
.nf-person-filters-r130>input{flex:1 1 180px;min-height:40px}
.nf-person-filters-r130>label{display:grid;gap:4px;flex:1 1 170px;font-size:12px;color:var(--muted)}
.nf-person-filters-r130 select{min-height:40px;border:1px solid var(--border);border-radius:10px;padding:8px;background:var(--panel);color:var(--text);font:inherit}
.np-page .np-history-editor{border:1px solid var(--border);border-radius:20px;background:var(--panel);padding:0;overflow:hidden;direction:rtl}
.np-page .np-history-editor>summary{display:flex;gap:10px;align-items:center;justify-content:space-between;cursor:pointer;list-style:none;padding:15px 18px;font-size:15px;min-height:62px}
.np-page .np-history-editor>summary::-webkit-details-marker{display:none}
.np-page .np-history-editor>summary span{font-size:12px;color:var(--muted)}
.np-page .np-history-editor>summary:focus-visible{outline:3px solid var(--gold);outline-offset:-3px}
.np-page .np-history-editor[open]>summary{border-bottom:1px solid var(--border)}
.np-page .np-history-content{padding:15px;display:grid;gap:12px}
.np-page .np-history-content>input[type=date]{width:100%;max-width:350px;padding:10px 12px;border-radius:12px;border:1px solid var(--border-strong);background:var(--panel-2);color:var(--text);font:inherit}
.np-page .np-history-hint{margin:0;font-size:12px;color:var(--muted);line-height:1.8}
.np-page .np-history-rate{font-weight:700;margin:2px 0}
.np-page .np-history-rows{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));align-items:start}
.np-page .np-history-item{border:1px solid var(--border);border-radius:14px;padding:12px;background:var(--panel-soft);display:grid;gap:10px;min-width:0}
.np-page .np-history-item-head{display:flex;justify-content:space-between;gap:10px;align-items:center}
.np-page .np-history-item-head>div{display:grid;gap:4px}
.np-page .np-history-item-head small{font-size:12px;color:var(--muted)}
.np-page .np-history-item-head label{display:flex;gap:7px;align-items:center;white-space:nowrap}
.np-page .np-history-item-head input{width:22px;height:22px;accent-color:var(--green)}
.np-page .np-history-new-entry,.np-page .np-history-note{display:grid;gap:8px}
.np-page .np-history-new-entry input,.np-page .np-history-note input{min-width:0;width:100%;border:1px solid var(--border-strong);border-radius:9px;padding:9px 11px;color:var(--text);background:var(--panel-2);font:inherit}
.np-page .np-history-new-entry button,.np-page .np-history-note button{min-height:40px;border:1px solid var(--border-strong);border-radius:10px;background:var(--panel);color:var(--text);font:inherit;cursor:pointer}
.np-page .np-history-new-entry button:disabled,.np-page .np-history-note button:disabled{opacity:.55;cursor:not-allowed}
.np-page .np-history-note{padding:8px;border:1px solid var(--border);border-radius:10px}
.np-page .np-history-message{margin:0;font-size:13px;color:var(--green)}
.np-page .np-history-progress{font-size:12px;margin:0;color:var(--muted)}
@media(max-width:600px){.np-page .np-history-editor>summary{display:grid;gap:3px}.np-page .np-history-content{padding:11px}.np-page .np-history-rows{grid-template-columns:1fr}}

/* NOOR_WEEK_HISTORY_NAV_R109: weekly arrow navigation and same-strip day editor. */
.np-page .np-week-navigation{display:flex;align-items:center;gap:5px;min-width:0}
.np-page .np-week-navigation>span{font-size:10px;white-space:nowrap;color:var(--muted);font-variant-numeric:tabular-nums}
.np-page .np-week-navigation button{border:1px solid var(--border-strong);border-radius:9px;min-width:33px;min-height:33px;background:var(--panel);color:var(--text);cursor:pointer;font:inherit;font-weight:700;font-size:21px;line-height:1}
.np-page .np-week-navigation button:disabled{opacity:.3;cursor:not-allowed}
.np-page .np-week-navigation button:focus-visible,.np-page .np-week-day:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.np-page .np-week-cell{min-width:0}
.np-page button.np-week-day{width:100%;font:inherit;cursor:pointer;background:transparent;appearance:none;-webkit-appearance:none;min-height:75px}
.np-page button.np-week-day.is-today{background:var(--panel-soft)}
.np-page button.np-week-day:disabled{cursor:not-allowed;opacity:.65}
.np-page button.np-week-day:not(:disabled):hover{background:var(--panel-soft);border-radius:7px}
.np-page .np-history-overlay{position:fixed;z-index:1400;inset:0;padding:20px;display:grid;place-items:center;background:rgba(12,28,40,.52);overflow:auto;overscroll-behavior:contain}
.np-page .np-history-overlay .np-history-editor{width:min(100%,900px);max-height:min(90vh,850px);overflow-y:auto;overscroll-behavior:contain;border-radius:20px;box-shadow:0 22px 65px rgba(0,0,0,.26)}
.np-page .np-history-dialog-head{padding:14px 17px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--border)}
.np-page .np-history-dialog-head>div{display:grid;gap:4px}.np-page .np-history-dialog-head strong{font-size:16px}
.np-page .np-history-dialog-head span{font-size:12px;color:var(--muted)}
.np-page .np-history-dialog-head button{min-height:42px;padding:8px 16px;border-radius:10px;background:var(--panel-soft);border:1px solid var(--border-strong);color:var(--text);cursor:pointer;font:inherit}
@media(max-width:600px){.np-page .np-week-heading{align-items:flex-start;flex-direction:column}.np-page .np-week-navigation{width:100%;justify-content:space-between}.np-page .np-history-overlay{padding:9px}.np-page .np-history-overlay .np-history-editor{max-height:94vh}.np-page button.np-week-day{min-height:67px}}

/* NOOR_INPAGE_HISTORY_R110: historical day replaces the existing main-day content. */
/* NOOR_R139_SELECTED_DAY_SHADOW_ONLY: no yellow ribbon, no reserved slot, no auto-scroll. */
.np-page .np-week-day.is-selected{box-shadow:0 0 0 2px var(--gold),0 4px 14px rgba(184,134,43,.20);border-radius:7px}

/* NOOR_MANAGEMENT_R77 */
.np-category-editor{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:20px}.np-category-editor .np-input{flex:1;min-width:160px}.np-category-registry{display:grid;gap:8px}.np-category-registry>div{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid var(--border);border-radius:12px}.np-category-registry span{overflow-wrap:anywhere}.np-form small{line-height:1.7}.np-form .np-weekday{font-size:13px;min-height:40px}.np-form .np-weekday input{width:18px;height:18px}

/* NOOR_DEBT_REGISTER_R77 */
.nf-debt-totals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0}.nf-debt-totals article{padding:14px;border:1px solid var(--border);background:var(--panel-soft);border-radius:14px}.nf-debt-totals h3{font-size:14px}.nf-debt-totals dl{display:grid;grid-template-columns:1fr auto;gap:7px;margin:12px 0 0;font-size:12px}.nf-debt-totals dd{margin:0;font-variant-numeric:tabular-nums}.nf-debt-scroll{max-width:100%;overflow:auto;border:1px solid var(--border);border-radius:15px}.nf-debt-table{width:100%;border-collapse:collapse;min-width:1040px;font-size:12px;text-align:right}.nf-debt-table caption{padding:12px;color:var(--muted);text-align:right;font-size:12px}.nf-debt-table :is(th,td){padding:12px 10px;border-bottom:1px solid var(--border);vertical-align:top;line-height:1.7}.nf-debt-table th{background:var(--panel-soft);font-weight:650}.nf-debt-table td>strong,.nf-debt-table time{display:block;white-space:nowrap;font-variant-numeric:tabular-nums}.nf-debt-table td:first-child strong{white-space:normal;min-width:100px}.nf-debt-table p{margin:4px 0;max-width:220px;white-space:pre-wrap}.nf-debt-table .nf-button{font-size:12px;min-height:36px;padding:6px 9px;margin-top:6px}.nf-debt-table details{margin-top:10px}.nf-debt-table summary{cursor:pointer;color:var(--muted)}.nf-debt-table details>div{padding:8px 0;border-bottom:1px solid var(--border)}.nf-payment-state{display:inline-block;padding:4px 7px;border-radius:7px;background:#edf1f4;color:#526c7e;font-size:11px}.nf-payment-state.paid{background:#e4f4eb;color:#26704f}.nf-payment-state.partial{background:#fff2d9;color:#8a6018}.nf-payment-state.overdue{background:#fff0ed;color:#a1493b}
@media(max-width:700px){.nf-debt-totals{grid-template-columns:1fr}.nf-debt-scroll{border:0;overflow:visible}.nf-debt-table{min-width:0;display:block}.nf-debt-table caption{display:block;padding:8px 0}.nf-debt-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.nf-debt-table tbody{display:grid;gap:12px}.nf-debt-table tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));padding:10px;border:1px solid var(--border);border-radius:16px;background:var(--panel)}.nf-debt-table td{display:block;min-width:0;padding:8px;border:0;overflow-wrap:anywhere}.nf-debt-table td::before{content:attr(data-label);display:block;color:var(--muted);font-size:11px;margin-bottom:4px}.nf-debt-table td:first-child,.nf-debt-table td:last-child{grid-column:1/-1}.nf-debt-table td:first-child::before{display:none}.nf-debt-table td>strong,.nf-debt-table time{white-space:normal}.nf-debt-table p{max-width:none}.nf-debt-table .nf-button{min-height:44px}.nf-debt-table details{padding-top:10px}}

/* NOOR_PEOPLE_GREGORIAN_DELETE_R78 */
.nf-payment-column{display:grid;gap:7px}.nf-payment-column>strong,.nf-payment-column>time{display:block;min-height:20px;white-space:nowrap;font-variant-numeric:tabular-nums}
.np-gregorian-date{border:0;padding:0;margin:0;min-width:0;align-content:start}.np-gregorian-date legend{padding:0;margin-bottom:7px}.np-gregorian-parts{display:grid;grid-template-columns:minmax(0,.75fr) minmax(0,1.35fr) minmax(0,1fr);gap:5px}.np-gregorian-parts select{box-sizing:border-box;width:100%;min-width:0;max-width:100%;font:inherit;font-size:14px;border:1px solid #d5dfe5;border-radius:9px;padding:9px 4px;background:#fff;color:#183b56;min-height:42px}.np-gregorian-hint{font-size:11px;color:#6b7f92;line-height:1.6}.np-date-clear{justify-self:start;background:transparent;border:0;font:inherit;color:#526e80;font-size:12px;padding:4px;cursor:pointer}.np-page[data-appearance=dark] .np-gregorian-parts select{background:#18232e;color:#e2eaf2;border-color:#4b5f70}
.np-delete-backdrop{position:fixed;inset:0;z-index:11000;display:flex;align-items:center;justify-content:center;padding:16px;background:#102a4366;direction:rtl;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif;box-sizing:border-box}.np-delete-dialog,.np-delete-dialog *{box-sizing:border-box}.np-delete-dialog{width:min(100%,440px);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;overflow:hidden;border:1px solid #e2e6e9;border-radius:20px;background:#fff;color:#183b56;box-shadow:0 22px 70px #102a4333}.np-delete-dialog header{padding:14px 18px;display:flex;gap:10px;justify-content:space-between;align-items:center;flex:0 0 auto;border-bottom:1px solid #e9edef}.np-delete-dialog h2{font-size:20px;margin:0}.np-delete-dialog header button{width:44px;height:44px;border:0;border-radius:12px;background:#f1f4f6;color:#526e80;font-size:24px;cursor:pointer}.np-delete-dialog form{display:flex;flex-direction:column;min-height:0;overflow:hidden;margin:0}.np-delete-body{overflow:auto;min-height:0;padding:18px;overscroll-behavior:contain}.np-delete-body>strong{display:block;font-size:16px;overflow-wrap:anywhere}.np-delete-body p{font-size:14px;line-height:1.8;margin:12px 0;overflow-wrap:anywhere}.np-delete-body label{display:block;font-size:14px;margin:14px 0 8px}.np-delete-body input{width:100%;padding:10px 12px;border:1px solid #d7dfe5;border-radius:10px;font:inherit;font-size:16px;color:#183b56;background:#fff}.np-delete-body [role=alert]{color:#ad493b}.np-delete-dialog footer{display:flex;gap:10px;padding:14px 18px;border-top:1px solid #e9edef;flex:0 0 auto;background:#fff}.np-delete-dialog footer button{flex:1;min-height:44px;font:inherit;font-size:13px;border-radius:10px;border:1px solid #d6dfe5;padding:9px;cursor:pointer}.np-delete-dialog .cancel{background:#f3f6f8;color:#37556b}.np-delete-dialog .confirm{background:#af423a;border-color:#af423a;color:white}.np-delete-dialog button:disabled{opacity:.45;cursor:not-allowed}.np-delete-dialog :is(button,input):focus-visible{outline:3px solid #83b8d1;outline-offset:2px}
.nf-person-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin:16px 0}.nf-person{display:grid;gap:9px;padding:18px;border:1px solid var(--border);border-radius:18px;background:var(--panel);color:var(--text);font:inherit;text-align:right;cursor:pointer;min-width:0}.nf-person strong{font-size:17px;overflow-wrap:anywhere}.nf-person span,.nf-person small{font-size:12px;line-height:1.8;color:var(--muted);overflow-wrap:anywhere}.nf-person:hover{border-color:#8fafb7}.nf-debt-filters{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.nf-age-cell{font-variant-numeric:tabular-nums}.nf-age-cell.age-yellow{background:#fff7cf;color:#755d00}.nf-age-cell.age-orange{background:#ffe8c7;color:#895318}.nf-age-cell.age-red{background:#ffe3df;color:#963f34}.nf-age-cell.age-paid{background:#e0f4e7;color:#26714e}.np-page[data-appearance=dark] .nf-age-cell.age-yellow{background:#4a4226;color:#f5dfa4}.np-page[data-appearance=dark] .nf-age-cell.age-orange{background:#4f3b25;color:#f4c990}.np-page[data-appearance=dark] .nf-age-cell.age-red{background:#50302d;color:#ffc3b9}.np-page[data-appearance=dark] .nf-age-cell.age-paid{background:#23453a;color:#a0dcc0}
@media(max-width:700px){.nf-person-grid{grid-template-columns:1fr}.nf-debt-table td:nth-child(10),.nf-debt-table td:nth-child(11){grid-column:1/-1}.nf-debt-table td:first-child,.nf-debt-table td:last-child{grid-column:1/-1}.nf-age-cell{border-radius:8px}.np-delete-backdrop{padding:12px}.np-delete-dialog{max-height:calc(100dvh - 24px)}.np-gregorian-parts select{font-size:16px;min-height:44px}}

/* NOOR_R141_FINANCE_COMPACT_NOTES: summary closed until user action. */
.nf .nf-note-disclosure-r140{margin:6px 0;border:1px solid var(--border);border-radius:10px;background:var(--panel-soft);min-width:0;max-width:100%}
.nf .nf-note-disclosure-r140>summary{cursor:pointer;list-style:revert;min-height:36px;padding:8px 12px;font-size:12px;font-weight:650;line-height:1.6;overflow-wrap:anywhere}
.nf .nf-note-disclosure-r140>summary:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.nf .nf-note-disclosure-r140>p{margin:0!important;padding:9px 12px 12px;border-top:1px solid var(--border);font-size:12px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;max-height:min(35vh,240px);overflow-y:auto}

/* NOOR_R143_SEMANTIC_CATEGORY_ICON_STYLES */
.np-page .np-category-symbol-r143{--np-category-accent:#417b81;background:color-mix(in srgb,var(--np-category-accent) 11%,var(--panel));border-color:color-mix(in srgb,var(--np-category-accent) 24%,var(--border));color:var(--np-category-accent);flex:0 0 36px}
.np-page .np-category-symbol-r143 svg{display:block;width:21px;height:21px}
.np-page .np-category-icon-prayer,.np-page .np-category-icon-quran,.np-page .np-category-icon-dhikr{--np-category-accent:#517b60}
.np-page .np-category-icon-sunnah{--np-category-accent:#668a5e}
.np-page .np-category-icon-body-care{--np-category-accent:#a96f7d}
.np-page .np-category-icon-hair-care{--np-category-accent:#9b7a9f}
.np-page .np-category-icon-growth{--np-category-accent:#5c87a0}
.np-page .np-category-icon-fitness,.np-page .np-category-icon-health,.np-page .np-category-icon-nutrition{--np-category-accent:#a76558}
.np-page .np-category-icon-learning,.np-page .np-category-icon-reading,.np-page .np-category-icon-language{--np-category-accent:#587fa5}
.np-page .np-category-icon-work,.np-page .np-category-icon-finance,.np-page .np-category-icon-planning{--np-category-accent:#97743e}
.np-page .np-category-icon-family,.np-page .np-category-icon-home,.np-page .np-category-icon-sleep{--np-category-accent:#856eac}
.np-page .np-category-icon-technology,.np-page .np-category-icon-travel{--np-category-accent:#477e88}
.np-cc-category-card-heading-r135 .np-cc-category-card-title-r143{display:flex;align-items:center;gap:10px;min-width:0}
.np-cc-category-card-title-r143 strong{min-width:0;overflow-wrap:anywhere}
.np-cc-category-card-title-r143 .np-category-symbol-r143{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;flex:0 0 36px}
.np-page[data-appearance="dark"] .np-category-symbol-r143{color:#d1e7ec;background:color-mix(in srgb,var(--np-category-accent) 32%,#253443);border-color:#516779}

/* NOOR_LEDGER_DESIGN_R80 */
.nf-person-card{border:1px solid var(--border);border-radius:18px;background:var(--panel);overflow:hidden;min-width:0;display:flex;flex-direction:column;transition:border-color .18s,box-shadow .18s}.nf-person-card:hover{border-color:#91acb9;box-shadow:0 8px 24px #183b560b}.nf-person-card .nf-person{width:100%;border:0;border-radius:0;background:transparent;flex:1;padding:20px;gap:10px;box-shadow:none}.nf-person-card .nf-person strong{font-size:18px}.nf-person-card .nf-person-open{color:var(--text);font-size:13px;font-weight:600;margin-top:6px}.nf-person-card-actions{border-top:1px solid var(--border);padding:8px 14px;background:var(--panel-soft);display:flex;justify-content:flex-end}.nf-person-card-actions .nf-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;font-size:13px;margin:0}.nf-person-card :is(button):focus-visible{outline:3px solid #68a9c7;outline-offset:-4px}.nf-debt-register .nf-list-heading{align-items:center;gap:16px;flex-wrap:wrap}.nf-debt-register .nf-list-heading>div:last-child{display:flex;gap:8px;flex-wrap:wrap}.nf-ledger-guide{font-size:12px;color:var(--muted);margin:12px 0}.nf-ledger-guide>summary{cursor:pointer;min-height:32px;display:list-item;align-content:center}.nf-debt-filters>input{flex:1;min-width:160px}.nf-debt-filters>select{min-width:140px}.nf-debt-register .nf-debt-totals{grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}.nf-debt-register .nf-debt-totals article{padding:16px;background:var(--panel);border-radius:16px}.nf-debt-register .nf-debt-totals dd{font-size:14px;font-weight:600}.nf-debt-register .nf-debt-totals dt{color:var(--muted)}
.nf-ledger-table{min-width:940px;font-size:13px;border-collapse:separate;border-spacing:0}.nf-ledger-table caption{padding:18px;text-align:right;color:var(--text);font-size:15px;font-weight:650;background:var(--panel)}.nf-ledger-table caption>span{display:block;font-size:12px;color:var(--muted);font-weight:400;margin-top:5px}.nf-ledger-table th{font-size:12px;padding:13px 16px;color:var(--muted);white-space:nowrap;border-top:1px solid var(--border);background:var(--panel-soft)}.nf-ledger-table td{padding:20px 16px;vertical-align:top;background:var(--panel);border-bottom:1px solid var(--border)}.nf-ledger-table tbody tr:last-child td{border-bottom:0}.nf-ledger-table tbody tr:hover td{background:var(--panel-soft)}.nf-ledger-table td:first-child strong{min-width:90px;max-width:150px;font-size:14px;overflow-wrap:anywhere}.nf-ledger-table td>small{display:block;font-size:11px;color:var(--muted);margin-top:7px;line-height:1.8}.nf-ledger-table .nf-ledger-money{font-size:14px;font-weight:650;line-height:1.6;font-variant-numeric:tabular-nums}.nf-ledger-table .nf-ledger-remaining{color:var(--text);font-size:15px}.nf-ledger-table .nf-ledger-date{display:block;font-size:11px;color:var(--muted);margin-top:7px;white-space:nowrap;unicode-bidi:plaintext}.nf-ledger-table .nf-badge{display:inline-block;margin-top:7px}.nf-ledger-table .nf-payment-state{margin-top:8px;font-size:11px;white-space:nowrap}.nf-ledger-age{display:inline-block;padding:7px 10px;border-radius:9px;line-height:1.7;font-size:12px;font-weight:600}.nf-ledger-age.age-yellow{background:#fff7d9;color:#79611e}.nf-ledger-age.age-orange{background:#ffecd5;color:#8b561c}.nf-ledger-age.age-red{background:#fbe7e3;color:#983e35}.nf-ledger-age.age-paid{background:#e3f4eb;color:#28694a}.nf-ledger-note{min-width:160px;max-width:240px}.nf-ledger-note p{margin:0!important;font-size:12px;line-height:1.9;overflow-wrap:anywhere}.nf-ledger-table .nf-ledger-payments{margin-top:10px}.nf-ledger-payments summary{font-size:11px;padding:4px 0}.nf-ledger-payments ol{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}.nf-ledger-payments li{padding:9px;border:1px solid var(--border);border-radius:9px;min-width:150px}.nf-ledger-payments li>div{display:grid;gap:3px}.nf-ledger-payments strong{font-size:12px;white-space:nowrap}.nf-ledger-payments time{font-size:11px;color:var(--muted)}.nf-ledger-payments p{font-size:11px;overflow-wrap:anywhere}.nf-ledger-table .nf-ledger-actions .nf-button{min-height:44px;padding:9px 12px;margin:0;white-space:nowrap}.np-page[data-appearance=dark] .nf-ledger-age.age-yellow{background:#4a4226;color:#f5dfa4}.np-page[data-appearance=dark] .nf-ledger-age.age-orange{background:#4f3b25;color:#f4c990}.np-page[data-appearance=dark] .nf-ledger-age.age-red{background:#50302d;color:#ffc3b9}.np-page[data-appearance=dark] .nf-ledger-age.age-paid{background:#23453a;color:#a0dcc0}
@media(max-width:700px){.nf-debt-register .nf-list-heading>div:last-child{width:100%}.nf-debt-register .nf-list-heading>div:last-child>.nf-button{flex:1;min-height:44px}.nf-debt-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.nf-debt-filters>input{grid-column:1/-1}.nf-debt-filters>:is(input,select){min-width:0;width:100%;font-size:16px;min-height:44px;box-sizing:border-box}.nf-ledger-table{min-width:0;display:block}.nf-ledger-table caption{padding:12px 0;background:transparent}.nf-ledger-table tbody{display:grid;gap:16px}.nf-ledger-table tr{padding:0;gap:0;overflow:hidden;border-radius:18px;border:1px solid var(--border)}.nf-ledger-table td{padding:14px;max-width:none;border:0;border-bottom:1px solid var(--border);min-width:0;grid-column:auto}.nf-ledger-table td:nth-child(n){grid-column:auto}.nf-ledger-table td:first-child{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--panel-soft)}.nf-ledger-table td:first-child strong{min-width:0;max-width:none;font-size:15px}.nf-ledger-table td:first-child .nf-badge{margin:0}.nf-ledger-table td:nth-child(6),.nf-ledger-table td:last-child{grid-column:1/-1}.nf-ledger-table td::before{font-size:11px;margin-bottom:7px}.nf-ledger-table td:last-child{border-bottom:0;display:flex;justify-content:flex-end}.nf-ledger-table td:last-child::before{display:none}.nf-ledger-table .nf-ledger-money{font-size:14px;white-space:normal;overflow-wrap:anywhere}.nf-ledger-table .nf-ledger-date{font-size:11px;white-space:normal;overflow-wrap:anywhere}.nf-ledger-payments li{min-width:0}.nf-ledger-table .nf-ledger-actions .nf-button{width:100%}.nf-ledger-table tbody tr:hover td{background:var(--panel)}.nf-ledger-table tbody tr:hover td:first-child{background:var(--panel-soft)}}

/* NOOR_LOCAL_R82 */
.np-habit-time{display:inline-block;font-size:13px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums;margin:3px 0}.np-unscheduled{opacity:.7;display:flex;justify-content:space-between;align-items:center;gap:12px}.np-unscheduled small{display:block;font-size:12px;line-height:1.8;color:var(--muted)}.np-unscheduled input{width:20px;height:20px;flex:0 0 auto}.nf-person-card-actions{flex-wrap:wrap}.nf-ledger-actions{display:flex;flex-wrap:wrap;gap:8px}.np-save-notices{position:fixed;inset-inline-end:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:9999;width:min(420px,calc(100vw - 32px));max-height:35dvh;overflow:auto;pointer-events:none}.np-save-notices>*{pointer-events:auto;box-shadow:0 6px 24px #10203320}.np-save-notices:empty{display:none}
.np-pending-save,.np-failed-save{padding:12px 16px;margin:12px 0;border-radius:12px;background:var(--panel);border:1px solid var(--border);font-size:13px;line-height:1.8}.np-failed-save{border-color:#d9a08c}.np-failed-save button{min-height:44px;margin-inline-start:12px;padding:8px 12px;border-radius:9px;border:1px solid var(--border);background:var(--panel-soft);color:var(--text);font:inherit}

/* NOOR_CHECKBOX_INSTANT_R83 */
.np-habit-check[aria-busy=true]:not(:disabled),.np-r331-task-done[aria-busy=true]:not(:disabled),.np-detail-check[aria-busy=true]:not(:disabled){opacity:1;cursor:pointer}

/* NOOR_R100_PERSONAL_LOADING_START: quiet full-viewport waiting state */
.np-page.np-page-entry-loading {
  min-height:100vh;
  min-height:100dvh;
  background:#f7f4ee;
}
.np-page.np-page-entry-loading::before { display:none; }
.np-page.np-page-entry-loading > .np-wrap {
  width:100%;max-width:none;min-height:100vh;min-height:100dvh;
  margin:0;padding:0;display:grid;place-items:center;
}
.np-page .np-entry-loading {
  width:100%;min-height:100vh;min-height:100dvh;
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  padding:32px 24px;text-align:center;background:#f7f4ee;
  color:#102a43;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,Tahoma,Arial,sans-serif;
  -webkit-font-smoothing:antialiased;
}
.np-page .np-entry-loading-logo {
  display:block;width:66px;height:66px;object-fit:cover;object-position:center;
  border-radius:50%;margin:0 0 24px;border:1px solid rgba(184,134,43,.22);
  box-shadow:0 2px 12px rgba(16,42,67,.035);
}
.np-page .np-entry-loading-title {
  font-size:clamp(19px,4vw,22px);font-weight:650;line-height:1.55;
  letter-spacing:0;margin:0;color:#102a43;
}
.np-page .np-entry-loading-copy {
  font-size:14px;font-weight:400;line-height:1.8;
  margin:8px 0 0;color:#6b7f92;
}
.np-page .np-entry-loading-spinner {
  display:block;width:22px;height:22px;box-sizing:border-box;
  margin-top:24px;border-radius:50%;border:2px solid rgba(16,42,67,.12);
  border-top-color:#6b7f92;animation:np-entry-loading-spin 900ms linear infinite;
}
.np-page .np-entry-loading-content {
  display:flex;flex-direction:column;align-items:center;
  /* R101: do not restart the entrance animation after route authorization. */
  animation:none;
}
.np-page.np-page-entry-ready > .np-wrap {
  animation:np-entry-ready-appear 360ms cubic-bezier(.22,1,.36,1) both;
}
@keyframes np-entry-loading-spin { to { transform:rotate(360deg); } }
@keyframes np-entry-loading-appear {
  from { opacity:0;transform:translateY(6px); }
  to { opacity:1;transform:translateY(0); }
}
@keyframes np-entry-ready-appear {
  from { opacity:0;transform:translateY(6px); }
  to { opacity:1;transform:translateY(0); }
}
@media (prefers-reduced-motion:reduce) {
  .np-page .np-entry-loading-spinner,
  .np-page .np-entry-loading-content,
  .np-page.np-page-entry-ready > .np-wrap { animation:none; }
}
/* NOOR_R100_PERSONAL_LOADING_END */

/* NOOR_R102_UNIFIED_LOADING_GEOMETRY_BEGIN */
.noor-entry-screen,
.np-page .np-entry-loading {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0;
  padding: 24px;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #f7f4ee;
  color: #102a43;
  text-align: center;
  direction: rtl;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, Tahoma, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  opacity: 1;
  transform: none;
  animation: none;
}
.noor-entry-content,
.np-page .np-entry-loading-content {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 320px;
  margin: 0;
  padding: 0;
  gap: 0;
  opacity: 1;
  transform: none;
  animation: none;
}
.noor-entry-logo,
.np-page .np-entry-loading-logo {
  display: block;
  box-sizing: border-box;
  width: 88px;
  height: 88px;
  flex: 0 0 88px;
  border: 1px solid rgba(184, 134, 43, .22);
  border-radius: 50%;
  object-fit: cover;
  object-position: center;
  margin: 0 0 24px;
  box-shadow: 0 2px 12px rgba(16, 42, 67, .035);
}
.noor-entry-title,
.np-page .np-entry-loading-title {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  color: #102a43;
  font-size: clamp(19px, 4vw, 22px);
  font-weight: 650;
  line-height: 1.55;
  letter-spacing: 0;
}
.noor-entry-status,
.np-page .np-entry-loading-copy {
  box-sizing: border-box;
  margin: 8px 0 0;
  padding: 0;
  color: #6b7f92;
  font-size: 14px;
  font-weight: 400;
  line-height: 1.8;
}
.noor-entry-ring,
.np-page .np-entry-loading-spinner {
  box-sizing: border-box;
  display: block;
  flex: 0 0 22px;
  width: 22px;
  height: 22px;
  margin: 24px 0 0;
  border: 2px solid rgba(16, 42, 67, .12);
  border-top-color: #6b7f92;
  border-radius: 50%;
}
@media (prefers-reduced-motion: reduce) {
  .noor-entry-ring,
  .np-page .np-entry-loading-spinner { animation: none; }
}
/* NOOR_R102_UNIFIED_LOADING_GEOMETRY_END */

/* NOOR_R163_MOBILE_DIALOGS_AND_TABS: safe small-viewport scrolling for every known overlay. */
.np-cc-modal-backdrop,.nf-backdrop,.np-activity-backdrop,.np-delete-backdrop,.np-page .np-history-overlay{box-sizing:border-box;max-width:100vw;max-height:100dvh;overscroll-behavior:contain}
.np-cc-modal-backdrop .np-cc-modal,.nf-dialog,.np-activity-dialog,.np-delete-dialog,.np-page .np-history-overlay .np-history-editor{box-sizing:border-box;max-width:100%;min-width:0;overscroll-behavior:contain}
.np-cc-modal-backdrop .np-cc-modal{max-height:100%;overflow:hidden}
.np-cc-modal-backdrop .np-cc-modal-head{flex:0 0 auto;min-width:0;overflow-wrap:anywhere}
.np-cc-modal-backdrop .np-cc-modal-head>div{min-width:0;flex:1 1 150px}
.np-cc-modal-backdrop .np-cc-modal-body{min-height:0;flex:1 1 auto;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch}
.np-cc-modal-backdrop .np-cc-modal-body .np-form{min-width:0;max-width:100%}
.np-cc-modal-backdrop .np-cc-modal-footer{flex:0 0 auto;flex-wrap:wrap;min-width:0}
.np-category-add-trigger-r163{border:1px solid #b5ced0;border-radius:9px;background:#f2faf8;color:#175f50;padding:10px;min-height:42px;cursor:pointer;font:inherit;font-size:13px;text-align:center;white-space:normal}
.np-category-proposal-r163{display:grid;gap:9px;padding:12px;border-radius:12px;border:1px solid #d3e1e4;background:#f7fbfb;min-width:0}
.np-category-proposal-actions-r163{display:flex;flex-wrap:wrap;gap:8px}
.np-category-proposal-actions-r163 button{flex:1 1 130px;min-height:44px;padding:8px;border:1px solid #c6d5dc;border-radius:9px;background:white;color:#254e60;font:inherit;cursor:pointer}
.np-category-proposal-r163 [role=alert]{margin:0}
.np-cc-modal-backdrop[data-appearance=dark] .np-category-proposal-r163{background:#233640;border-color:#4b5f70}
.np-cc-modal-backdrop[data-appearance=dark] .np-category-add-trigger-r163,.np-cc-modal-backdrop[data-appearance=dark] .np-category-proposal-actions-r163 button{background:#294350;color:#e2eef2;border-color:#4b5f70}
@media (max-width:700px){
 .np-cc-nav{display:flex;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scroll-snap-type:x proximity;max-width:100%;width:100%;scrollbar-width:thin;align-items:stretch}
 .np-cc-nav-item{flex:0 0 auto;min-width:max-content;min-height:44px;scroll-snap-align:start;padding:8px 12px;white-space:nowrap}
 .np-cc-nav-item span{white-space:nowrap}
 .np-cc-layout,.np-cc-main,.np-cc-shell,.np-cc{min-width:0;max-width:100%}
 .np-cc-modal-backdrop{padding:max(5px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) max(5px,env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));overflow:hidden}
 .np-cc-modal-backdrop .np-cc-modal{width:100%;height:100%;max-height:100%;min-height:0;flex:1 1 auto;border-radius:13px}
 .np-cc-modal-backdrop .np-cc-modal-head{padding:9px 12px;gap:8px}
 .np-cc-modal-backdrop .np-cc-modal-head h2{font-size:clamp(16px,4.7vw,21px)}
 .np-cc-modal-backdrop .np-cc-modal-head button{min-height:44px;flex:0 0 auto}
 .np-cc-modal-backdrop .np-cc-modal-body{padding:12px 10px;max-height:none}
 .np-cc-modal-backdrop .np-cc-modal-footer{padding:9px 10px max(10px,env(safe-area-inset-bottom,0px));gap:6px}
 .np-cc-modal-backdrop .np-definition-footer-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;gap:8px}
 .np-cc-modal-backdrop .np-definition-footer-actions>.np-cc-button{min-width:0;width:100%;min-height:44px;padding:8px 5px;font-size:12px;white-space:normal}
 .np-cc-modal-backdrop .np-form{grid-template-columns:minmax(0,1fr);padding:10px;gap:10px}
 .np-cc-modal-backdrop .np-field,.np-cc-modal-backdrop .np-field.full{min-width:0;grid-column:auto}
 .np-cc-modal-backdrop :is(input,select,textarea){font-size:16px;max-width:100%;min-width:0}
 .np-activity-backdrop,.nf-backdrop,.np-delete-backdrop,.np-page .np-history-overlay{padding:max(6px,env(safe-area-inset-top,0px)) 8px max(6px,env(safe-area-inset-bottom,0px));align-items:center;justify-content:center}
 .np-activity-dialog,.nf-dialog,.np-delete-dialog,.np-page .np-history-overlay .np-history-editor{width:100%;max-height:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:14px}
 .np-delete-dialog{overflow:hidden}
 .np-delete-body{min-height:0;overflow-y:auto}
 .np-activity-dialog :is(input,select,textarea),.nf-dialog :is(input,select,textarea),.np-delete-dialog input{font-size:16px;max-width:100%}
 .np-activity-footer,.nf-modal-actions{display:flex;flex-wrap:wrap;gap:8px}
 .np-activity-footer button,.nf-modal-actions button{flex:1 1 110px;min-width:0;min-height:44px}
 .nf-tabs{overflow-x:auto;flex-wrap:nowrap;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
 .nf-tabs button{flex:0 0 auto;min-width:max-content;min-height:44px;white-space:nowrap}
 .np-gregorian-parts{grid-template-columns:minmax(0,.75fr) minmax(0,1.25fr) minmax(0,.85fr)}
}
@media (max-width:390px){
 .np-cc-modal-backdrop .np-cc-modal-head{flex-wrap:wrap}
 .np-cc-modal-backdrop .np-cc-modal-head button{margin-inline-start:auto}
 .np-cc-modal-backdrop .np-cc-modal-body{padding:8px}
 .np-cc-modal-backdrop .np-cc-modal-footer{padding:6px 8px max(8px,env(safe-area-inset-bottom,0px))}
 .np-cc-modal-backdrop .np-form{padding:8px}
 .np-cc-modal-backdrop .np-definition-footer-actions>.np-cc-button{font-size:12px}
}
@media (max-height:480px){
 .np-cc-modal-backdrop .np-cc-modal-head{padding-block:5px}
 .np-cc-modal-backdrop .np-cc-modal-footer{padding-block:5px}
 .np-activity-backdrop,.nf-backdrop,.np-delete-backdrop,.np-page .np-history-overlay{align-items:flex-start;overflow-y:auto}
}
/* NOOR_R163_MOBILE_DIALOGS_AND_TABS_END */

/* NOOR_R356_TOOLS_AND_SETTINGS_IDENTITY_BEGIN */
.np-page[data-appearance] .np-cc-shell{
 width:min(100%,1360px);margin-inline:auto;gap:12px;color:var(--ng-ink)
}
.np-page[data-appearance] .np-cc-shell>.noor-r329-brand-header{display:none}
.np-page[data-appearance] .np-r356-control-header{
 min-height:118px;padding:18px 22px;border-radius:25px!important;
 background:var(--ng-card)!important;border:1px solid var(--ng-line)!important;box-shadow:var(--ng-shadow)!important;
 -webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)
}
.np-r356-control-header .np-cc-heading{flex:1 1 420px}
.np-r356-control-header .np-cc-header-logo{width:70px;height:70px;flex-basis:70px;border:1px solid var(--ng-line);box-shadow:var(--ng-shadow);background:var(--ng-sub)}
.np-r356-control-header .np-cc-heading-copy{display:grid;align-content:center;min-height:70px;gap:1px}
.np-r356-control-header .np-cc-heading-copy .np-cc-kicker{font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--ng-accent);direction:ltr;text-align:right}
.np-r356-control-header .np-control-title{font-size:clamp(22px,2.2vw,31px)!important;color:var(--ng-ink);line-height:1.25!important}
.np-r356-section-description{margin:3px 0 0;color:var(--ng-muted);font-size:12px;line-height:1.7}
.np-r356-control-header .np-cc-header-actions{display:flex;align-items:center;justify-content:flex-end;gap:7px;flex-wrap:wrap}
.np-r356-control-header .np-cc-button{min-height:44px;border-radius:14px;background:var(--ng-sub);border-color:var(--ng-line);color:var(--ng-ink);box-shadow:inset 0 1px 0 #fff8}
.np-r356-control-header .np-cc-button svg{width:18px;height:18px;color:var(--ng-accent)}
.np-r356-control-header .np-r356-return{background:linear-gradient(150deg,var(--ng-accent),var(--ng-accent2));color:#fff;border-color:#ffffff80}
.np-r356-control-header .np-r356-return svg{color:#fff}
.np-page[data-appearance] .np-cc{
 overflow:hidden;border-radius:25px!important;background:var(--ng-card)!important;border:1px solid var(--ng-line)!important;box-shadow:var(--ng-shadow)!important
}
.np-page[data-appearance] .np-cc-layout{grid-template-columns:238px minmax(0,1fr);min-height:min(720px,calc(100dvh - 190px));direction:rtl;align-items:stretch}
.np-page[data-appearance] .np-r356-control-nav{
 padding:16px 12px;gap:8px;align-content:start;background:color-mix(in srgb,var(--ng-sub) 82%,transparent);border-inline-end:1px solid var(--ng-line);overflow-y:auto;max-height:calc(100dvh - 190px);scrollbar-width:thin
}
.np-r356-nav-group{display:grid;gap:4px;padding-top:8px;border-top:1px solid color-mix(in srgb,var(--ng-line) 75%,transparent)}
.np-r356-nav-group>p{margin:0;padding:2px 11px 5px;color:var(--ng-muted);font-size:10px;font-weight:800;letter-spacing:.025em}
.np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item{
 width:100%;min-height:43px;padding:9px 11px;border:1px solid transparent;border-radius:13px;color:var(--ng-muted);gap:10px;transition:background .16s ease,border-color .16s ease,transform .16s ease
}
.np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item:hover{background:color-mix(in srgb,var(--ng-card) 75%,transparent);border-color:var(--ng-line)}
.np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item:active{transform:scale(.985)}
.np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item.is-selected{
 background:var(--ng-card);border-color:var(--ng-line);color:var(--ng-ink);font-weight:800;box-shadow:0 5px 16px #244a7217,inset 0 1px 0 #fff9
}
.np-r356-control-nav .np-cc-nav-item svg{width:20px;height:20px;color:var(--ng-accent)}
.np-r356-control-nav .np-cc-nav-item small{display:grid;place-items:center;min-width:24px;height:24px;margin-inline-start:auto;border-radius:999px;background:var(--ng-sub);color:var(--ng-ink);font-size:11px}
.np-r356-nav-home{margin-bottom:2px}
.np-page[data-appearance] .np-cc-main{
 min-width:0;min-height:0;padding:clamp(18px,2.6vw,34px);background:transparent!important;border:0!important;color:var(--ng-ink)
}
.np-page[data-appearance] .np-cc-main :is(h1,h2,h3,strong){color:var(--ng-ink)}
.np-page[data-appearance] .np-cc-main :is(.np-cc-kicker,.np-cc-help,.np-cc-results,.np-cc-title p,small){color:var(--ng-muted)}
.np-r356-overview .np-cc-title{margin-bottom:18px}
.np-r356-overview .np-cc-title h2{font-size:clamp(23px,2.5vw,31px)}
.np-r356-overview-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.np-r356-overview-card{
 min-width:0;min-height:116px;display:grid;grid-template-columns:48px minmax(0,1fr) 18px;align-items:center;gap:12px;padding:16px;
 text-align:right;font:inherit;color:var(--ng-ink);border:1px solid var(--ng-line);border-radius:19px;background:var(--ng-card);box-shadow:0 7px 22px #244a7215,inset 0 1px 0 #fff9;cursor:pointer;transition:transform .16s ease,box-shadow .16s ease
}
.np-r356-overview-card:hover{transform:translateY(-2px);box-shadow:0 12px 26px #244a7222,inset 0 1px 0 #fff}
.np-r356-overview-card:focus-visible{outline:3px solid var(--ng-focus);outline-offset:2px}
.np-r356-overview-card>.noor-r323-line-icon{width:17px;height:17px;color:var(--ng-accent);transform:rotate(180deg)}
.np-r356-overview-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;background:var(--ng-sub);border:1px solid var(--ng-line);color:var(--ng-accent)}
.np-r356-overview-icon svg{width:25px;height:25px}
.np-r356-overview-copy{min-width:0;display:grid;gap:5px}
.np-r356-overview-copy strong{font-size:15px;line-height:1.5}
.np-r356-overview-copy small{font-size:11.5px;line-height:1.7;overflow-wrap:anywhere}
.np-page[data-appearance] .np-cc-title{margin-bottom:18px}
.np-page[data-appearance] .np-cc-title h2{color:var(--ng-ink);font-size:clamp(21px,2vw,27px)}
.np-page[data-appearance] .np-cc-button{border-radius:13px;background:var(--ng-card);border-color:var(--ng-line);color:var(--ng-ink)}
.np-page[data-appearance] .np-cc-button.primary{background:linear-gradient(150deg,var(--ng-accent),var(--ng-accent2));color:#fff;border-color:#ffffff80;box-shadow:0 5px 14px #244a7226,inset 0 1px 0 #ffffff80}
.np-page[data-appearance] :is(.np-input,.np-select),.np-cc-modal-backdrop :is(.np-input,.np-select,input:not([type=checkbox]):not([type=radio]),select,textarea){
 border:1px solid var(--ng-line);border-radius:13px;background:color-mix(in srgb,var(--ng-card) 92%,transparent);color:var(--ng-ink);box-shadow:inset 0 1px 0 #fff7
}
.np-page[data-appearance] .np-cc-category-card-r135,.np-page[data-appearance] .np-cc-expandable:has(.np-cc-inline-detail),.np-page[data-appearance] .np-cc-create{
 border-color:var(--ng-line);background:color-mix(in srgb,var(--ng-card) 88%,transparent);box-shadow:0 6px 18px #244a7211;border-radius:18px
}
.np-page[data-appearance] .np-cc-row{color:var(--ng-ink);border-radius:14px}
.np-page[data-appearance] .np-cc-row-icon{background:var(--ng-sub);color:var(--ng-accent);border:1px solid var(--ng-line)}
.np-page[data-appearance] .np-cc-row.is-selected{background:var(--ng-sub);border-color:var(--ng-line)}
.np-page[data-appearance] .np-cc-themes{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.np-page[data-appearance] .np-cc-theme{padding:11px;border-radius:18px;background:var(--ng-card);border-color:var(--ng-line);box-shadow:0 6px 18px #244a7212}
.np-page[data-appearance] .np-cc-theme[aria-pressed=true]{outline:3px solid var(--ng-focus);outline-offset:2px}
.np-page[data-appearance] .np-cc-theme-preview{height:76px;border:1px solid var(--ng-line);border-radius:13px}
.np-cc-modal-backdrop{
 background:color-mix(in srgb,var(--ng-ink) 38%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)
}
.np-cc-modal-backdrop .np-cc-modal{
 width:min(720px,100%);border:1px solid var(--ng-line);border-radius:24px;background:var(--ng-bg);color:var(--ng-ink);box-shadow:0 28px 90px #071a2d55,inset 0 1px 0 #fff9
}
.np-cc-modal-backdrop .np-cc-modal-head,.np-cc-modal-backdrop .np-cc-modal-footer{background:var(--ng-card);border-color:var(--ng-line)}
.np-cc-modal-backdrop .np-cc-modal-head{padding:17px 20px}
.np-cc-modal-backdrop .np-cc-modal-head h2{color:var(--ng-ink);font-size:22px}
.np-cc-modal-backdrop .np-cc-modal-body{padding:18px 20px;background:color-mix(in srgb,var(--ng-bg) 92%,transparent)}
.np-cc-modal-backdrop .np-cc-modal-footer{padding:11px 20px}
.np-cc-modal-backdrop .np-cc-button{border-radius:13px;background:var(--ng-card);border-color:var(--ng-line);color:var(--ng-ink)}
.np-cc-modal-backdrop .np-cc-button.primary{background:linear-gradient(150deg,var(--ng-accent),var(--ng-accent2));color:#fff;border-color:#ffffff80}
@media(max-width:1050px){
 .np-page[data-appearance] .np-cc-layout{grid-template-columns:205px minmax(0,1fr)}
 .np-r356-overview-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .np-page[data-appearance] .np-cc-themes{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:700px){
 .np-page[data-appearance] .np-cc-shell{gap:8px}
 .np-page[data-appearance] .np-r356-control-header{min-height:0;padding:12px;border-radius:20px!important;align-items:center;gap:10px}
 .np-r356-control-header .np-cc-heading{flex:1 1 100%;gap:9px}
 .np-r356-control-header .np-cc-header-logo{width:48px;height:48px;flex-basis:48px}
 .np-r356-control-header .np-cc-heading-copy{min-height:48px}
 .np-r356-control-header .np-control-title{font-size:21px!important}
 .np-r356-section-description{display:none}
 .np-r356-control-header .np-cc-header-actions{width:100%;display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:6px}
 .np-r356-control-header .np-cc-button{min-height:42px;padding:7px 5px;font-size:11px;gap:5px}
 .np-r356-control-header .np-cc-button svg{width:17px;height:17px}
 .np-page[data-appearance] .np-cc{border-radius:20px!important}
 .np-page[data-appearance] .np-cc-layout{display:flex;flex-direction:column;min-height:0}
 .np-page[data-appearance] .np-r356-control-nav{display:flex;width:100%;max-height:none;overflow-x:auto;overflow-y:hidden;padding:7px;gap:5px;border-inline-end:0;border-bottom:1px solid var(--ng-line);scroll-snap-type:x proximity}
 .np-r356-nav-group{display:contents}
 .np-r356-nav-group>p{display:none}
 .np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item{flex:0 0 auto;width:auto;min-width:max-content;min-height:42px;padding:8px 10px;scroll-snap-align:center}
 .np-r356-control-nav .np-cc-nav-item small{min-width:20px;height:20px}
 .np-page[data-appearance] .np-cc-main{width:100%;padding:14px 11px 18px}
 .np-r356-overview .np-cc-title{margin-bottom:12px}
 .np-r356-overview .np-cc-title .np-cc-kicker{display:block}
 .np-r356-overview-grid{grid-template-columns:1fr;gap:8px}
 .np-r356-overview-card{min-height:86px;grid-template-columns:42px minmax(0,1fr) 16px;padding:12px;border-radius:16px}
 .np-r356-overview-icon{width:42px;height:42px;border-radius:13px}
 .np-r356-overview-icon svg{width:22px;height:22px}
 .np-page[data-appearance] .np-cc-themes{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .np-page[data-appearance] .np-cc-theme{padding:8px}
 .np-page[data-appearance] .np-cc-theme-preview{height:58px;padding:10px 8px}
 .np-cc-modal-backdrop .np-cc-modal{border-radius:18px}
 .np-cc-modal-backdrop .np-cc-modal-head{padding:11px 12px}
 .np-cc-modal-backdrop .np-cc-modal-body{padding:12px 10px}
 .np-cc-modal-backdrop .np-cc-modal-footer{padding:8px 10px max(9px,env(safe-area-inset-bottom,0px))}
}
@media(max-width:380px){
 .np-r356-control-header .np-cc-heading-copy .np-cc-kicker{display:none}
 .np-page[data-appearance] .np-cc-themes{grid-template-columns:1fr}
 .np-r356-overview-card{grid-template-columns:40px minmax(0,1fr) 14px}
}

/* NOOR_R357_APPLE_LIKE_TOOLS_SETTINGS_BEGIN */
.np-page[data-appearance] .np-r356-control-header{
 min-height:92px;padding:14px 18px;border-radius:22px!important;
 background:color-mix(in srgb,var(--ng-card) 94%,#fff)!important;
 box-shadow:0 18px 50px #17395a18,inset 0 1px 0 #fff!important
}
.np-r356-control-header .np-cc-header-logo{width:58px;height:58px;flex-basis:58px;border-radius:17px}
.np-r356-control-header .np-cc-heading-copy{min-height:58px}
.np-r356-control-header .np-control-title{font-size:clamp(23px,2vw,29px)!important;letter-spacing:-.02em}
.np-r356-control-header .np-cc-header-actions{padding:5px;border:1px solid var(--ng-line);border-radius:17px;background:color-mix(in srgb,var(--ng-sub) 72%,transparent)}
.np-r356-control-header .np-cc-button{min-height:38px;padding:7px 11px;border:0!important;border-radius:12px;box-shadow:none!important;background:transparent}
.np-r356-control-header .np-r356-return{background:var(--ng-card);color:var(--ng-ink);box-shadow:0 2px 9px #17395a18!important}
.np-r356-control-header .np-r356-return svg{color:var(--ng-accent)}
.np-page[data-appearance] .np-cc-layout{grid-template-columns:228px minmax(0,1fr);min-height:min(690px,calc(100dvh - 160px))}
.np-page[data-appearance] .np-r356-control-nav{padding:14px 10px;background:color-mix(in srgb,var(--ng-sub) 72%,#fff 8%);max-height:calc(100dvh - 160px)}
.np-r356-nav-group{gap:3px;padding-top:10px;margin-top:2px}
.np-r356-nav-group>p{padding:2px 12px 6px;font-size:10px;text-transform:none;letter-spacing:0}
.np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item{min-height:40px;padding:8px 10px;border-radius:11px}
.np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item.is-selected{background:color-mix(in srgb,var(--ng-accent) 13%,var(--ng-card));border-color:color-mix(in srgb,var(--ng-accent) 25%,var(--ng-line));box-shadow:none}
.np-page[data-appearance] .np-cc-main{padding:clamp(22px,3vw,40px)}
.np-r357-tools-overview .np-r356-overview-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
.np-r357-tools-overview .np-r356-overview-card{
 min-height:154px;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:10px;padding:17px;
 border-radius:22px;background:color-mix(in srgb,var(--ng-card) 96%,#fff);box-shadow:0 10px 26px #17395a14,inset 0 1px 0 #fff
}
.np-r357-tools-overview .np-r356-overview-icon{width:54px;height:54px;border:0;border-radius:16px;background:linear-gradient(155deg,color-mix(in srgb,var(--ng-accent) 17%,#fff),color-mix(in srgb,var(--ng-accent2) 13%,var(--ng-sub)))}
.np-r357-tools-overview .np-r356-overview-copy{gap:3px}
.np-r357-tools-overview .np-r356-overview-copy strong{font-size:16px}
.np-r357-tools-overview .np-r356-overview-copy small{font-size:11px;line-height:1.55}
.np-r357-tools-overview .np-r356-overview-card>.noor-r323-line-icon{position:absolute;inset-inline-end:14px;inset-block-start:18px}
.np-r357-tools-overview .np-r356-overview-card{position:relative}
.np-r357-settings-overview{max-width:830px;margin-inline:auto}
.np-r357-settings-overview .np-r356-overview-grid{grid-template-columns:1fr;gap:8px;padding:7px;border:1px solid var(--ng-line);border-radius:21px;background:color-mix(in srgb,var(--ng-sub) 58%,transparent);box-shadow:0 12px 34px #17395a12}
.np-r357-settings-overview .np-r356-overview-card{min-height:82px;grid-template-columns:44px minmax(0,1fr) 18px;padding:12px 14px;border:0;border-radius:15px;background:var(--ng-card);box-shadow:0 2px 10px #17395a0d}
.np-r357-settings-overview .np-r356-overview-card+.np-r356-overview-card{border-top:1px solid color-mix(in srgb,var(--ng-line) 70%,transparent)}
.np-r357-settings-overview .np-r356-overview-icon{width:44px;height:44px;border:0;border-radius:13px;background:color-mix(in srgb,var(--ng-accent) 12%,var(--ng-sub))}
.np-r357-settings-overview .np-r356-overview-copy strong{font-size:15px}
.np-r357-settings-overview .np-r356-overview-copy small{font-size:11.5px}
@media(max-width:1120px){.np-r357-tools-overview .np-r356-overview-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:700px){
 .np-page[data-appearance] .np-r356-control-header{padding:10px 11px;border-radius:18px!important;gap:8px}
 .np-r356-control-header .np-cc-heading{flex-basis:auto}
 .np-r356-control-header .np-cc-header-logo{width:46px;height:46px;flex-basis:46px;border-radius:14px}
 .np-r356-control-header .np-cc-heading-copy{min-height:46px}
 .np-r356-control-header .np-control-title{font-size:20px!important}
 .np-r356-control-header .np-cc-header-actions{width:auto;display:flex;margin-inline-start:auto;padding:3px;border-radius:13px}
 .np-r356-control-header .np-cc-button{width:36px;min-height:34px;padding:6px;justify-content:center}
 .np-r356-control-header .np-cc-button span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
 .np-page[data-appearance] .np-r356-control-nav{padding:6px;background:color-mix(in srgb,var(--ng-sub) 78%,#fff 5%)}
 .np-page[data-appearance] .np-r356-control-nav .np-cc-nav-item{min-height:38px;padding:7px 9px;border-radius:10px}
 .np-page[data-appearance] .np-cc-main{padding:16px 11px 20px}
 .np-r357-tools-overview .np-r356-overview-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 .np-r357-tools-overview .np-r356-overview-card{min-height:132px;padding:13px;border-radius:18px;gap:7px}
 .np-r357-tools-overview .np-r356-overview-icon{width:46px;height:46px;border-radius:14px}
 .np-r357-tools-overview .np-r356-overview-copy strong{font-size:14px}
 .np-r357-tools-overview .np-r356-overview-copy small{font-size:10px}
 .np-r357-settings-overview .np-r356-overview-grid{padding:5px;border-radius:18px}
 .np-r357-settings-overview .np-r356-overview-card{min-height:76px;grid-template-columns:40px minmax(0,1fr) 16px;padding:10px;border-radius:13px}
 .np-r357-settings-overview .np-r356-overview-icon{width:40px;height:40px}
}
@media(max-width:370px){.np-r357-tools-overview .np-r356-overview-grid{grid-template-columns:1fr}.np-r357-tools-overview .np-r356-overview-card{min-height:94px}}
/* NOOR_R357_APPLE_LIKE_TOOLS_SETTINGS_END */

/* NOOR_R358_CLEAN_SETTINGS_BEGIN */
.np-page[data-appearance] .np-r356-control-header{min-height:78px;padding:10px 16px}
.np-r356-control-header .np-cc-heading{flex-basis:auto}
.np-r356-control-header .np-cc-header-logo{width:56px;height:56px;flex-basis:56px;border-radius:50%;overflow:hidden;background:transparent}
.np-r356-control-header .np-cc-header-logo img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.np-r356-control-header .np-cc-heading-copy{min-height:56px}
.np-r357-tools-overview .np-r356-overview-card{min-height:124px}
.np-r357-settings-overview .np-r356-overview-card{min-height:70px}
.np-r358-location{display:grid;gap:12px;max-width:900px;margin-inline:auto}
.np-r358-location>.np-cc-title{margin-bottom:2px!important}
.np-r358-location-card,.np-r358-location-save{
 display:grid;gap:14px;padding:17px;border:1px solid var(--ng-line);border-radius:19px;background:var(--ng-card);box-shadow:0 6px 20px #17395a0e
}
.np-r358-location-card>header,.np-r358-location-save{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.np-r358-location-card>header h3{margin:0;font-size:16px}
.np-r358-location-card>header>strong,.np-r358-location-save>strong{font-size:12px;color:var(--ng-accent)}
.np-r358-location .np-r312-city-buttons{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.np-r358-location .np-r312-city-buttons button{min-width:0;min-height:44px;display:grid;place-items:center;border-radius:13px}
.np-r358-location .np-r312-city-buttons button[aria-pressed=true]{background:color-mix(in srgb,var(--ng-accent) 13%,var(--ng-sub));border-color:color-mix(in srgb,var(--ng-accent) 38%,var(--ng-line));font-weight:800}
.np-r358-location .np-r232-search-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px}
.np-r358-location .np-r232-search-row input{min-height:44px}
.np-r358-location .np-r232-city-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;max-height:220px;overflow-y:auto}
.np-r358-location .np-r232-city-results button{display:flex;align-items:center;justify-content:space-between;gap:9px;text-align:right}
.np-r358-zone-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
.np-r358-zone-grid label{display:grid;gap:7px;color:var(--ng-muted);font-size:12px;font-weight:700}
.np-r358-location .np-r312-dual-clock{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.np-r358-location .np-r312-clock-tile{min-height:104px;padding:13px;border:1px solid var(--ng-line);border-radius:16px;background:var(--ng-sub);box-shadow:none}
.np-r358-location .np-r312-clock-tile strong{font-size:24px;color:var(--ng-ink)}
.np-r358-text-button{justify-self:start;border:0;background:transparent;color:var(--ng-accent);font:inherit;font-size:12px;font-weight:700;line-height:1.5;cursor:pointer;padding:3px}
.np-r358-location-save>div{display:flex;gap:8px;flex-wrap:wrap}
.np-r358-location-status{margin:0;padding:11px 13px;border:1px solid var(--ng-line);border-radius:13px;background:var(--ng-sub);color:var(--ng-ink);font-size:12px;line-height:1.7}
.np-r358-account{display:grid!important;gap:12px!important;padding:0!important;border:0!important;background:transparent!important;max-width:900px;margin-inline:auto}
.np-r358-account-card{padding:18px;border:1px solid var(--ng-line);border-radius:19px;background:var(--ng-card);box-shadow:0 6px 20px #17395a0e}
.np-r358-account-card>header{margin-bottom:14px}.np-r358-account-card>header h2{margin:0!important;font-size:17px!important}
.np-r358-account .np-r358-account-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:none}
.np-r358-account-wide{grid-column:1/-1}
.np-r358-account label{color:var(--ng-muted)!important;font-size:12px!important;gap:7px!important}
.np-r358-account input{direction:inherit!important;text-align:inherit!important;background:var(--ng-sub)!important;border-color:var(--ng-line)!important;color:var(--ng-ink)!important}
.np-r358-account-actions{display:flex;justify-content:flex-end}
.np-r358-account-actions button,.np-r358-session-actions button{min-width:150px;background:linear-gradient(150deg,var(--ng-accent),var(--ng-accent2));color:#fff;border:1px solid #ffffff70}
.np-r358-session-actions{display:flex;gap:9px;flex-wrap:wrap}
.np-r358-session-actions .np-r358-secondary{background:var(--ng-sub);color:var(--ng-ink);border:1px solid var(--ng-line)}
.np-r358-session-actions .np-r358-danger{background:color-mix(in srgb,#b64747 11%,var(--ng-card));color:#a13d3d;border:1px solid color-mix(in srgb,#b64747 30%,var(--ng-line))}
@media(max-width:700px){
 .np-page[data-appearance] .np-r356-control-header{min-height:64px;padding:8px 10px}
 .np-r356-control-header .np-cc-header-logo{width:46px;height:46px;flex-basis:46px}
 .np-r358-location-card,.np-r358-account-card{padding:13px;border-radius:16px}
 .np-r358-location .np-r312-city-buttons{grid-template-columns:repeat(2,minmax(0,1fr))}
 .np-r358-location .np-r232-search-row{grid-template-columns:minmax(0,1fr) auto}.np-r358-location .np-r232-search-row button:last-child{grid-column:1/-1}
 .np-r358-zone-grid,.np-r358-location .np-r312-dual-clock,.np-r358-account .np-r358-account-grid{grid-template-columns:1fr}
 .np-r358-account-wide{grid-column:auto}.np-r358-account-actions button,.np-r358-session-actions button{width:100%;min-width:0}.np-r358-session-actions{display:grid;grid-template-columns:1fr 1fr}
 .np-r358-location .np-r232-city-results{grid-template-columns:1fr}
}
/* NOOR_R358_CLEAN_SETTINGS_END */
/* NOOR_R356_TOOLS_AND_SETTINGS_IDENTITY_END */


`;


function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function integerValue(value: unknown): number | null {
  const number = finiteNumber(value);
  return number !== null && Number.isInteger(number) ? number : null;
}

function executionItems(value: unknown): readonly ExecutionItem[] | null {
  if (!Array.isArray(value)) return null;
  const result: ExecutionItem[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const id = stringValue(item.id);
    const definitionId = stringValue(item.definitionId);
    const title = stringValue(item.title);
    const status = stringValue(item.status);
    const kind = item.kind;
    if (!id || !definitionId || !title || !status || (kind !== "Task" && kind !== "Habit")) return null;
    const weight=isRecord(item.eligibility)?finiteNumber(item.eligibility.weight):finiteNumber(item.weight);result.push({ id, definitionId, title, status, kind,weight:weight!==null&&weight>0?weight:1 });
  }
  return result;
}

function definitionItems(value: unknown): readonly DefinitionItem[] | null {
  if (!Array.isArray(value)) return null;
  const result: DefinitionItem[] = [];
  for (const item of value) {
    if (!isRecord(item) || !isRecord(item.schedule)) return null;
    const id = stringValue(item.id);
    const title = stringValue(item.title);
    const state = stringValue(item.state);
    const kind = item.kind;
    const category = stringValue(item.category) ?? "عام";
    const scheduleKind = item.schedule.kind;
    const startDate = stringValue(item.effectiveFromDate);
    const endDate = item.effectiveUntilDate === undefined ? null : stringValue(item.effectiveUntilDate);
    const importance = stringValue(item.importance) ?? "Supporting";
    if (!id || !title || !state || !startDate || (kind !== "Task" && kind !== "Habit") || (scheduleKind !== "OneTime" && scheduleKind !== "Daily" && scheduleKind !== "Weekdays")) return null;
    const weekdays = scheduleKind === "Weekdays" && Array.isArray(item.schedule.weekdays)
      ? item.schedule.weekdays.filter((day): day is number => typeof day === "number" && Number.isInteger(day))
      : [];
    const measurement=isRecord(item.measurement) && typeof item.measurement.target==="number" && Number.isFinite(item.measurement.target) && item.measurement.target>0 && typeof item.measurement.unit==="string" ? {target:item.measurement.target,unit:item.measurement.unit} : undefined;
    const activityLog: ActivityEntry[] = Array.isArray(item.activityLog) ? item.activityLog.filter((e): e is ActivityEntry => isRecord(e) && typeof e.id==="string" && typeof e.executionId==="string" && typeof e.at==="string" && typeof e.localDate==="string" && typeof e.note==="string" && typeof e.amount==="number" && Number.isFinite(e.amount) && [null,"achieved","expired","cancelled"].includes(e.endReason as null) && (e.beverageTime===undefined||typeof e.beverageTime==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.beverageTime))) : [];
    const sourcePlan=item.sessionPlan;
    const parsedSessions:StoredTaskSessionR254[]|null=isRecord(sourcePlan)&&Array.isArray(sourcePlan.sessions)&&sourcePlan.sessions.length<=200
      ?sourcePlan.sessions.every((s:unknown)=>isRecord(s)&&typeof s.id==="string"&&typeof s.title==="string"&&typeof s.objective==="string"&&typeof s.note==="string"&&Number.isInteger(s.revision)&&Number.isInteger(s.order)&&typeof s.createdAt==="string"&&typeof s.updatedAt==="string"&&(s.completedAt===null||typeof s.completedAt==="string")&&(s.target===null||typeof s.target==="number")&&(s.rangeStart===null||Number.isSafeInteger(s.rangeStart))&&(s.rangeEnd===null||Number.isSafeInteger(s.rangeEnd)))
        ?sourcePlan.sessions as StoredTaskSessionR254[]:null:null;
    const sessionPlan:StoredTaskSessionPlanR254|undefined=parsedSessions&&isRecord(sourcePlan)&&(sourcePlan.distribution==="equal"||sourcePlan.distribution==="custom")?{distribution:sourcePlan.distribution,sessions:parsedSessions}:undefined;
    const taskGeneralNote=typeof item.taskGeneralNote==="string"&&item.taskGeneralNote.length<=10000?item.taskGeneralNote:undefined;
    const description=typeof item.description==="string"&&item.description.length<=2000?item.description:undefined;
    const quranPlan=kind==="Habit"&&validQuranPlanR289(item.quranPlan)?item.quranPlan:undefined;
    const sourceDrink=item.beveragePlan;
    const beveragePlan:NoorBeveragePlanR294|undefined=kind==="Habit"&&isRecord(sourceDrink)&&
      Number.isInteger(sourceDrink.targetServings)&&Number(sourceDrink.targetServings)>=1&&Number(sourceDrink.targetServings)<=30&&
      (sourceDrink.servingMl===undefined||Number.isInteger(sourceDrink.servingMl)&&Number(sourceDrink.servingMl)>=1&&Number(sourceDrink.servingMl)<=2000)&&
      (sourceDrink.kind===undefined||["coffee","tea","other"].includes(String(sourceDrink.kind)))&&
      (sourceDrink.sleepTime===undefined||typeof sourceDrink.sleepTime==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(sourceDrink.sleepTime))
      ?{targetServings:sourceDrink.targetServings as number,...(sourceDrink.servingMl!==undefined?{servingMl:sourceDrink.servingMl as number}:{}),
       ...((sourceDrink.kind==="coffee"||sourceDrink.kind==="tea"||sourceDrink.kind==="other")?{kind:sourceDrink.kind}:{}),
       ...(typeof sourceDrink.sleepTime==="string"?{sleepTime:sourceDrink.sleepTime}:{})}:undefined;

    const rawCountdown=item.countdownPlan;
    const countdownPlan:NoorCountdownPlanR301|undefined=kind==="Task"&&isRecord(rawCountdown)&&
      ["task","event","appointment"].includes(String(rawCountdown.kind))&&
      validStatisticDate(rawCountdown.date)&&typeof rawCountdown.time==="string"&&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(rawCountdown.time)
      ?{kind:rawCountdown.kind as NoorCountdownPlanR301["kind"],date:rawCountdown.date,time:rawCountdown.time}:undefined;
    const reminderPlan=parseNoorReminderPlanR314(item.reminderPlan);
    result.push({ ...(typeof item.subcategory==="string"&&item.subcategory.trim()&&item.subcategory.length<=60?{subcategory:item.subcategory}:{}), ...(reminderPlan?{reminderPlan}:{}), weight:typeof item.weight==="number"&&item.weight>0?item.weight:1,...(typeof item.displayOrder==='number'&&Number.isSafeInteger(item.displayOrder)?{displayOrder:item.displayOrder}:{}),...(typeof item.timeOfDay==='string'?{timeOfDay:item.timeOfDay}:{}),...(quranPlan?{quranPlan}:{}),...(beveragePlan?{beveragePlan}:{}),...(countdownPlan?{countdownPlan}:{}),id, revisionId:stringValue(item.revisionId)??"", title, state, kind, category, scheduleKind, ...(scheduleKind==="OneTime"&&validStatisticDate(item.schedule.localDate)?{oneTimeDate:item.schedule.localDate}:{}), weekdays, startDate, endDate, importance, ...(measurement?{measurement}:{}), ...(sessionPlan?{sessionPlan}:{}), ...(taskGeneralNote!==undefined?{taskGeneralNote}:{}), ...(description!==undefined?{description}:{}), activityLog });
  }
  return result;
}

function periodInsight(value: unknown): PeriodInsight | null {
  if (!isRecord(value)) return null;
  const windowDays = integerValue(value.windowDays);
  const scheduled = integerValue(value.scheduled);
  const completed = integerValue(value.completed);
  const completionRate = finiteNumber(value.completionRate);
  const successfulDays = integerValue(value.successfulDays);
  return windowDays === null || scheduled === null || completed === null || completionRate === null || successfulDays === null
    ? null
    : { windowDays, scheduled, completed, completionRate, successfulDays };
}

function buildWorkspaceViewModel(workspace: unknown): WorkspaceViewModel | null {
  if (!isRecord(workspace)) return null;
  const definitions = definitionItems(workspace.definitions);
  const insights = isRecord(workspace.insights) ? workspace.insights : null;
  const periods = insights && isRecord(insights.periods) ? insights.periods : null;
  if (!definitions || !insights || !periods) return null;
  const week = periodInsight(periods.week);
  const month = periodInsight(periods.month);
  const quarter = periodInsight(periods.quarter);
  const year = periodInsight(periods.year);
  const currentStreakDays = integerValue(insights.currentStreakDays);
  const bestStreakDays = integerValue(insights.bestStreakDays);
  if (!week || !month || !quarter || !year || currentStreakDays === null || bestStreakDays === null) return null;
  let finance:FinanceLedger|null=null;
  if(workspace.finance===undefined)finance={userId:"",currency:"SAR",accounts:[],debts:[],entries:[],requests:[]};
  else if(isRecord(workspace.finance)&&workspace.finance.currency==="SAR"&&Array.isArray(workspace.finance.accounts)&&Array.isArray(workspace.finance.debts)&&Array.isArray(workspace.finance.entries)&&Array.isArray(workspace.finance.requests)){
    try{financeSummary(workspace.finance as unknown as FinanceLedger);finance=workspace.finance as unknown as FinanceLedger;}catch{finance=null;}
  }
  const stats=isRecord(workspace.statistics)?workspace.statistics:null;
  const fridayMosqueVisits=Array.isArray(workspace.fridayMosqueVisits)
    ?workspace.fridayMosqueVisits.filter((row):row is {localDate:string;hour:1|2|3|4|5}=>isRecord(row)
      &&typeof row.localDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(row.localDate)
      &&(row.hour===1||row.hour===2||row.hour===3||row.hour===4||row.hour===5))
    :[];
  const prayerHistoryR331=Array.isArray(workspace.prayerHistoryR331)?workspace.prayerHistoryR331.flatMap(row=>isRecord(row)&&validStatisticDate(row.date)&&Array.isArray(row.records)?[{date:row.date,records:row.records.filter(validPrayerRecordR331)}]:[]):[];
  const profileRaw=isRecord(workspace.profile)?workspace.profile:null;
  const profile=profileRaw&&typeof profileRaw.displayName==="string"&&profileRaw.displayName.trim()&&typeof profileRaw.updatedAt==="string"&&Number.isFinite(Date.parse(profileRaw.updatedAt))
    ?{displayName:profileRaw.displayName.trim(),avatarUrl:profileRaw.avatarUrl===null?null:typeof profileRaw.avatarUrl==="string"?profileRaw.avatarUrl:null,birthDate:profileRaw.birthDate===null?null:typeof profileRaw.birthDate==="string"&&validStatisticDate(profileRaw.birthDate)?profileRaw.birthDate:null,updatedAt:profileRaw.updatedAt}:null;
  const historicalEvents=Array.isArray(workspace.historicalEvents)?workspace.historicalEvents.flatMap<NonNullable<WorkspaceViewModel["historicalEvents"]>[number]>(row=>{
    if(!isRecord(row)||typeof row.id!=="string"||typeof row.userId!=="string"||(row.calendar!=="gregorian"&&row.calendar!=="hijri")||!Number.isInteger(row.month)||!Number.isInteger(row.day)||!(row.year===null||Number.isInteger(row.year))||typeof row.title!=="string"||typeof row.details!=="string"||typeof row.source!=="string"||typeof row.enabled!=="boolean"||typeof row.createdAt!=="string"||typeof row.updatedAt!=="string")return [];
    return [{id:row.id,userId:row.userId,calendar:row.calendar,year:row.year as number|null,month:row.month as number,day:row.day as number,title:row.title,details:row.details,source:row.source,enabled:row.enabled,createdAt:row.createdAt,updatedAt:row.updatedAt}];
  }):[];
  const notificationHistory=Array.isArray(workspace.notificationHistory)?workspace.notificationHistory.flatMap<NonNullable<WorkspaceViewModel["notificationHistory"]>[number]>(row=>{
    if(!isRecord(row)||typeof row.id!=="string"||typeof row.userId!=="string"||(row.kind!=="reminder"&&row.kind!=="appointment")||typeof row.title!=="string"||typeof row.targetId!=="string"||typeof row.scheduledFor!=="string"||typeof row.occurredAt!=="string"||!(row.readAt===null||typeof row.readAt==="string"))return [];
    return [{id:row.id,userId:row.userId,kind:row.kind,title:row.title,targetId:row.targetId,scheduledFor:row.scheduledFor,occurredAt:row.occurredAt,readAt:row.readAt as string|null}];
  }):[];
  return { profile, historicalEvents, notificationHistory, prayerScorePolicyR334:validPrayerScoreSnapshotR334(workspace.prayerScorePolicyR334)?workspace.prayerScorePolicyR334:null, prayerAchievementR334:parsePrayerStatisticDaysR334(workspace.prayerAchievementR334), prayerHistoryR331, fridayMosqueVisits, statistics:{currentDate:stats?stringValue(stats.currentDate):null,rows:parseStatisticRows(stats?.rows)},categories:Array.isArray(workspace.categories)?workspace.categories.filter((c):c is string=>typeof c==="string"): [...new Set([...COMMON_CATEGORIES,...definitions.map(d=>d.category)])], definitions, finance, currentStreakDays, bestStreakDays, periods: { week, month, quarter, year } };
}

function buildViewModel(today: unknown): TodayViewModel | null {
  if (!isRecord(today)) return null;
  const personalDay = isRecord(today.personalDay) ? today.personalDay : null;
  const boundary = personalDay && isRecord(personalDay.boundary) ? personalDay.boundary : null;
  const islamicContext = isRecord(today.islamicContext) ? today.islamicContext : null;
  const rawPrayerTimes = islamicContext && isRecord(islamicContext.prayerTimes) ? islamicContext.prayerTimes : null;
  // R234: the server already computes tomorrow's Fajr using the authenticated
  // account location, calculation method and date. Read that canonical value.
  // Never guess from today's Fajr or the optional next-prayer snapshot.
  const nextFajrRaw=rawPrayerTimes?stringValue(rawPrayerTimes.nextFajr):null;
  const nextFajrAt=nextFajrRaw&&Number.isFinite(Date.parse(nextFajrRaw))
    ?nextFajrRaw:null;
  const timeZone = boundary ? stringValue(boundary.timeZone) : null;
  if (!timeZone) return null;
  const locationRaw = isRecord(today.location) ? today.location : null;
  // Only render the authenticated account's coarse city projection and only
  // when it corresponds to the Personal Day timezone from the same response.
  const locationRevisionId=locationRaw
    && typeof locationRaw.revisionId==="string"
    && locationRaw.revisionId===boundary?.locationRevisionId
    ? locationRaw.revisionId : null;
  const location:HeaderLocation|null=locationRaw
    && typeof locationRaw.name==="string" && locationRaw.name.trim().length>0
    && locationRaw.name.length<=96
    && locationRaw.timeZone===timeZone
    && typeof locationRaw.latitude==="number" && Number.isFinite(locationRaw.latitude)
    && Math.abs(locationRaw.latitude)<=90
    && typeof locationRaw.longitude==="number" && Number.isFinite(locationRaw.longitude)
    && Math.abs(locationRaw.longitude)<=180
    ? {city:locationRaw.name.trim(),country:"",latitude:locationRaw.latitude,
       longitude:locationRaw.longitude} : null;
  const tasks = executionItems(today.tasks);
  const habits = executionItems(today.habits);
  if (!tasks || !habits) return null;
  const prayerDefinition = [["fajr","الفجر"],["sunrise","الشروق"],["dhuhr","الظهر"],["asr","العصر"],["maghrib","المغرب"],["isha","العشاء"]] as const;
  const prayerTimes = rawPrayerTimes
    ? prayerDefinition.flatMap(([key,label]) => {
        const at = stringValue(rawPrayerTimes[key]);
        return at ? [{ key, label, at }] : [];
      })
    : [];
  // R283: only trust the owner-scoped previous night supplied by the server.
  // Requiring its end to equal *today's* Fajr prevents a stale midnight snapshot
  // or manually changed timezone from inventing a new Islamic-night interval.
  const precedingRaw=isRecord(today.precedingNight)?today.precedingNight:null;
  const precedingMaghrib=precedingRaw?stringValue(precedingRaw.maghribAt):null;
  const precedingIsha=precedingRaw?stringValue(precedingRaw.ishaAt):null;
  const precedingFajr=precedingRaw?stringValue(precedingRaw.fajrAt):null;
  const todayFajr=prayerTimes.find(p=>p.key==="fajr")?.at;
  const precedingNight:R283PrecedingNight|null=precedingMaghrib&&precedingIsha&&precedingFajr
    && precedingFajr===todayFajr
    && r283CarriedNightWindow(Date.parse(precedingIsha),{
      maghribAt:precedingMaghrib,ishaAt:precedingIsha,fajrAt:precedingFajr,
    })!==null
    ? {maghribAt:precedingMaghrib,ishaAt:precedingIsha,fajrAt:precedingFajr}:null;
  const fridayRaw=isRecord(today.upcomingFriday)?today.upcomingFriday:null;
  const upcomingFriday:UpcomingFridaySchedule|null=fridayRaw&&validStatisticDate(fridayRaw.localDate)&&
    typeof fridayRaw.sunrise==="string"&&typeof fridayRaw.dhuhr==="string"&&
    typeof fridayRaw.city==="string"&&fridayRaw.city.trim()&&
    Number.isFinite(Date.parse(fridayRaw.sunrise))&&Number.isFinite(Date.parse(fridayRaw.dhuhr))&&
    civilLocalDate(Date.parse(fridayRaw.sunrise),timeZone)===fridayRaw.localDate&&
    civilLocalDate(Date.parse(fridayRaw.dhuhr),timeZone)===fridayRaw.localDate
    ?{localDate:fridayRaw.localDate,sunrise:fridayRaw.sunrise,dhuhr:fridayRaw.dhuhr,city:fridayRaw.city.trim()}:null;
  let nextPrayer: TodayViewModel["nextPrayer"] = null;
  if (isRecord(today.nextPrayer)) {
    const name = stringValue(today.nextPrayer.name);
    const at = stringValue(today.nextPrayer.at);
    if (name && at) nextPrayer = { name, at };
  }
  return {
    timeZone,
    localDate:boundary&&validStatisticDate(boundary.localDate)?boundary.localDate:null,
    personalDayState: personalDay ? stringValue(personalDay.state) ?? "Open" : "Open",
    nextPrayer,
    prayerTimes,
    nextFajrAt,
    precedingNight,
    upcomingFriday,
    location,
    locationRevisionId,
    tasks,
    habits,
  };
}

function arabicNumber(value: number): string {
  return new Intl.NumberFormat("en-US", { useGrouping: false }).format(value);
}

function datePart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find(part => part.type === type)?.value ?? "";
}

export function civilLocalDate(nowMs: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat(
    "en-CA-u-ca-gregory-nu-latn",
    { year: "numeric", month: "2-digit", day: "2-digit", timeZone },
  ).formatToParts(new Date(nowMs));
  return `${datePart(parts,"year")}-${datePart(parts,"month")}-${datePart(parts,"day")}`;
}

export function civilDateLabels(nowMs: number, timeZone: string): Readonly<{ gregorian: string; hijri: string }> {
  const date = new Date(nowMs);
  const gregorianParts = new Intl.DateTimeFormat(
    "ar-SA-u-ca-gregory-nu-latn",
    { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone },
  ).formatToParts(date);
  const hijriParts = new Intl.DateTimeFormat(
    "ar-SA-u-ca-islamic-umalqura-nu-latn",
    { day: "numeric", month: "long", year: "numeric", timeZone },
  ).formatToParts(date);
  return {
    gregorian: `${datePart(gregorianParts,"weekday")} ${datePart(gregorianParts,"day")} ${datePart(gregorianParts,"month")} ${datePart(gregorianParts,"year")}`.trim(),
    hijri: `${datePart(hijriParts,"day")} ${datePart(hijriParts,"month")} ${datePart(hijriParts,"year")} هـ`.trim(),
  };
}

function formatTime(instant: string, timeZone: string): string {
  const date = new Date(instant);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(date);
}

/** The night is Maghrib → trusted *following* Fajr, never today-Fajr + 24h.
 * A client time zone change, DST or missing server snapshot cannot create
 * an artificial prayer instant. The same authority drives the compact strip.
 */
export function nightMilestones(
  prayerTimes: readonly Readonly<{ key: string; label: string; at: string }>[],
  nextFajrAt?: string | null,
): Readonly<{ midnight: string; lastThird: string }> | null {
  const maghribMs = Date.parse(prayerTimes.find(prayer => prayer.key === "maghrib")?.at ?? "");
  const nextFajrMs = Date.parse(nextFajrAt ?? "");
  const nightDuration = nextFajrMs - maghribMs;
  if (!Number.isFinite(maghribMs) || !Number.isFinite(nextFajrMs)
      || !Number.isFinite(nightDuration) || nightDuration <= 0
      || nightDuration > 30 * 60 * 60 * 1000) return null;
  return {
    midnight: new Date(maghribMs + nightDuration / 2).toISOString(),
    lastThird: new Date(maghribMs + (nightDuration * 2) / 3).toISOString(),
  };
}
export function nightCountdownState(
  prayerTimes: readonly Readonly<{ key: string; label: string; at: string }>[],
  nowMs: number,
  nextFajrAt?: string | null,
  precedingNight?:R283PrecedingNight|null,
): Readonly<{ midnight: string; lastThird: string; endsAt:string; enabled: boolean; carriedOver:boolean }> | null {
  const carried=r283CarriedNightWindow(nowMs,precedingNight);
  if(carried&&precedingNight){
    const milestones=nightMilestones([
      {key:"maghrib",label:"المغرب",at:precedingNight.maghribAt},
    ],precedingNight.fajrAt);
    if(milestones)return {...milestones,endsAt:precedingNight.fajrAt,
      enabled:nowMs>=Date.parse(precedingNight.ishaAt),carriedOver:true};
  }
  const milestones=nightMilestones(prayerTimes,nextFajrAt);
  if(!milestones)return null;
  const maghribMs=Date.parse(prayerTimes.find(prayer=>prayer.key==="maghrib")?.at??"");
  const ishaMs=Date.parse(prayerTimes.find(prayer=>prayer.key==="isha")?.at??"");
  const nextFajrMs=Date.parse(nextFajrAt??"");
  const valid=[nowMs,maghribMs,ishaMs,nextFajrMs].every(Number.isFinite)
    && ishaMs>=maghribMs&&ishaMs<nextFajrMs;
  return {...milestones,endsAt:new Date(nextFajrMs).toISOString(),
    enabled:valid&&nowMs>=ishaMs&&nowMs<nextFajrMs,carriedOver:false};
}

// NOOR_COUNTDOWN_ROLLOVER_R81
export function liveNextPrayer(prayerTimes: readonly Readonly<{key:string;at:string}>[], snapshot: Readonly<{name:string;at:string}>|null, nowMs:number):Readonly<{key:string;at:string}>|null{
 const keys:Record<string,string>={Fajr:'fajr',Dhuhr:'dhuhr',Asr:'asr',Maghrib:'maghrib',Isha:'isha'};
 const candidates=prayerTimes.filter(p=>Object.values(keys).includes(p.key)).map(p=>({key:p.key,at:p.at}));
 if(snapshot&&keys[snapshot.name])candidates.push({key:keys[snapshot.name]!,at:snapshot.at});
 return candidates.filter(p=>Number.isFinite(Date.parse(p.at))&&Date.parse(p.at)>nowMs).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))[0]??null;
}

export function remainingPrayerSeconds(at: string, nowMs: number): number {
  const target = new Date(at).getTime();
  return Number.isFinite(target) ? Math.max(0, Math.ceil((target - nowMs) / 1000)) : 0;
}

function formatCountdown(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return `${arabicNumber(hours).padStart(2,"0")}:${arabicNumber(minutes).padStart(2,"0")}:${arabicNumber(remainingSeconds).padStart(2,"0")}`;
}

const HEADER_LOCATIONS: Readonly<Record<string, HeaderLocation>> = {
  "Asia/Riyadh": { city:"الرياض", country:"السعودية", latitude:24.7136, longitude:46.6753 },
  "Africa/Cairo": { city:"القاهرة", country:"مصر", latitude:30.0444, longitude:31.2357 },
};

export function headerLocationForTimeZone(timeZone: string): HeaderLocation {
  return HEADER_LOCATIONS[timeZone] ?? {
    city: timeZone.split("/").at(-1)?.replaceAll("_"," ") ?? timeZone,
    country: "",
    latitude: Number.NaN,
    longitude: Number.NaN,
  };
}

export function formatLiveClock(nowMs: number, timeZone: string): string {
  return new Intl.DateTimeFormat(
    "ar-SA-u-nu-latn",
    { hour:"numeric", minute:"2-digit", second:"2-digit", hour12:true, timeZone },
  ).format(new Date(nowMs));
}


export function personalGreeting(nowMs: number, timeZone: string, times:readonly {key:string;at:string}[]=[], afterSunrise=20, beforeDhuhr=15): string {
  const instant=(key:string)=>Date.parse(times.find(prayer=>prayer.key===key)?.at??"");
  const fajr=instant("fajr"),asr=instant("asr"),isha=instant("isha");
  const morningEnd=r232DailyWindows(times,undefined,afterSunrise,beforeDhuhr).duha?.endMs;
  if(morningEnd!==undefined&&fajr<morningEnd&&morningEnd<asr&&asr<isha){
    if(nowMs<fajr||nowMs>=isha)return "طابت ليلتك";
    if(nowMs<morningEnd)return "صباح الخير";
    return nowMs<asr?"طاب يومك":"مساء الخير";
  }
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(nowMs));
  if (hour < 5 || hour >= 21) return "طابت ليلتك";
  if (hour < 12) return "صباح الخير";
  if (hour < 17) return "طاب يومك";
  return "مساء الخير";
}

function completedCount(items: readonly ExecutionItem[]): number {
  return items.filter(item => item.status === "Completed").length;
}

function InsightCard({ label, insight }: { label: string; insight: PeriodInsight }): ReactElement {
  return <div className="np-insight"><div className="np-insight-label">{label}</div><div className="np-insight-rate">{arabicNumber(insight.completionRate)}٪</div><div className="np-insight-copy">{arabicNumber(insight.completed)} من {arabicNumber(insight.scheduled)} · {arabicNumber(insight.successfulDays)} أيام ناجحة</div></div>;
}

function scheduleLabel(definition: DefinitionItem): string {
  if (definition.scheduleKind === "OneTime") return `مرة واحدة · ${definition.startDate}`;
  if (definition.scheduleKind === "Daily") return `يوميًا · من ${definition.startDate}${definition.endDate ? ` إلى ${definition.endDate}` : ""}`;
  const labels = definition.weekdays.map(day => WEEKDAYS.find(([id]) => id === day)?.[1]).filter(Boolean).join("، ");
  return `${labels} · من ${definition.startDate}${definition.endDate ? ` إلى ${definition.endDate}` : ""}`;
}

function GregorianDateInput({id,name,label,defaultValue="",required=false,max,onValueChange}:{id:string;name:string;label:string;defaultValue?:string;required?:boolean;max?:string;onValueChange?:(value:string)=>void}):ReactElement{
 const initial=/^\d{4}-\d{2}-\d{2}$/.test(defaultValue)?defaultValue.split('-'):['','',''];
 const [parts,setParts]=useState({year:initial[0]??'',month:initial[1]??'',day:initial[2]??''});const first=useRef<HTMLSelectElement>(null);
 const countDays=(year:string,month:string)=>{if(!year||!month)return 31;const date=new Date(0);date.setUTCFullYear(Number(year),Number(month),0);return date.getUTCDate();};
 const change=(key:'day'|'month'|'year',value:string)=>setParts(old=>{const next={...old,[key]:value};if(next.day&&Number(next.day)>countDays(next.year,next.month))next.day=String(countDays(next.year,next.month)).padStart(2,'0');return next;});
 const all=!!(parts.year&&parts.month&&parts.day),any=!!(parts.year||parts.month||parts.day);const value=all?`${parts.year}-${parts.month}-${parts.day}`:'';
 const error=any&&!all?'أكمل اليوم والشهر والسنة.':max&&value>max?'اختر تاريخًا لا يتجاوز الحد المسموح.':'';
 useEffect(()=>{first.current?.setCustomValidity(error);},[error]);
 useEffect(()=>{onValueChange?.(value);},[value,onValueChange]);
 const yearNow=new Date().getFullYear(),years=[...new Set([...Array.from({length:101},(_,i)=>yearNow-i),...Array.from({length:20},(_,i)=>yearNow+i+1),...(parts.year?[Number(parts.year)]:[])])];
 const months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 return <fieldset className="np-field np-gregorian-date"><legend id={`${id}-label`} className="np-label">{label}{required?' *':''}</legend><div className="np-gregorian-parts" role="group" aria-labelledby={`${id}-label`}>
 <select ref={first} aria-label={`${label}: اليوم الميلادي`} required={required} value={parts.day} onChange={e=>change('day',e.currentTarget.value)}><option value="">اليوم</option>{Array.from({length:countDays(parts.year,parts.month)},(_,i)=>String(i+1).padStart(2,'0')).map(day=><option value={day} key={day}>{day}</option>)}</select>
 <select aria-label={`${label}: الشهر الميلادي`} required={required} value={parts.month} onChange={e=>change('month',e.currentTarget.value)}><option value="">الشهر الميلادي</option>{months.map((month,i)=><option value={String(i+1).padStart(2,'0')} key={month}>{month}</option>)}</select>
 <select aria-label={`${label}: السنة الميلادية`} required={required} value={parts.year} onChange={e=>change('year',e.currentTarget.value)}><option value="">السنة</option>{years.map(year=><option value={String(year)} key={year}>{String(year)}</option>)}</select></div>
 <input id={id} name={name} type="hidden" value={value} required={required} readOnly/><small className="np-gregorian-hint">{error||'التاريخ الميلادي'}{value?<bdi dir="ltr"> · {value}</bdi>:null}</small>
 {!required&&any?<button type="button" className="np-date-clear" onClick={()=>setParts({day:'',month:'',year:''})}>مسح التاريخ</button>:null}</fieldset>;
}

function PermanentDeleteDialog({title,busy,onClose,onDelete}:{title:string;busy:boolean;onClose:()=>void;onDelete:()=>Promise<boolean>}):ReactElement{
 const [viewport,setViewport]=useState(()=>({height:window.visualViewport?.height??window.innerHeight,top:window.visualViewport?.offsetTop??0}));
 useEffect(()=>{const update=()=>setViewport({height:window.visualViewport?.height??window.innerHeight,top:window.visualViewport?.offsetTop??0});const visual=window.visualViewport;visual?.addEventListener('resize',update);visual?.addEventListener('scroll',update);window.addEventListener('resize',update);return()=>{visual?.removeEventListener('resize',update);visual?.removeEventListener('scroll',update);window.removeEventListener('resize',update);};},[]);
 const [phrase,setPhrase]=useState(''),[error,setError]=useState('');const panel=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
 useEffect(()=>{const opener=document.activeElement as HTMLElement|null;const previous=document.body.style.overflow;document.body.style.overflow='hidden';input.current?.focus();return()=>{document.body.style.overflow=previous;if(opener?.isConnected)opener.focus();};},[]);
 const confirm=async(e:FormEvent)=>{e.preventDefault();if(busy||phrase.trim()!=='حذف')return;setError('');if(!await onDelete())setError('تعذر تأكيد الحذف. العنصر لم يُزل من هذه الشاشة؛ يمكنك إعادة المحاولة.');};
 return createPortal(<div className="np-delete-backdrop" style={{top:viewport.top,height:viewport.height,bottom:'auto'}} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}><div className="np-delete-dialog" style={{maxHeight:Math.max(0,viewport.height-32)}} role="alertdialog" aria-modal="true" aria-labelledby="np-delete-title" aria-describedby="np-delete-warning" ref={panel} onKeyDown={e=>{if(e.key==='Escape'&&!busy){e.preventDefault();onClose();}if(e.key==='Tab'){const nodes=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')??[]);const first=nodes[0],last=nodes.at(-1);if(!first){e.preventDefault();return;}if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}}>
 <header><h2 id="np-delete-title">حذف نهائي</h2><button type="button" aria-label="إغلاق تأكيد الحذف" disabled={busy} onClick={onClose}>×</button></header>
 <form onSubmit={e=>{void confirm(e);}}><div className="np-delete-body"><strong>{title}</strong><p id="np-delete-warning">سيُحذف العنصر وكل تنفيذاته وسجلاته المرتبطة نهائيًا، وسيتغير سجل الإنجاز والإحصاءات. لا يمكن التراجع من المنصة.</p><label htmlFor="np-delete-phrase">اكتب «حذف» للتأكيد</label><input ref={input} id="np-delete-phrase" autoComplete="off" value={phrase} disabled={busy} onChange={e=>setPhrase(e.currentTarget.value)} onInput={e=>setPhrase(e.currentTarget.value)}/>{error?<p role="alert">{error}</p>:null}</div><footer><button className="cancel" type="button" disabled={busy} onClick={onClose}>إلغاء</button><button className="confirm" type="submit" disabled={busy||phrase.trim()!=='حذف'}>{busy?'جارٍ الحذف…':'تأكيد الحذف النهائي'}</button></footer></form>
 </div></div>,document.body);
}


/** Explicit Quran habit names get a plan proposal, never mutate existing owner data without Save. */
export function isQuarterHabitR293(title:string):boolean{
 const clean=title.normalize("NFKC").replace(/[\u064b-\u065f\u0670\u0640]/g,"").trim();
 return /^(?:الورد اليومي|ورد يومي|الورد|ورد|التسميع|تسميع|المراجعة|مراجعة)$/u.test(clean);
}
type DefinitionTextDraft = {title?:string;description?:string;subcategory?:string};
const DefinitionDrafts = createContext<Map<string,DefinitionTextDraft>|null>(null);

export function DefinitionForm({busy,onCommand,onSavingChange,defaultStartDate,defaultKind="Habit",defaultCountdownKind="none",initial,categories=COMMON_CATEGORIES}:{busy:boolean;onCommand:(command:NoorPersonalCommandInput)=>Promise<boolean>;onSavingChange?:(saving:boolean)=>void;defaultStartDate:string;defaultKind?:"Habit"|"Task";defaultCountdownKind?:"none"|"task"|"event"|"appointment";initial?:DefinitionItem;categories?:readonly string[]}):ReactElement {
 const drafts=useContext(DefinitionDrafts);
 const draftKey=initial?'edit:'+initial.id:'create:'+defaultKind+':'+defaultCountdownKind;
 const draft=drafts?.get(draftKey);
 const rememberText=(field:keyof DefinitionTextDraft,value:string)=>{
  if(drafts)drafts.set(draftKey,{...drafts.get(draftKey),[field]:value});
 };
 const [scheduleKind,setScheduleKind]=useState<"OneTime"|"Daily"|"Weekdays">(initial?.scheduleKind??"Daily");
 const [plannerStartDate,setPlannerStartDate]=useState(initial?.startDate??defaultStartDate),[plannerEndDate,setPlannerEndDate]=useState(initial?.endDate??"");
 const [sessionEnabled,setSessionEnabled]=useState(!!initial?.sessionPlan);
 const [sessionDistribution,setSessionDistribution]=useState<"equal"|"custom">(initial?.sessionPlan?.distribution??"custom");
 const [sessionDrafts,setSessionDrafts]=useState<NoorTaskSessionDraft[]>(()=>initial?.sessionPlan?.sessions.map(s=>({id:s.id,title:s.title,objective:s.objective,target:s.target,rangeStart:s.rangeStart,rangeEnd:s.rangeEnd,scheduledDate:s.scheduledDate??null}))??[]);
 const [quranEnabled,setQuranEnabled]=useState(!!initial?.quranPlan||!!(initial?.kind==="Habit"&&isQuarterHabitR293(initial.title)));
 const quranOptInTouched=useRef(false);
 const quranAnchorTouched=useRef(!!initial?.quranPlan);
 const [quranAnchorDate,setQuranAnchorDate]=useState(initial?.quranPlan?.anchorDate??initial?.startDate??defaultStartDate);
 const [beverageTarget,setBeverageTarget]=useState(String(initial?.beveragePlan?.targetServings??1));
 const [beverageMl,setBeverageMl]=useState(initial?.beveragePlan?.servingMl?String(initial.beveragePlan.servingMl):"");
 const [quranFirstQuarter,setQuranFirstQuarter]=useState(initial?.quranPlan?.firstQuarter??1);
 const [quranRepeatOccurrences,setQuranRepeatOccurrences]=useState(initial?.quranPlan?.repeatOccurrences??1);
 const [taskTarget,setTaskTarget]=useState(initial?.measurement?.target?.toString()??"");
 const [taskUnit,setTaskUnit]=useState(initial?.measurement?.unit??"صفحة");
 const [selectedKind,setSelectedKind]=useState(initial?.kind??defaultKind);
 const [countdownKind,setCountdownKind]=useState<"none"|"task"|"event"|"appointment">(initial?.countdownPlan?.kind??(initial?"none":defaultCountdownKind));
 const [countdownDate,setCountdownDate]=useState(initial?.countdownPlan?.date??initial?.endDate??initial?.startDate??defaultStartDate);
 const [countdownTime,setCountdownTime]=useState(initial?.countdownPlan?.time??"09:00");
 const isCountdownEvent=selectedKind==="Task"&&(countdownKind==="event"||countdownKind==="appointment");
 const [duration,setDuration]=useState(initial?.endDate||initial?.scheduleKind==="OneTime"?"limited":"continuous");
 const [days,setDays]=useState<readonly number[]>(initial?.weekdays??[]);
 const [error,setError]=useState("");
 const definitionSaveLock=useRef(false);
 const categoryAddLock=useRef(false);
 const [selectedCategory,setSelectedCategory]=useState(initial?.category??categories[0]??"");
 const [registeredCategory,setRegisteredCategory]=useState<string|null>(null);
 const [showCategoryAdd,setShowCategoryAdd]=useState(false);
 const [newCategory,setNewCategory]=useState("");
 const [categoryError,setCategoryError]=useState("");
 const categoryChoices=noorCategoryOptions(categories,registeredCategory??initial?.category);
 const automatic=selectedKind==="Task"&&!initial&&!isCountdownEvent&&!sessionEnabled&&!!taskTarget;
 const automaticDates=useMemo(()=>{
  if(!automatic)return {schedule:[],error:""};
  try{
   return {schedule:automaticTaskSessionSchedule({
    start:plannerStartDate,end:scheduleKind==="OneTime"?plannerStartDate:plannerEndDate,
    weekdays:scheduleKind==="Weekdays"?days:[0,1,2,3,4,5,6],total:Number(taskTarget),unit:taskUnit,
   }),error:""};
  }catch(error){
   return {schedule:[],error:error instanceof Error&&error.message!=="INVALID_SPLIT"?error.message:"الكمية أقل من عدد الجلسات؛ قلّل الأيام أو زد الكمية."};
  }
 },[automatic,plannerStartDate,plannerEndDate,scheduleKind,days,taskTarget,taskUnit]);
 const addCategory=async()=>{
  if(busy||categoryAddLock.current||definitionSaveLock.current)return;
  const proposal=noorProposeCategory(newCategory,categoryChoices);
  if(proposal.kind==="invalid"){setCategoryError(proposal.message);return;}
  if(proposal.kind==="existing"){
   setSelectedCategory(proposal.value);setShowCategoryAdd(false);setCategoryError("");return;
  }
  categoryAddLock.current=true;setCategoryError("");
  let ok=false;
  try{ok=await onCommand({type:"manage-category",action:"add",name:proposal.value,previousName:null});}
  catch{ok=false;}
  finally{categoryAddLock.current=false;}
  if(ok){setRegisteredCategory(proposal.value);setSelectedCategory(proposal.value);setShowCategoryAdd(false);setNewCategory("");}
  else setCategoryError("تعذر إضافة التصنيف؛ تحقق من الاتصال أو جرّب اسمًا آخر.");
 };
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy||definitionSaveLock.current)return;const data=new FormData(event.currentTarget),text=(key:string)=>String(data.get(key)??"").trim();
  if(!isCountdownEvent&&scheduleKind==="Weekdays"&&!days.length){setError("اختر يومًا واحدًا على الأقل.");return;}
  if(selectedKind==="Task"&&countdownKind!=="none"&&
    (!validStatisticDate(countdownDate)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(countdownTime))){
    setError("اختر تاريخًا ووقتًا صحيحين للعد التنازلي.");return;
  }
  if(selectedKind==="Task"&&countdownKind==="task"&&
    (countdownDate<text("startDate")||(text("endDate")&&countdownDate>text("endDate")))){
    setError("موعد إنجاز المهمة يجب أن يكون داخل تاريخ بداية المهمة ونهايتها.");return;
  }
  if(isCountdownEvent&&initial&&(initial.activityLog.length>0||initial.measurement||initial.sessionPlan)){
    setError("لا يمكن تحويل مهمة لها تقدم أو جلسات إلى موعد معلوماتي. أنشئ موعدًا جديدًا للحفاظ على الإنجازات.");return;
  }
  if(!noorExistingCategory(selectedCategory,categoryChoices)){setError("اختر تصنيفًا مسجلًا أو أضف تصنيفًا جديدًا أولًا.");return;}
  if(showCategoryAdd){setError("أكمل إضافة التصنيف أو ألغِ إضافة التصنيف قبل حفظ العنصر.");return;}
  const endDate=isCountdownEvent?null:selectedKind==="Habit"&&duration==="continuous"?null:text("endDate")||null;
  const eventScheduleKind=isCountdownEvent?"OneTime":scheduleKind;
  const startDate=isCountdownEvent?countdownDate:text("startDate");
  const countdownPlan=selectedKind==="Task"&&countdownKind!=="none"?
    {kind:countdownKind,date:countdownDate,time:countdownTime}:null;
  if(automatic&&!automaticDates.schedule.length){setError(automaticDates.error||"راجع توزيع الجلسات.");return;}
  const automaticDrafts=automatic?createAutomaticTaskSessionDrafts(automaticDates.schedule,taskUnit):null;
  const fields={weight:Number(text("weight")||initial?.weight||1),...(selectedKind==="Habit"&&text("timeOfDay")?{timeOfDay:text("timeOfDay")}:{}),...(selectedKind==="Habit"&&(quranEnabled||initial?.quranPlan)?{quranPlan:quranEnabled?{anchorDate:quranAnchorDate,firstQuarter:quranFirstQuarter,repeatOccurrences:quranRepeatOccurrences}:null}:{}),kind:selectedKind,title:text("title"),category:selectedCategory,...(selectedKind==="Task"?{subcategory:text("subcategory")}:{}),description:text("description"),...(initial?.beveragePlan&&selectedKind==="Habit"?{beveragePlan:{targetServings:Number(beverageTarget),...(beverageMl?{servingMl:Number(beverageMl)}:{}),...(initial.beveragePlan.kind?{kind:initial.beveragePlan.kind}:{}),...(initial.beveragePlan.sleepTime?{sleepTime:initial.beveragePlan.sleepTime}:{})}}:{}),startDate,endDate,scheduleKind:eventScheduleKind,weekdays:isCountdownEvent?[]:scheduleKind==="Weekdays"?days:[],...(selectedKind==="Task"&&(countdownPlan||initial?.countdownPlan)?{countdownPlan}:{}),importance:text("importance") as "Essential"|"Important"|"Supporting"|"Optional",...(selectedKind==="Task"&&!isCountdownEvent&&text("progressTarget")?{measurement:{target:Number(text("progressTarget")),unit:text("progressUnit")}}:{}),...(selectedKind==="Task"&&!isCountdownEvent&&(automaticDrafts||sessionEnabled||initial?.sessionPlan)?{sessionPlan:automaticDrafts?{distribution:"equal" as const,sessions:automaticDrafts}:sessionEnabled?{distribution:sessionDistribution,sessions:sessionDrafts}:null}:{})};
  setError("");definitionSaveLock.current=true;onSavingChange?.(true);
  let ok=false;
  try{ok=await onCommand(initial?{...fields,type:"update-definition",definitionId:initial.id,expectedRevisionId:initial.revisionId}:{...fields,type:"create-definition"});}
  catch{ok=false;}
  finally{definitionSaveLock.current=false;onSavingChange?.(false);}
  if(ok)drafts?.delete(draftKey);
  if(!ok)setError("تعذر تأكيد الحفظ. بياناتك محفوظة هنا؛ ربما عُدّل العنصر من جهاز آخر. أعد تحميله قبل المحاولة مجددًا.");
 };
 return <form id="np-definition-edit-form" className={selectedKind==="Task"&&!isCountdownEvent?"np-form np-task-create-form":"np-form"} onSubmit={e=>{void submit(e);}}>
  <div className="np-field"><label className="np-label" htmlFor="definition-kind">النوع *</label><select className="np-select" id="definition-kind" name="kind" disabled={!!initial||busy} value={selectedKind==="Task"&&countdownKind==="appointment"?"appointment":selectedKind} onChange={e=>{
    const kind=e.currentTarget.value;
    setSelectedKind(kind==="Habit"?"Habit":"Task");
    if(kind==="appointment"){
      setCountdownKind("appointment");
      setCountdownDate(plannerEndDate||plannerStartDate);
      setSessionEnabled(false);
    }else if(countdownKind==="appointment")setCountdownKind("none");
  }}><option value="Task">مهمة</option><option value="Habit">عادة</option><option value="appointment">موعد</option></select></div>
  <div className="np-field"><label className="np-label" htmlFor="definition-title">{isCountdownEvent&&countdownKind==="appointment"?"اسم الموعد":"الاسم"} *</label><input className="np-input" id="definition-title" name="title" maxLength={120} required defaultValue={draft?.title??initial?.title} onChange={e=>{rememberText("title",e.currentTarget.value);if(!quranOptInTouched.current&&selectedKind==="Habit"&&isQuarterHabitR293(e.currentTarget.value))setQuranEnabled(true);}}/></div>
  {selectedKind==="Task"?<details className="np-field full np-task-form-details"><summary>؟ الوصف</summary><label className="np-label" htmlFor="definition-description-r293">الوصف (اختياري)</label><textarea dir="rtl" id="definition-description-r293" name="description" className="np-input" rows={3} maxLength={2000} defaultValue={draft?.description??initial?.description??""} onChange={e=>rememberText("description",e.currentTarget.value)}/></details>:<div className="np-field full"><label className="np-label" htmlFor="definition-description-r293">الوصف (اختياري) — يظهر عند علامة الاستفهام</label><textarea dir="rtl" id="definition-description-r293" name="description" className="np-input" rows={3} maxLength={2000} defaultValue={draft?.description??initial?.description??""} onChange={e=>rememberText("description",e.currentTarget.value)} placeholder="أضف تعليمات تنفيذ العادة أو تفاصيل المهمة…"/></div>}
  <div className="np-field" data-testid="definition-category-guard-r163"><label className="np-label" htmlFor="definition-category">{selectedKind==="Task"?"التصنيف الأساسي":"التصنيف"} *</label><select className="np-select" id="definition-category" name="category" required disabled={busy} value={selectedCategory} onChange={event=>{setSelectedCategory(event.currentTarget.value);setError("");}}><option value="" disabled>اختر تصنيفًا موجودًا</option>{categoryChoices.map(category=><option value={category} key={category}>{category}</option>)}</select><button className="np-category-add-trigger-r163" type="button" aria-expanded={showCategoryAdd} disabled={busy} onClick={()=>{setShowCategoryAdd(value=>!value);setNewCategory("");setCategoryError("");setError("");}}>+ تصنيف جديد</button>{showCategoryAdd?<div className="np-category-proposal-r163"><label className="np-label" htmlFor="definition-new-category">اسم التصنيف الجديد</label><input id="definition-new-category" className="np-input" maxLength={60} value={newCategory} onInput={event=>{setNewCategory(event.currentTarget.value);setCategoryError("");}} onChange={event=>{setNewCategory(event.currentTarget.value);setCategoryError("");}} placeholder="مثال: تنمية المهارات"/><div className="np-category-proposal-actions-r163"><button type="button" disabled={busy} onClick={()=>{void addCategory();}}>إضافة وتحديد التصنيف</button><button type="button" disabled={busy} onClick={()=>{setShowCategoryAdd(false);setCategoryError("");}}>إلغاء</button></div>{categoryError?<p role="alert" className="np-action-error">{categoryError}</p>:null}</div>:null}</div>
  {selectedKind==="Task"&&!isCountdownEvent?<div className="np-field"><label className="np-label" htmlFor="definition-subcategory">التصنيف الفرعي (اختياري)</label><input className="np-input" id="definition-subcategory" name="subcategory" maxLength={60} defaultValue={draft?.subcategory??initial?.subcategory??""} onChange={e=>rememberText("subcategory",e.currentTarget.value)} placeholder="مثال: تطوير الذات"/></div>:null}
  {selectedKind==="Task"?<details className="np-countdown-form-r301 np-field full np-task-form-details" data-testid="r301-countdown-editor" open={isCountdownEvent||undefined}><summary>؟ موعد أو عد تنازلي</summary>
    <label className="np-label" htmlFor="r301-countdown-kind">العد التنازلي / نوع الموعد</label>
    <select id="r301-countdown-kind" className="np-select" data-testid="r301-countdown-kind"
      value={countdownKind} disabled={busy} onChange={e=>{
        const kind=e.currentTarget.value as typeof countdownKind;
        setCountdownKind(kind);
        if(kind==="event"||kind==="appointment"){setCountdownDate(plannerEndDate||plannerStartDate);setSessionEnabled(false);}
      }}>
      <option value="none">مهمة بدون عد تنازلي</option>
      <option value="task">مهمة بموعد إنجاز محدد</option>
      <option value="event">حدث مرتقب (معلوماتي)</option>
      <option value="appointment">موعد مرتقب (معلوماتي)</option>
    </select>
    {countdownKind!=="none"?<div className="np-countdown-fields-r301">
      <label>تاريخ {isCountdownEvent?"الموعد / الحدث":"الموعد المستهدف"}
        <input type="date" data-testid="r301-countdown-date" value={countdownDate} required disabled={busy} onChange={e=>setCountdownDate(e.currentTarget.value)}/></label>
      <label>الساعة
        <input type="time" data-testid="r301-countdown-time" value={countdownTime} required disabled={busy} onChange={e=>setCountdownTime(e.currentTarget.value)}/></label>
    </div>:null}
   </details>:null}
  {selectedKind==='Habit'?<div className="np-field"><div className="noor-r384-field-head"><label className="np-label" htmlFor="definition-time">موعد تنفيذ العادة (اختياري)</label><NoorContextHelp label="مساعدة: مناسب للأدوية والمكملات.">مناسب للأدوية والمكملات. موعد للعرض والتنظيم؛ لا يرسل تنبيهًا حاليًا.</NoorContextHelp></div><input className="np-input" id="definition-time" name="timeOfDay" type="time" defaultValue={initial?.timeOfDay}/></div>:null}
  {initial?.beveragePlan&&selectedKind==="Habit"?<div className="np-field full" data-testid="r294-definition-drink-settings"><strong>عداد المشروب اليومي<NoorContextHelp label="مساعدة: يُسجل كل كوب">يُسجل كل كوب في تاريخ يومه، ويكتمل المستهدف تلقائيًا.</NoorContextHelp></strong><label>عدد المرات اليومي<input type="number" min="1" max="30" required value={beverageTarget} onChange={e=>setBeverageTarget(e.currentTarget.value)}/></label><label>حجم الحصة بالملليلتر (اختياري)<input type="number" min="1" max="2000" value={beverageMl} onChange={e=>setBeverageMl(e.currentTarget.value)}/></label></div>:null}
  {selectedKind==="Habit"&&!initial?.beveragePlan?<div className="np-field full np-quran-plan-r289" data-testid="r289-quran-plan-editor">
    <label><input type="checkbox" checked={quranEnabled} disabled={busy} onChange={e=>{quranOptInTouched.current=true;setQuranEnabled(e.currentTarget.checked);}}/> ورد قرآني متتابع: ربع حزب كل يوم استحقاق (للورد والتسميع والمراجعة)</label>
    {quranEnabled?<div className="np-quran-plan-fields-r289">
      <label>تاريخ أول ربع (يبدأ افتراضيًا من بداية استعمال العادة)<input type="date" required value={quranAnchorDate} onChange={e=>{quranAnchorTouched.current=true;setQuranAnchorDate(e.currentTarget.value);}} data-testid="r289-quran-anchor-date"/></label>
      <label>أول ربع في الورد<select disabled={busy} value={quranFirstQuarter} onChange={e=>setQuranFirstQuarter(Number(e.currentTarget.value))} data-testid="r289-first-quarter">{Array.from({length:240},(_,i)=>i+1).map(n=><option value={n} key={n}>{n}. {quranQuarterR289(n)?.surahName}، آية {quranQuarterR289(n)?.ayah}</option>)}</select></label>
      <label>عدد مرات تكرار الربع قبل الانتقال للتالي<input type="number" disabled={busy} min="1" max="30" step="1" value={quranRepeatOccurrences} onChange={e=>setQuranRepeatOccurrences(Number(e.currentTarget.value))} data-testid="r289-repeat-quarter"/></label>
      <p>بداية الربع: {quranQuarterR289(quranFirstQuarter)?.opening??"غير متاحة"}. كل يوم مستحق ينتقل إلى الربع التالي، مع الالتفاف بعد الربع 240. تُحفظ خطة مستقلة لكل من الورد والتسميع والمراجعة؛ ويمكن تعديل تاريخ الانطلاق وأول ربع دون مساس بالتنفيذات القديمة.</p>
    </div>:null}
   </div>:null}
  <details className="np-field np-task-form-details"><summary>؟ الأهمية</summary><label className="np-label" htmlFor="definition-importance">الأهمية *</label><select className="np-select" id="definition-importance" name="importance" defaultValue={initial?.importance??"Supporting"}><option value="Essential">أساسي</option><option value="Important">مهم</option><option value="Supporting">داعم</option><option value="Optional">اختياري</option></select></details>
  {selectedKind==="Habit"?<div className="np-field full"><label className="np-label" htmlFor="definition-duration">مدة العادة</label><select className="np-select" id="definition-duration" value={duration} onChange={e=>{setDuration(e.currentTarget.value);if(e.currentTarget.value==="continuous"&&scheduleKind==="OneTime")setScheduleKind("Daily");}}><option value="continuous">مستمرة — بدون نهاية</option><option value="limited">محددة — بداية ونهاية</option></select><NoorContextHelp label="مساعدة: العادة المستمرة تتكرر">العادة المستمرة تتكرر وفق جدولها، ويُسجّل إتمامها وملاحظاتها لكل يوم على حدة.</NoorContextHelp></div>:null}
  {!isCountdownEvent?<GregorianDateInput id="definition-start" name="startDate" label="تاريخ البداية الميلادي" required defaultValue={initial?.startDate??defaultStartDate} onValueChange={date=>{setPlannerStartDate(date);if(!quranAnchorTouched.current&&date)setQuranAnchorDate(date);}}/>:<div className="np-field"><span className="np-label">تاريخ الحدث<NoorContextHelp label="مساعدة: يُستخدم التاريخ المختار أعلاه">يُستخدم التاريخ المختار أعلاه، دون إنشاء مهمة يومية.</NoorContextHelp></span></div>}
  {!isCountdownEvent&&(selectedKind==="Task"||duration==="limited")?<GregorianDateInput id="definition-end" name="endDate" label={selectedKind==="Task"?"نهاية المدة":"تاريخ النهاية الميلادي"} required={selectedKind==="Habit"||(automatic&&scheduleKind!=="OneTime")} defaultValue={initial?.endDate??""} onValueChange={setPlannerEndDate}/>:<div className="np-field"><span className="np-label">النهاية<NoorContextHelp>{isCountdownEvent?"موعد واحد في التاريخ والساعة المحددين.":"مستمرة حتى توقفها أو تغيّر مدتها."}</NoorContextHelp></span></div>}
  {!isCountdownEvent?<div className="np-field full"><label className="np-label" htmlFor="definition-repeat">التكرار *</label><select className="np-select" id="definition-repeat" name="scheduleKind" disabled={!!initial?.beveragePlan} value={scheduleKind} onChange={e=>setScheduleKind(e.currentTarget.value as typeof scheduleKind)}><option value="Daily">يوميًا — 7 أيام في الأسبوع</option><option value="Weekdays">أيام محددة من الأسبوع</option><option value="OneTime" disabled={selectedKind==="Habit"&&duration==="continuous"}>مرة واحدة</option></select></div>:null}
  {!isCountdownEvent&&scheduleKind==="Weekdays"?<div className="np-field full"><span className="np-label">أيام التكرار: {days.length} من 7 *</span><div className="np-weekdays">{WEEKDAYS.map(([value,label])=><label className="np-weekday" key={value}><input type="checkbox" name="weekday" value={value} checked={days.includes(value)} onChange={e=>setDays(e.currentTarget.checked?[...days,value].sort():days.filter(d=>d!==value))}/>{label}</label>)}</div></div>:null}
  {selectedKind==="Task"&&!isCountdownEvent?<><div className="np-field"><label className="np-label" htmlFor="progress-target">الكمية الإجمالية (اختياري)</label><input className="np-input" id="progress-target" name="progressTarget" type="number" min="0.000001" max="1000000000" step="0.000001" value={taskTarget} onInput={e=>setTaskTarget(e.currentTarget.value)} onChange={e=>setTaskTarget(e.currentTarget.value)}/></div><div className="np-field"><label className="np-label" htmlFor="progress-unit">وحدة الإنجاز</label><input className="np-input" id="progress-unit" name="progressUnit" maxLength={30} value={taskUnit} onChange={e=>setTaskUnit(e.currentTarget.value)}/></div>{automatic?<div className="np-field full np-task-plan-preview"><strong>{automaticDates.schedule.length?automaticDates.schedule.length+" جلسة موزعة تلقائيًا":"التوزيع التلقائي"}</strong>{automaticDates.schedule.length?<ol>{automaticDates.schedule.slice(0,5).map(({date,amount})=><li key={date}><time dir="ltr" dateTime={date}>{date}</time> · {amount} {taskUnit}</li>)}</ol>:null}{automaticDates.schedule.length>5?<small>+ {automaticDates.schedule.length-5} جلسة</small>:null}{automaticDates.error?<small>{automaticDates.error}</small>:null}<NoorContextHelp label="مساعدة: جلسة واحدة في كل يوم مختار">جلسة واحدة في كل يوم مختار داخل المدة. تُوزّع الكمية بالتساوي قدر الإمكان، وتظل الصفحات أعدادًا صحيحة.</NoorContextHelp></div>:null}<details className="np-task-form-details np-field full"><summary>؟ إعداد الجلسات يدويًا</summary><TaskSessionPlannerR254 enabled={sessionEnabled} setEnabled={setSessionEnabled} distribution={sessionDistribution} setDistribution={setSessionDistribution} sessions={sessionDrafts} setSessions={setSessionDrafts} target={taskTarget?Number(taskTarget):null} unit={taskUnit} busy={busy} parentStartDate={plannerStartDate} parentEndDate={plannerEndDate||null} parentScheduleKind={scheduleKind} parentWeekdays={days}/></details></>:null}
  {!isCountdownEvent?<details className="np-field full np-task-form-details"><summary>؟ وزن الإنجاز</summary><div className="noor-r384-field-head"><label className="np-label" htmlFor="definition-weight">{selectedKind==="Task"?"وزن الإنجاز (لكل جلسة في المهام المجدولة)":"وزن الإنجاز"} *</label><NoorContextHelp label="مساعدة: من 1 إلى 100. مثلًا">من 1 إلى 100. مثلًا: وزن 10 يساوي تأثير عشر عادات وزن كل منها 1. التعديل يطبّق على اليوم وما بعده، ويحافظ على أوزان الأيام السابقة.</NoorContextHelp></div><input className="np-input" id="definition-weight" name="weight" type="number" min="1" max="100" step="1" required defaultValue={initial?.weight??1}/></details>:<NoorContextHelp label="مساعدة: المواعيد والأحداث المرتقبة معلوماتية">المواعيد والأحداث المرتقبة معلوماتية؛ لا تدخل ضمن إنجاز المهام والعادات.</NoorContextHelp>}
  {initial?<NoorContextHelp label="مساعدة: التعديل يؤثر على الجدول الحالي والقادم">التعديل يؤثر على الجدول الحالي والقادم. سجل الإنجاز والملاحظات السابق محفوظ. لا يمكن خفض الهدف عن الإنجاز المسجل أو تغيير وحدته بعد بدء القياس.</NoorContextHelp>:null}
  {error?<p role="alert" className="np-action-error np-field full">{error}</p>:null}
 </form>;
}

// NOOR_DISPLAY_ORDER_R84: owner-persisted ordering; no optimistic financial or schedule mutations.
function DisplayOrderManager({workspace,busy,onCommand}:{workspace:WorkspaceViewModel|null;busy:boolean;onCommand:(c:NoorPersonalCommandInput)=>Promise<boolean>}):ReactElement{
 const [scope,setScope]=useState<"Habit"|"Task"|"categories">("categories"),[error,setError]=useState("");
 const rows=scope==="categories"?(workspace?.categories??[]).map(c=>({id:c,title:c})): (workspace?.definitions??[]).filter(d=>d.kind===scope);
 const groups=scope!=="Habit"?[["",rows] as const]:(()=>{const map=new Map<string,typeof rows>();for(const row of rows){const category=("category" in row?String(row.category):"عام").trim().replace(/\s+/g," ");map.set(category,[...(map.get(category)??[]),row]);}const categories=(workspace?.categories??[]).map(c=>c.trim().replace(/\s+/g," "));return [...map.entries()].sort(([a],[b])=>{const rank=(c:string)=>{const i=categories.indexOf(c);return i<0?Number.MAX_SAFE_INTEGER:i;};return rank(a)-rank(b)||a.localeCompare(b,"ar");});})();
 const move=async(group:typeof rows,index:number,offset:number)=>{if(busy)return;const expected=rows.map(r=>r.id),order=[...expected];const other=index+offset;if(other<0||other>=group.length)return;const a=expected.indexOf(group[index]!.id),b=expected.indexOf(group[other]!.id);[order[a],order[b]]=[order[b]!,order[a]!];setError("");if(!await onCommand({type:"reorder-display",scope,expected,order}))setError("تعذر حفظ الترتيب. حدّث الصفحة ثم حاول مجددًا.");};
 return <section data-testid="display-order-r84" data-order-version="instant-grouped-r85"><div className="np-cc-title"><div><h2>ترتيب العرض<NoorContextHelp label="مساعدة: رتّب العادات داخل كارت">رتّب العادات داخل كارت تصنيفها. يظهر الترتيب فورًا ويُحفظ بالخلفية.</NoorContextHelp></h2></div></div><div className="np-order-tabs">{([["categories","كروت التصنيفات"],["Habit","العادات"],["Task","المهام"]] as const).map(([id,label])=><button className="np-cc-button" type="button" aria-pressed={scope===id} disabled={busy} key={id} onClick={()=>{setScope(id);setError("");}}>{label}</button>)}</div>{error?<p role="alert">{error}</p>:null}{groups.map(([category,group])=><section className={category?"np-order-group":""} aria-label={category?`ترتيب عادات ${category}`:undefined} key={category}>{category?<h3>{category}<small>{group.length} عادات</small></h3>:null}<ol className="np-order-list">{group.map((row,index)=><li key={row.id}><span>{row.title}</span><div><button className="np-cc-button" type="button" aria-label={`نقل ${row.title} لأعلى`} disabled={busy||index===0} onClick={()=>{void move(group,index,-1);}}>↑</button><button className="np-cc-button" type="button" aria-label={`نقل ${row.title} لأسفل`} disabled={busy||index===group.length-1} onClick={()=>{void move(group,index,1);}}>↓</button></div></li>)}</ol></section>)}{!rows.length?<p className="np-empty">لا توجد عناصر لترتيبها.</p>:null}</section>;

}

function StatisticsCenter({workspace}:{workspace:WorkspaceViewModel|null}):ReactElement{
 const [kind,setKind]=useState("all"),[selected,setSelected]=useState(""),[periodKey,setPeriodKey]=useState("days"),[daySelection,setDaySelection]=useState<string|null>(null),[month,setMonth]=useState("");
 const rawHistory=workspace?.statistics.rows??[],currentDate=workspace?.statistics.currentDate??null;
 const history=weightedStatisticRowsR334(rawHistory,workspace?.prayerAchievementR334??[],currentDate);
 const linkedInsights=noorLinkedActivityInsightsR312(history.filter((r):r is StatisticRow=>r.kind!=="Prayer"&&!r.recoveryBonus),currentDate);
 const options=[...new Map<string,{id:string;title:string;kind:WeightedStatisticRow["kind"]}>([...(workspace?.definitions??[]).map(d=>[d.id,{id:d.id,title:d.title,kind:d.kind}] as const),...history.map(r=>[r.definitionId,{id:r.definitionId,title:r.title,kind:r.kind}] as const)]).values()].filter(d=>kind==="all"||d.kind===kind);
 const rows=history.filter(r=>(kind==="all"||r.kind===kind)&&(!selected||r.definitionId===selected)),periods=statisticPeriods(rows,currentDate),subject=options.find(d=>d.id===selected),ready=periods.filter(p=>p.ready),chosen=ready.find(p=>p.key===periodKey);
 const rangeRows=chosen?.rows??rows,summary=summarizeProgress(rangeRows),insights=statisticInsights(rows,currentDate),days=statisticDays(rangeRows,chosen?.end??currentDate,chosen?.key==="week"?7:30,chosen?.key==="week"?chosen.start:undefined);
 const first=rows.filter(statisticEligible).map(r=>r.date).sort()[0],activeMonth=month||currentDate?.slice(0,7)||"",calendar=statisticCalendar(rows,activeMonth,currentDate),selectedDay=daySelection??currentDate;
 const dayRows=rows.filter(r=>r.date===selectedDay&&statisticEligible(r)),dayScore=summarizeProgress(dayRows),nextPeriod=periods.find(p=>!p.ready);
 const unit=subject?.kind==="Task"?rows.find(r=>r.unit)?.unit??"":"",quantity=rangeRows.reduce((n,r)=>n+r.amount,0);
 const prayerCases=([['group-ontime','جماعة في وقتها'],['individual-excused-ontime','فردي في وقتها بعذر'],['individual-unexcused-ontime','فردي في وقتها دون عذر'],['group-excused-late','جماعة بعد وقتها بعذر'],['group-unexcused-late','جماعة بعد وقتها دون عذر'],['individual-excused-late','فردي بعد وقتها بعذر'],['individual-unexcused-late','فردي بعد وقتها دون عذر'],['group-late-unspecified','جماعة متأخرة — العذر غير محدد'],['unrecorded','غير مسجلة']] as const).map(([key,label])=>({key,label,count:rangeRows.filter(r=>r.kind==="Prayer"&&prayerCaseR288(workspace?.prayerHistoryR331.find(d=>d.date===r.date)?.records.find(p=>p.key===r.prayerKey))===key).length}));
 // Actual-performance log is informational only: never add another weighted row.
 const performedRecoveries=(kind==="all"||kind==="Task")?(workspace?.definitions??[]).filter(d=>d.kind==="Task"&&(!selected||d.id===selected)).flatMap(d=>d.activityLog.filter(e=>e.achievementDateR367===selectedDay&&e.localDate!==selectedDay).map(e=>({id:d.id+":"+e.id,title:d.title,due:e.localDate,amount:e.amount,unit:d.measurement?.unit??""}))):[];
 useEffect(()=>{setPeriodKey("days");setDaySelection(null);setMonth("");},[kind,selected,currentDate]);
 const formatDate=(date:string,opts:Intl.DateTimeFormatOptions={day:"numeric",month:"long"})=>new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn",{...opts,timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
 const pickDay=(date:string)=>{setDaySelection(date);setMonth(date.slice(0,7));};
 const shiftMonth=(by:number)=>setMonth(shiftStatisticMonth(activeMonth+"-01",by).slice(0,7));
 const shade=(rate:number|null)=>rate===null?"empty":rate===100?"complete":rate===0?"missed":rate>=60?"strong":"partial";
 return <section className="ns-center" data-testid="statistics-center-r91" data-statistics-design="tracker-r92">
 <header className="ns-header"><div><span className="ns-eyebrow">نظرة إلى رحلتك</span><h2>الإحصائيات<NoorContextHelp label="مساعدة: راقب الاستمرارية">راقب الاستمرارية، وافهم اتجاه تقدّمك.</NoorContextHelp></h2></div>{currentDate?<span className="ns-date">{formatDate(currentDate,{day:"numeric",month:"long",year:"numeric"})}</span>:null}</header>
 <div className="ns-toolbar"><label>النشاط<select className="np-select" aria-label="نوع الإحصائيات" value={kind} onChange={e=>{setKind(e.currentTarget.value);setSelected("");}}><option value="all">{workspace?.prayerAchievementR334?.length?"الصلوات والعادات والمهام":"العادات والمهام"}</option><option value="Habit">العادات</option><option value="Task">المهام</option>{workspace?.prayerAchievementR334?.length?<option value="Prayer">الصلوات</option>:null}</select></label><label>التركيز على<select className="np-select" aria-label="اختيار عادة أو مهمة للإحصائيات" value={selected} onChange={e=>setSelected(e.currentTarget.value)}><option value="">الصورة الكاملة</option>{options.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label></div>
 {linkedInsights.length?<section className="ns-linked-r312" aria-label="سلاسل العادات والمهام" data-testid="linked-streaks-r312">
   <header className="ns-linked-head"><div><h3>استمرارية كل نشاط<NoorContextHelp label="مساعدة: كل نشاط مرتبط بإحصاءاته">كل نشاط مرتبط بإحصاءاته. تنبيه اليوم يظهر عند وجود استحقاق غير مكتمل، ولا يعني إرسال إشعارات خارج الصفحة.</NoorContextHelp></h3></div><span aria-hidden="true">✦</span></header>
   <div className="ns-linked-grid">{linkedInsights.filter(item=>kind==="all"||item.kind===kind).slice(0,8).map(item=><button
     type="button" key={item.definitionId} className="ns-linked-card" data-status={item.status}
     aria-pressed={selected===item.definitionId} aria-label={`تفاصيل ${item.title}: ${item.current} أيام استمرارية`}
     onClick={()=>{setSelected(item.definitionId);setPeriodKey("days");}}>
     <span className="ns-linked-name">{item.title}</span>
     <span className="ns-linked-count">{arabicNumber(item.current)} <small>أيام استحقاق متتابعة</small></span>
     <span className="ns-linked-foot"><span>الأفضل: {arabicNumber(item.best)}</span><span className="ns-linked-status">{item.status==="at-risk"?"مستحق اليوم · حافظ على السلسلة":item.status==="due"?"بانتظار إنجاز اليوم":item.status==="complete"?"اكتمل اليوم ✓":"لا استحقاق اليوم"}</span></span>
   </button>)}</div>
   {linkedInsights.length>8?<NoorContextHelp label="مساعدة: أول ٨ أنشطة">أول ٨ أنشطة حسب أولوية المتابعة. اختر بقية الأنشطة من قائمة «التركيز على».</NoorContextHelp>:null}
  </section>:null}
 {!first||!currentDate?<div className="ns-empty"><svg width="52" height="52" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="7" y="10" width="34" height="31" rx="9" stroke="currentColor" strokeWidth="2"/><path d="M15 6v8m18-8v8M8 21h32m-24 8 5 5 11-10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg><h3>كل يوم، بداية لتقدّم جديد</h3><p>عند تسجيل أول نشاط مستحق لهذا الاختيار، سيظهر اتجاه الإنجاز وتقويمه هنا.</p></div>:<>
 <nav className="ns-periods" aria-label="فترة الإحصائيات"><button type="button" aria-pressed={!chosen} className={!chosen?"is-active":""} onClick={()=>{setPeriodKey("days");if(currentDate)pickDay(currentDate);}}><span>الأيام</span><small>من بداية التسجيل</small></button>{ready.map(p=><button type="button" className={chosen?.key===p.key?"is-active":""} aria-pressed={chosen?.key===p.key} data-period={p.key} key={p.key} onClick={()=>{setPeriodKey(p.key);pickDay(p.end);}}><span>{p.label}</span><small>{p.rate===null?"لا استحقاقات":p.rate+"%"}</small></button>)}</nav>
 <div className="ns-hero"><div className="ns-score"><svg className="ns-ring" viewBox="0 0 120 120" role="img" aria-label={`الإنجاز الموزون ${summary.rate??0}%`}><circle className="ns-ring-track" cx="60" cy="60" r="51"/><circle className="ns-ring-value" cx="60" cy="60" r="51" strokeDasharray={320.44} strokeDashoffset={320.44*(1-(summary.rate??0)/100)}/></svg><div><strong>{summary.rate===null?"—":summary.rate+"%"}</strong><span>الإنجاز الموزون</span></div></div><div className="ns-hero-copy"><span className="ns-eyebrow">{subject?.title??"الصورة الكاملة"}</span><h3>{chosen?`تقرير ${chosen.label}`:"خطوات صغيرة، أثر متراكم"}</h3><p>{chosen?`${formatDate(chosen.start)} — ${formatDate(chosen.end)}`:`من ${formatDate(first)} إلى ${formatDate(currentDate)}`}</p><span className="ns-points">{arabicNumber(summary.completedWeight)} <small>من {arabicNumber(summary.weight)} نقطة وزن</small></span>{insights.change!==null?<span className={`ns-change ${insights.change<0?"down":""}`}>{insights.change>0?"↑ ":insights.change<0?"↓ ":""}{Math.abs(insights.change)} نقطة مئوية مقارنة بالأسبوع السابق</span>:<span className="ns-quiet">تُتاح مقارنة الاتجاه بعد أسبوعين كاملين.</span>}</div></div>
 <div className="ns-metrics"><div><span>تنفيذات مكتملة</span><strong>{arabicNumber(summary.completed)}<small> / {arabicNumber(summary.scheduled)}</small></strong><p>خلال الفترة المختارة</p></div><div><span>الاستمرارية الحالية</span><strong>{arabicNumber(insights.current)}<small> أيام استحقاق</small></strong><p>الأيام غير المجدولة لا تقطعها</p></div><div><span>أفضل استمرارية</span><strong>{arabicNumber(insights.best)}<small> أيام استحقاق</small></strong><p>من بداية التسجيل</p></div>{subject?.kind==="Task"&&unit?<div><span>كمية التقدم</span><strong>{arabicNumber(quantity)}<small> {unit}</small></strong><p>المسجّل خلال الفترة</p></div>:null}</div>
 {prayerCases.some(c=>c.count>0)?<section className="ns-panel" data-testid="r288-prayer-case-statistics"><h3>حالات أداء الصلوات</h3><ul>{prayerCases.filter(c=>c.key!=="group-late-unspecified"||c.count>0).map(c=><li key={c.key}>{c.label}: <strong>{arabicNumber(c.count)}</strong></li>)}</ul></section>:null}
 <section className="ns-panel"><div className="ns-panel-head"><div><h3>اتجاه الإنجاز<NoorContextHelp>{chosen?.key==="week"?"أيام الأسبوع المكتمل":"آخر أيام التسجيل"} · اضغط على يوم لعرض تفاصيله</NoorContextHelp></h3></div><span className="ns-unit">نسبة موزونة %</span></div><div className="ns-chart" aria-label="رسم الإنجاز اليومي">{days.map(d=><button type="button" className={`ns-chart-day ${selectedDay===d.date?"is-selected":""}`} key={d.date} aria-label={`${formatDate(d.date)}: ${d.rate===null?"لا استحقاقات":d.rate+"%"}`} aria-pressed={selectedDay===d.date} onClick={()=>pickDay(d.date)}><span className="ns-chart-value">{d.rate===null?"—":d.rate+"%"}</span><span className="ns-chart-track"><i data-level={shade(d.rate)} style={{height:`${d.rate===null?0:Math.max(3,d.rate)}%`}}/></span><span className="ns-chart-label">{formatDate(d.date,{day:"numeric"})}</span></button>)}</div></section>
 <div className="ns-detail-grid"><section className="ns-panel"><div className="ns-panel-head ns-calendar-nav"><button type="button" aria-label="الشهر السابق" disabled={activeMonth<=first.slice(0,7)} onClick={()=>shiftMonth(-1)}>›</button><h3>{formatDate(activeMonth+"-01",{month:"long",year:"numeric"})}</h3><button type="button" aria-label="الشهر التالي" disabled={activeMonth>=currentDate.slice(0,7)} onClick={()=>shiftMonth(1)}>‹</button></div><div className="ns-calendar" aria-label="تقويم الإنجاز">{["س","ح","ن","ث","ر","خ","ج"].map((d,i)=><span className="ns-weekday" key={i}>{d}</span>)}{Array.from({length:calendar.offset},(_,i)=><span aria-hidden="true" key={`blank-${i}`}/>)}{calendar.days.map(d=><button type="button" className={`ns-calendar-day ${selectedDay===d.date?"is-selected":""} ${d.date===currentDate?"is-today":""}`} data-level={shade(d.rate)} key={d.date} disabled={d.future||d.date<first} aria-label={`${formatDate(d.date)}: ${d.future?"يوم قادم":d.rate===null?"لا استحقاقات":d.rate+"%"}`} aria-pressed={selectedDay===d.date} onClick={()=>pickDay(d.date)}>{Number(d.date.slice(8))}</button>)}</div><div className="ns-legend"><span><i data-level="empty"/> غير مجدول</span><span><i data-level="missed"/> لم يُنجز</span><span><i data-level="partial"/> جزئي</span><span><i data-level="complete"/> مكتمل</span></div></section>
 <section className="ns-panel ns-day-details" aria-live="polite"><div className="ns-panel-head"><div><span className="ns-eyebrow">تفاصيل اليوم</span><h3>{selectedDay?formatDate(selectedDay,{weekday:"long",day:"numeric",month:"long"}):"اختر يومًا"}</h3></div><strong>{dayScore.rate===null?"—":dayScore.rate+"%"}</strong></div>{dayRows.length?<ul>{dayRows.map(r=><li key={r.id}><span className={`ns-status-dot ${r.status==="Completed"?"done":""}`} aria-hidden="true">{r.status==="Completed"?"✓":"·"}</span><div><strong>{r.title}</strong><small>{r.recoveryBonus?"إتمام فائت":STATUS_LABELS[r.status]??r.status}{r.completionDate?` · الإتمام ${formatDate(r.completionDate)} · ${Number((r.recoveredWeight??0).toFixed(3))} نقطة`:null}{r.amount>0?` · ${arabicNumber(r.amount)} ${r.unit}`:""}</small></div><span className="ns-row-points">{arabicNumber(r.weight*statisticEarnedShareR285(r))}<small> / {r.weight}</small></span></li>)}</ul>:<p className="ns-day-empty">لا توجد عناصر مستحقة لهذا اليوم والاختيار. هذا اليوم لا يُحسب فشلًا.</p>}</section></div>
 {performedRecoveries.length?<section className="ns-panel" data-testid="r288-performed-recovery"><h3>تدارك تم في هذا اليوم</h3><ul>{performedRecoveries.map(e=><li key={e.id}><strong>{e.title}</strong> · الاستحقاق {formatDate(e.due)}{e.amount>0?` · ${e.amount} ${e.unit}`:""}</li>)}</ul><NoorContextHelp>النقاط محتسبة في يوم الاستحقاق فقط.</NoorContextHelp></section>:null}
 {nextPeriod?<div className="ns-next-period"><span>التقرير القادم: {nextPeriod.label}</span><strong>يتاح {formatDate(nextPeriod.unlockDate)}</strong></div>:null}
 <details className="ns-method"><summary aria-label="كيف تُحسب الإحصائيات؟">؟</summary><p>النسبة = مجموع نقاط الوزن المكتسبة ÷ أوزان العناصر المستحقة. يُحتسب التقدم الجزئي وفق حصته المجمدة. عند اعتماد سياسة الصلوات، تُحتسب درجات الأداء كمؤشر تنظيمي فقط، وليس حكمًا شرعيًا. التقارير المكتملة تنتهي بالأمس، ولا تُعرض فترة قبل اكتمالها. الأيام بلا استحقاقات والعناصر المستبعدة أو الملغاة خارج النسبة. الاستمرارية تقيس أيام الاستحقاق المكتملة، وتظل أوزان الأيام السابقة محفوظة.</p></details>
 </>}
 </section>;
}

function CategoryManager({categories,busy,onCommand}:{categories:readonly string[];busy:boolean;onCommand:(c:NoorPersonalCommandInput)=>Promise<boolean>}):ReactElement{
 const [editing,setEditing]=useState<string|null>(null),[draft,setDraft]=useState(""),[newName,setNewName]=useState(""),[error,setError]=useState("");
 const save=async(e:FormEvent,previous:string|null,value:string)=>{e.preventDefault();if(busy||!value.trim())return;const ok=await onCommand({type:"manage-category",action:previous?"rename":"add",name:value.trim(),previousName:previous});if(ok){setEditing(null);setDraft("");if(!previous)setNewName("");setError("");}else setError("تعذر الحفظ. قد يكون الاسم مستخدمًا بالفعل.");};
 return <section data-testid="category-manager-r77"><div className="np-cc-title"><div><h2>التصنيفات<NoorContextHelp label="مساعدة: تعديل اسم التصنيف في موضعه">تعديل اسم التصنيف في موضعه، مع المحافظة على المهام والعادات المرتبطة به.</NoorContextHelp></h2></div></div>
 <form className="np-category-editor" onSubmit={e=>{void save(e,null,newName);}}><label className="np-label" htmlFor="category-name">تصنيف جديد</label><input className="np-input" id="category-name" required maxLength={60} value={newName} onChange={e=>setNewName(e.currentTarget.value)}/><button className="np-cc-button primary" disabled={busy||!newName.trim()} type="submit">إضافة تصنيف</button></form>
 {error?<p role="alert" className="np-action-error">{error}</p>:null}<div className="np-category-registry">{categories.map(c=><div key={c} data-testid="r286-category-row">{editing===c?<form className="np-r286-inline-category" onSubmit={e=>{void save(e,c,draft);}}><input autoFocus className="np-input" aria-label={"تعديل اسم تصنيف "+c} value={draft} required maxLength={60} onChange={e=>setDraft(e.currentTarget.value)} onKeyDown={e=>{if(e.key==="Escape"){setEditing(null);setError("");}}}/><button className="np-cc-button primary" type="submit" disabled={busy||!draft.trim()}>حفظ</button><button className="np-cc-button" type="button" onClick={()=>{setEditing(null);setError("");}}>إلغاء</button></form>:<><span>{c}</span><button className="np-cc-button" disabled={busy} type="button" aria-label={"تعديل تصنيف "+c} onClick={()=>{setEditing(c);setDraft(c);setError("");}}>تعديل الاسم</button></>}</div>)}</div></section>;
}

const FINANCE_ACCOUNT_LABELS={cash:"نقدي",bank:"حساب بنكي",savings:"صندوق الادخار",emergency:"صندوق الطوارئ"};
const FINANCE_KIND_LABELS={income:"دخل",expense:"مصروف",transfer:"تحويل",repay:"سداد / تحصيل",lend:"إقراض",borrow:"اقتراض","opening-receivable":"مستحق سابق لك","opening-payable":"التزام سابق عليك"};
function moneyLabel(value:number,currency:'SAR'|'EGP'='SAR'):string {return new Intl.NumberFormat('ar-SA',{numberingSystem:'latn',minimumFractionDigits:2,maximumFractionDigits:2}).format(value/100)+(currency==='EGP'?' ج.م':' ر.س');}
function FinanceAmount({value,currency='SAR'}:{value:number;currency?:'SAR'|'EGP'|undefined}):ReactElement {
 const formatted=moneyLabel(value,currency);
 const separator=formatted.lastIndexOf(' ');
 return <bdi className="nf-amount" dir="ltr"><span>{formatted.slice(0,separator)}</span>{" "}<span className="nf-currency">{formatted.slice(separator+1)}</span></bdi>;
}
function parseMoneyInput(value:string):number|null {
 const normalized=value.trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace('٫','.');
 if(!/^\d+(?:\.\d{1,2})?$/.test(normalized))return null;
 const [whole,fraction='']=normalized.split('.');const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 return Number.isSafeInteger(minor)&&minor<=1e12?minor:null;
}
function debtDuration(start:string,end:string):string{const p=debtElapsedPeriod(start,end);return p?[p.years?`${p.years} سنة`:'',p.months?`${p.months} شهر`:'',p.days?`${p.days} يوم`:''].filter(Boolean).join(' و ')||'0 يوم':'—';}
/* NOOR_R141_FINANCE_NOTES_PRESENTATION_ONLY: do not mutate persisted notes. */
export function financeVisibleNote(note:string):string {
  return note.split(/\r?\n/u).filter(line=>{
    const text=line.trim();
    if(!text)return true;
    if(/^(?:مصدر البيانات|مصدر الملف|اسم الملف|اسم ملف المصدر|ملف المصدر|source file|source filename|data source)\s*[:：-]\s*.+\.(?:xlsx?|xlsm|csv|numbers)\s*$/iu.test(text))return false;
    return true;
  }).join("\n").trim();
}
function FinanceNote({note}:{note:string}):ReactElement|null {
  const visible=financeVisibleNote(note);
  return visible?<details className="nf-note-disclosure-r140" data-testid="finance-note-disclosure-r141"><summary>الملاحظات</summary><p>{visible}</p></details>:null;
}

function FinanceCorrections({entry}:{entry:FinanceLedger['entries'][number]|undefined}):ReactElement|null{return entry?.corrections?.length?<details><summary>سجل التصحيحات ({entry.corrections.length})</summary>{entry.corrections.map((c,i)=><div key={i}>القيمة السابقة: {(c.amountMinor/100).toFixed(2)} · {c.date}<br/>السبب: {c.reason}{c.note?<FinanceNote note={c.note}/>:null}</div>)}</details>:null;}
function DebtRegister({ledger,today,busy,onRepay,onAddPerson,onAddDebt,onManagePerson,onEditPerson,onEditDebt,onEditPayment}:{ledger:FinanceLedger;today:string;busy:boolean;onRepay:(id:string)=>void;onAddPerson:()=>void;onManagePerson:(person:{id:string|null;name:string;archived?:true},hasRecords:boolean)=>void;onEditDebt:(id:string)=>void;onEditPayment:(id:string)=>void;onEditPerson:(person:{id:string|null;name:string;note:string})=>void;onAddDebt:(person:{id:string|null;name:string})=>void}):ReactElement{
 const [view,setView]=useState<'people'|'statistics'|'archive'>('people'),[selected,setSelected]=useState<string|null>(null),[query,setQuery]=useState(''),[direction,setDirection]=useState('all'),[state,setState]=useState('all');const summary=financeSummary(ledger);
 const [personPaymentStatus,setPersonPaymentStatus]=useState("all");
 const [expanded,setExpanded]=useState(false);
 const [personFilter,setPersonFilter]=useState("all");
 const [ageFilter,setAgeFilter]=useState("all");
 const [currencyFilter,setCurrencyFilter]=useState("all");
 const profiles=new Map<string,{id:string|null;key:string;name:string;note:string;archived?:true}>();for(const p of ledger.people??[])profiles.set('person:'+p.id,{...p,key:'person:'+p.id});
 const personKey=(debt:FinanceLedger['debts'][number])=>{const p=ledger.people?.find(p=>debt.personId?p.id===debt.personId:p.name===debt.person);return p?'person:'+p.id:'legacy:'+debt.person;};
 for(const d of ledger.debts){const key=personKey(d);if(!profiles.has(key))profiles.set(key,{key,id:null,name:d.person,note:''});}
 const profile=selected?profiles.get(selected):undefined;
 const person=profile&&!!profile.archived===(view==='archive')?profile:undefined;
 const allRows=ledger.debts.map(debt=>{const origin=ledger.entries.find(e=>e.debtId===debt.id&&e.kind!=='repay'&&!e.voidedAt);const payments=ledger.entries.filter(e=>e.debtId===debt.id&&e.kind==='repay'&&!e.voidedAt).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt));const paid=payments.reduce((n,e)=>n+e.amountMinor,0),remaining=summary.outstanding[debt.id]??0;const status=!origin?'cancelled':remaining===0?'paid':debt.dueDate&&debt.dueDate<today?'overdue':paid?'partial':'open';const end=payments.at(-1)?.date??today;const period=origin?debtElapsedPeriod(origin.date,end):null;return {debt,origin,payments,paid,remaining,status,end,period};});
 const matchingProfiles=[...profiles.values()].filter(profile=>!!profile.archived===(view==='archive'));
 const shownKeys=new Set((person?[person]:matchingProfiles.filter(profile=>personFilter==='all'||profile.key===personFilter)).map(profile=>profile.key));
 const rows=allRows.filter(r=>shownKeys.has(personKey(r.debt))&&(currencyFilter==='all'||(r.debt.currency??'SAR')===currencyFilter)&&(direction==='all'||r.debt.direction===direction)&&(state==='all'||r.status===state)&&(ageFilter==='all'||(r.period!==null&&(r.period.totalMonths<6?'short':r.period.totalMonths<9?'medium':'long')===ageFilter))&&(!query||`${r.debt.person} ${r.debt.note}`.includes(query.trim())));
 const labels:Record<string,string>={paid:'تم السداد',partial:'سداد جزئي',overdue:'متأخر عن الاستحقاق',open:'لم يُسدّد',cancelled:'ملغى'};
 const showPeople=view==='people'&&!person;
 const noDebtFilters=direction==='all'&&state==='all'&&ageFilter==='all'&&currencyFilter==='all'&&!query.trim();
 const grouped=new Map<string,typeof rows>();
 rows.forEach(row=>{
  const key=personKey(row.debt),list=grouped.get(key);
  if(list)list.push(row);else grouped.set(key,[row]);
 });
 if(!person&&noDebtFilters)for(const key of shownKeys)if(!grouped.has(key))grouped.set(key,[]);
 const openPerson=(key:string)=>{
  setSelected(key);setQuery('');setDirection('all');setState('all');setAgeFilter('all');setCurrencyFilter('all');
 };
 const changeView=(next:typeof view)=>{
  setView(next);setSelected(null);setPersonFilter('all');
  setQuery('');setDirection('all');setState('all');setAgeFilter('all');setCurrencyFilter('all');
 };
 const ageOptions=<><option value="all">كل المدد</option><option value="short">أقل من 6 أشهر</option><option value="medium">6 إلى أقل من 9 أشهر</option><option value="long">9 أشهر فأكثر</option></>;
 const renderAmounts=(list:typeof rows,read:(row:(typeof rows)[number])=>number)=>
  (['SAR','EGP'] as const).flatMap(currency=>{
   const selected=list.filter(row=>(row.debt.currency??'SAR')===currency);
   return selected.length?[<strong className="nf-ledger-money" key={currency}><FinanceAmount value={selected.reduce((sum,item)=>sum+read(item),0)} currency={currency}/></strong>]:[];
  });

 return <section className={`nf-debt-register${expanded?" nf-ledger-expanded":""}`} data-testid="debt-register-r77" data-layout="people-r78" data-person-edit-version="NOOR_PERSON_EDIT_R79" data-ledger-design="NOOR_LEDGER_DESIGN_R80"><nav className="nf-tabs" aria-label="عرض الديون"><button type="button" className={view==='people'?'is-active':''} onClick={()=>changeView('people')}>الأشخاص</button><button type="button" className={view==='statistics'?'is-active':''} onClick={()=>changeView('statistics')}>الإحصائيات</button><button type="button" className={view==='archive'?'is-active':''} onClick={()=>changeView('archive')}>الأرشيف</button><button type="button" aria-pressed={expanded} onClick={()=>{if(!expanded&&showPeople)changeView("statistics");setExpanded(!expanded);}}>{expanded?"إنهاء العرض الكامل":"عرض الجدول بصفحة كاملة"}</button></nav>
 {showPeople?<><div className="nf-list-heading"><h3>الأشخاص</h3><button className="nf-button primary" type="button" disabled={busy} onClick={onAddPerson}>+ إضافة شخص</button></div><div className="nf-person-filters-r130"><input aria-label="البحث عن شخص" placeholder="ابحث بالاسم" value={query} onChange={e=>setQuery(e.currentTarget.value)}/><label>حالة السداد<select data-testid="people-payment-filter-r130" aria-label="فلتر الأشخاص حسب حالة السداد" value={personPaymentStatus} onChange={e=>setPersonPaymentStatus(e.currentTarget.value)}><option value="all">كل الحالات</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div><div className="nf-person-grid">{matchingProfiles.filter(p=>(!query||p.name.includes(query.trim()))&&(personPaymentStatus==="all"||allRows.some(r=>personKey(r.debt)===p.key&&r.status===personPaymentStatus))).map(p=>{const debts=allRows.filter(r=>personKey(r.debt)===p.key);return <article className="nf-person-card" key={p.key}><button className="nf-person" type="button" onClick={()=>openPerson(p.key)}><strong>{p.name}</strong><span>{debts.length} مبالغ مسجلة · {debts.filter(r=>r.status==='paid').length} مسددة</span>{(['SAR','EGP'] as const).map(currency=>{const group=debts.filter(r=>(r.debt.currency??'SAR')===currency);return group.length?<small className="nf-person-balances" key={currency}><span>مدين <strong><FinanceAmount value={group.filter(r=>r.debt.direction==='receivable').reduce((n,r)=>n+r.remaining,0)} currency={currency}/></strong></span><span>دائن <strong><FinanceAmount value={group.filter(r=>r.debt.direction==='payable').reduce((n,r)=>n+r.remaining,0)} currency={currency}/></strong></span></small>:null;})}<span className="nf-person-open">فتح ملف الشخص ←</span></button><div className="nf-person-card-actions"><button className="nf-button" type="button" aria-label={`تعديل بيانات ${p.name}`} disabled={busy} onClick={()=>onEditPerson(p)}><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 6Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>الاسم والملاحظات</button><button className="nf-button" type="button" onClick={()=>openPerson(p.key)}>تعديل المبالغ</button></div></article>;})}</div>{!matchingProfiles.length?<p className="nf-empty">أضف الشخص أولًا، ثم سجل المبالغ ودفعات السداد داخل ملفه.</p>:null}</>:<>
 <div className="nf-list-heading"><div><h3>{person?person.name:view==='archive'?'الأشخاص المؤرشفون':'إحصائيات جميع الأشخاص'}</h3>{person?.note?<FinanceNote note={person.note}/>:null}</div><div>{person?<><button className="nf-button" type="button" onClick={()=>{setSelected(null);setQuery('');}}>العودة للقائمة</button><button className="nf-button" type="button" disabled={busy} onClick={()=>onEditPerson(person)}>تعديل الشخص</button>{!person.archived?<button className="nf-button primary" type="button" disabled={busy} onClick={()=>onAddDebt(person)}>+ إضافة مبلغ لهذا الشخص</button>:null}<button className="nf-button" type="button" disabled={busy} onClick={()=>onManagePerson(person,allRows.some(r=>personKey(r.debt)===person.key))}>{person.archived?'استعادة الشخص':allRows.some(r=>personKey(r.debt)===person.key)?'أرشفة الشخص':'حذف الشخص'}</button></>:null}</div></div>
 <details className="nf-ledger-guide"><summary aria-label="كيف تُحسب المدة والألوان؟">؟</summary><p className="nf-help">المدة من تاريخ الدين حتى آخر تاريخ سداد إن وجد، وإلا حتى اليوم. الدفعة الجزئية لا تُغلق المبلغ المتبقي. الألوان: أصفر أقل من 6 أشهر، برتقالي من 6 إلى 8، أحمر من 9 فأكثر، وأخضر للمسدد بالكامل.</p></details>
 <div className="nf-debt-totals">{(['SAR','EGP'] as const).filter(currency=>rows.some(r=>(r.debt.currency??'SAR')===currency)).flatMap(currency=>(['receivable','payable'] as const).map(dir=>{const group=rows.filter(r=>(r.debt.currency??'SAR')===currency&&r.debt.direction===dir);return <article key={currency+dir}><h3>{dir==='receivable'?'مدين':'دائن'} · {currency==='SAR'?'ريال سعودي':'جنيه مصري'}</h3><dl><dt>أصل الدين</dt><dd><FinanceAmount value={group.reduce((n,r)=>n+(r.origin?.amountMinor??0),0)} currency={currency}/></dd><dt>السداد</dt><dd><FinanceAmount value={group.reduce((n,r)=>n+r.paid,0)} currency={currency}/></dd><dt>المتبقي</dt><dd><FinanceAmount value={group.reduce((n,r)=>n+r.remaining,0)} currency={currency}/></dd></dl></article>;}))}</div>
 <div className="nf-debt-scroll" tabIndex={0} role="region" aria-label="جدول الشخص والديون والسداد">
 <table className="nf-debt-table nf-ledger-table">
  <caption>{person?'سجل '+person.name:view==='archive'?'الأرشيف':'سجل جميع الأشخاص'}<span>{person?`${rows.length} مبالغ`:`${grouped.size} أشخاص`} · إجماليات العملات منفصلة</span></caption>
  <thead><tr>
   <th scope="col">الشخص{!person?<select aria-label="الشخص في جدول الديون" value={personFilter} onChange={e=>setPersonFilter(e.currentTarget.value)}><option value="all">كل الأشخاص</option>{matchingProfiles.map(profile=><option key={profile.key} value={profile.key}>{profile.name}</option>)}</select>:null}</th>
   <th scope="col">الصفة<select aria-label="صفة الطرف" value={direction} onChange={e=>setDirection(e.currentTarget.value)}><option value="all">الكل</option><option value="receivable">مدين</option><option value="payable">دائن</option></select></th>
   <th scope="col">أصل المبلغ<select aria-label="عملة المبلغ" value={currencyFilter} onChange={e=>setCurrencyFilter(e.currentTarget.value)}><option value="all">كل العملات</option><option value="SAR">ريال سعودي</option><option value="EGP">جنيه مصري</option></select></th>
   <th scope="col">المسدّد</th>
   <th scope="col">المتبقي<select aria-label="حالة السداد" value={state} onChange={e=>setState(e.currentTarget.value)}><option value="all">كل الحالات</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></th>
   <th scope="col">المدة<select aria-label="مدة الدين" value={ageFilter} onChange={e=>setAgeFilter(e.currentTarget.value)}>{ageOptions}</select></th>
   <th scope="col">الملاحظات<input aria-label="بحث في الديون" placeholder="بحث" type="search" value={query} onChange={e=>setQuery(e.currentTarget.value)}/></th>
   <th scope="col">الإجراء</th>
  </tr></thead>
  <tbody>
  {(person?rows.length===0:grouped.size===0)?<tr><td colSpan={8}>لا توجد مبالغ تطابق الاختيار.</td></tr>:null}
  {!person?[...grouped].map(([key,list])=>{
   const profile=profiles.get(key)!;
   const sides=[...new Set(list.map(item=>item.debt.direction==='receivable'?'مدين':'دائن'))];
   const statuses=[...new Set(list.map(item=>labels[item.status]))];
   const periods=list.flatMap(item=>item.period?[item.period.totalMonths]:[]);
   const notes=list.some(item=>financeVisibleNote(item.debt.note));
   return <tr key={key} data-testid="finance-person-row">
    <th scope="row">{profile.name}</th>
    <td>{sides.join(' / ')||'—'}</td>
    <td>{renderAmounts(list,r=>r.origin?.amountMinor??0)}</td>
    <td>{renderAmounts(list,r=>r.paid)}</td>
    <td>{renderAmounts(list,r=>r.remaining)}{statuses.length?<small>{statuses.join(' · ')}</small>:null}</td>
    <td>{periods.length?`${Math.min(...periods)===Math.max(...periods)?Math.max(...periods):`${Math.min(...periods)}–${Math.max(...periods)}`} شهر`:'—'}</td>
    <td>{notes?'عرض في السجل':'—'}</td>
    <td><button className="nf-button" type="button" onClick={()=>openPerson(key)}>فتح السجل</button></td>
   </tr>;
  }):rows.map(r=>{const age=r.status==='paid'?'paid':!r.origin?'cancelled':(r.period?.totalMonths??0)>=9?'red':(r.period?.totalMonths??0)>=6?'orange':'yellow';return <tr key={r.debt.id}>
 <th scope="row">{r.debt.person}</th>
 <td data-label="الصفة"><span className="nf-badge">{r.debt.direction==='receivable'?'مدين':'دائن'}</span></td>
 <td data-label="الدين"><strong className="nf-ledger-money"><FinanceAmount value={r.origin?.amountMinor??0} currency={r.debt.currency}/></strong><time className="nf-ledger-date" dateTime={r.origin?.date}>{r.origin?.date??'ملغى'}</time></td>
 <td data-label="السداد"><strong className="nf-ledger-money"><FinanceAmount value={r.paid} currency={r.debt.currency}/></strong>{r.payments.length?<><time className="nf-ledger-date" dateTime={r.end}>آخر دفعة: {r.end}</time><details className="nf-ledger-payments"><summary>دفعات السداد ({r.payments.length})</summary><ol>{r.payments.map(e=><li key={e.id}><div><strong><FinanceAmount value={e.amountMinor} currency={r.debt.currency}/></strong><time dateTime={e.date}>{e.date}</time></div>{e.note?<FinanceNote note={e.note}/>:null}<button className="nf-button" type="button" disabled={busy} onClick={()=>onEditPayment(e.id)}>تعديل الدفعة</button><FinanceCorrections entry={e}/></li>)}</ol></details></>:<small>لا توجد دفعات</small>}</td>
 <td data-label="المتبقي"><strong className="nf-ledger-money nf-ledger-remaining"><FinanceAmount value={r.remaining} currency={r.debt.currency}/></strong><span className={`nf-payment-state ${r.status}`}>{r.status==='paid'?'✓ ':''}{labels[r.status]}</span></td>
 <td data-label="المدة والحالة"><span className={`nf-ledger-age age-${age}`}>{r.origin?debtDuration(r.origin.date,r.end):'—'}</span><small>{r.status==='paid'?'تم السداد':!r.origin?'ملغى':`${r.period?.totalMonths??0} شهر منذ الدين`}</small></td>
 <td data-label="الملاحظات" className="nf-ledger-note"><FinanceNote note={r.debt.note}/>{r.debt.dueDate?<small>الاستحقاق: <time className="nf-ledger-date" dateTime={r.debt.dueDate}>{r.debt.dueDate}</time></small>:<small>بدون موعد استحقاق</small>}</td>
 <td data-label="الإجراء" className="nf-ledger-actions"><FinanceCorrections entry={r.origin}/><button className="nf-button" type="button" disabled={busy||!r.origin} onClick={()=>onEditDebt(r.debt.id)}>تعديل المبلغ</button><button className="nf-button" type="button" disabled={busy||!r.origin||r.remaining===0} onClick={()=>onRepay(r.debt.id)}>{r.debt.direction==='receivable'?'تسجيل تحصيل':'تسجيل سداد'}</button></td>
 </tr>;})}</tbody></table></div>

 </>}
 </section>;
}


function FinanceCenter({ledger,busy,onCommand,today}:{ledger:FinanceLedger|null;busy:boolean;onCommand:(command:NoorPersonalCommandInput)=>Promise<boolean>;today:string}):ReactElement {
 const [tab,setTab]=useState<'overview'|'entries'|'accounts'|'debts'>('overview');
 const [month,setMonth]=useState(today.slice(0,7));const [query,setQuery]=useState('');const [accountFilter,setAccountFilter]=useState('');const [limit,setLimit]=useState(25);
 const [modal,setModal]=useState<{kind:'person'|'editPerson'|'delete-person'|'archive-person'|'restore-person'|'editDebt'|'editPayment'|'account'|'income'|'expense'|'transfer'|'debt'|'repay'|'void';id:string;debtId?:string;entryId?:string;personId?:string;personName?:string;personNote?:string;expected?:string}|null>(null);
 const [error,setError]=useState('');const [debtCurrency,setDebtCurrency]=useState<'SAR'|'EGP'>('SAR');const panel=useRef<HTMLDivElement>(null);
 const open=(kind:NonNullable<typeof modal>['kind'],extra:{debtId?:string;entryId?:string;personId?:string;personName?:string;personNote?:string;expected?:string}={})=>{setError('');setDebtCurrency('SAR');const entry=kind==='editDebt'?ledger?.entries.find(e=>e.debtId===extra.debtId&&e.kind!=='repay'&&!e.voidedAt):ledger?.entries.find(e=>e.id===extra.entryId);const debt=ledger?.debts.find(d=>d.id===extra.debtId);setModal({kind,id:globalThis.crypto.randomUUID(),...extra,...(entry&&(kind==='editDebt'||kind==='editPayment')?{expected:financeEditToken(entry,kind==='editDebt'?debt:undefined)}:{})});};
 const close=()=>{if(!busy)setModal(null);};
 useEffect(()=>{if(!modal)return;const previous=document.body.style.overflow;const opener=document.activeElement as HTMLElement;document.body.style.overflow='hidden';panel.current?.querySelector<HTMLElement>('input,select,textarea,button')?.focus();return()=>{document.body.style.overflow=previous;if(opener?.isConnected)opener.focus();};},[modal?.id]);
 useEffect(()=>setLimit(25),[month,query,accountFilter]);
 if(!ledger)return <div className="nf-empty"><h2>المالية غير متاحة حاليًا</h2><p>أعد تحميل الصفحة للمحاولة مجددًا.</p></div>;
 const summary=financeSummary(ledger,month||undefined);
 const accountName=(id:string|null)=>ledger.accounts.find(a=>a.id===id)?.name ?? 'بدون حركة نقدية';
 const debtName=(id:string|null)=>ledger.debts.find(d=>d.id===id)?.person ?? '';
 const selectedDebt=ledger.debts.find(d=>d.id===modal?.debtId);
 const selectedEntry=ledger.entries.find(e=>e.id===modal?.entryId);
 const editEntry=modal?.kind==='editDebt'?ledger.entries.find(e=>e.debtId===modal.debtId&&e.kind!=='repay'&&!e.voidedAt):selectedEntry;
 const entries=ledger.entries.filter(e=>(!month || e.date.startsWith(month))&&(!accountFilter || e.accountId===accountFilter || e.targetAccountId===accountFilter)&&(!query || `${e.category} ${e.note} ${accountName(e.accountId)} ${debtName(e.debtId)}`.includes(query.trim()))).slice().sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
 const totalFor=(kind:'savings'|'emergency')=>ledger.accounts.filter(a=>a.kind===kind).reduce((n,a)=>n+(summary.balances[a.id]??0),0);
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy||!modal)return;
  const form=event.currentTarget,data=new FormData(form);const text=(key:string)=>String(data.get(key)??'').trim();
  if(modal.kind==='editDebt'||modal.kind==='editPayment'){
   const amountMinor=parseMoneyInput(text('amount'));if(!editEntry||!amountMinor){setError('اكتب مبلغًا صحيحًا أكبر من صفر.');return;}
   const common={id:modal.id,amountMinor,date:text('date'),note:text('note'),reason:text('reason')};
   const operation:FinanceOperation=modal.kind==='editDebt'?{...common,action:'edit-debt',debtId:modal.debtId!,expected:modal.expected??'',dueDate:text('dueDate')||null}:{...common,action:'edit-payment',entryId:modal.entryId!,expected:modal.expected??''};
   setError('');if(await onCommand({type:'finance',operation}))setModal(null);else setError('تعذر التصحيح. راجع المدفوع والرصيد والتاريخ، أو أعد فتح البيانات إذا تغيرت.');return;
  }
  if(modal.kind==='delete-person'||modal.kind==='archive-person'||modal.kind==='restore-person'){
   const ok=await onCommand({type:'finance',operation:{action:modal.kind,id:modal.id,personId:modal.personId??null,expectedName:modal.personName??''}});
   if(ok)setModal(null);else setError('تعذر تعديل سجل الشخص. راجع أحدث البيانات وحاول مرة أخرى.');
   return;
  }
  if(modal.kind==='editPerson'){setError('');if(await onCommand({type:'finance',operation:{action:'edit-person',id:modal.id,personId:modal.personId??null,expectedName:modal.personName??'',expectedNote:modal.personNote??'',name:text('name'),note:text('note')}}))setModal(null);else setError('تعذر التعديل. قد يكون الاسم مستخدمًا أو تغيرت البيانات؛ أعد فتح الملف وحاول مجددًا.');return;}
  if(modal.kind==='person'){setError('');if(await onCommand({type:'finance',operation:{action:'create-person',id:modal.id,name:text('name'),note:text('note')}}))setModal(null);else setError('تعذر الحفظ. تحقق من الاسم؛ قد يكون الشخص مسجلًا بالفعل.');return;}
  const amount=parseMoneyInput(text('amount')||'0');if(amount===null || (modal.kind!=='account' && modal.kind!=='void' && amount===0)){setError('اكتب مبلغًا صحيحًا بحد أقصى منزلتين عشريتين.');return;}
  let operation:FinanceOperation;
  if(modal.kind==='account')operation={action:'create-account',id:modal.id,name:text('name'),kind:text('accountKind') as 'cash'|'bank'|'savings'|'emergency',openingMinor:amount,date:text('date')};
  else if(modal.kind==='debt')operation={action:'create-debt',currency:debtCurrency,...(modal.personId?{personId:modal.personId}:{}),id:modal.id,person:modal.personName??text('person'),direction:text('direction') as 'receivable'|'payable',amountMinor:amount,date:text('date'),dueDate:text('dueDate')||null,accountId:debtCurrency==='EGP'?null:text('accountId')||null,note:text('note')};
  else if(modal.kind==='repay')operation={action:'settle-debt',id:modal.id,debtId:modal.debtId!,amountMinor:amount,date:text('date'),accountId:text('accountId')||null,note:text('note')};
  else if(modal.kind==='void')operation={action:'void-entry',id:modal.id,entryId:modal.entryId!,reason:text('reason')};
  else operation={action:'record-entry',id:modal.id,kind:modal.kind,amountMinor:amount,date:text('date'),accountId:text('accountId'),targetAccountId:modal.kind==='transfer'?text('targetAccountId'):null,debtId:null,category:modal.kind==='transfer'?'تحويل بين الحسابات':text('category'),note:text('note')};
  if(operation.action==='settle-debt'&&amount>(summary.outstanding[operation.debtId]??0)){setError('المبلغ أكبر من المتبقي من الدين.');return;}
  if(operation.action==='record-entry'){
   if(operation.kind==='transfer' && operation.accountId===operation.targetAccountId){setError('اختر حسابين مختلفين للتحويل.');return;}
   if((operation.kind==='expense'||operation.kind==='transfer'||operation.kind==='repay'&&selectedDebt?.direction==='payable')&&amount>(summary.balances[operation.accountId]??0)){setError('رصيد الحساب لا يكفي لهذه الحركة.');return;}
   if(operation.kind==='repay'&&amount>(summary.outstanding[operation.debtId!]??0)){setError('المبلغ أكبر من المتبقي من الدين.');return;}
  }
  setError('');if(await onCommand({type:'finance',operation}))setModal(null);else setError('تعذر تأكيد الحفظ. راجع الرصيد والتاريخ، أو أعد المحاولة. مدخلاتك ما زالت محفوظة هنا.');
 };
 const accountOptions=ledger.accounts.map(a=><option key={a.id} value={a.id}>{a.name} — {moneyLabel(summary.balances[a.id]??0)}</option>);
 const personAction=modal?.kind==='delete-person'||modal?.kind==='archive-person'||modal?.kind==='restore-person';
 const summaryCards=[['الرصيد في كل الحسابات',summary.totalMinor],['دخل الفترة',summary.incomeMinor],['مصروفات الفترة',summary.expenseMinor],['صافي دخل الفترة',summary.incomeMinor-summary.expenseMinor],['مدين',summary.receivableMinor],['دائن',summary.payableMinor],['الادخار',totalFor('savings')],['الطوارئ',totalFor('emergency')]] as const;
 return <section className="nf" data-testid="finance-center-r68"><header className="nf-heading"><div><h2>المالية</h2></div><button className="nf-button" disabled={busy} onClick={()=>open('account')} type="button">+ حساب أو صندوق</button></header>
  <nav className="nf-tabs" aria-label="أقسام المالية">{([['overview','نظرة عامة'],['entries','الحركات'],['accounts','الحسابات والصناديق'],['debts','الدائن والمدين']] as const).map(([id,label])=><button key={id} aria-current={tab===id?'page':undefined} className={tab===id?'is-active':''} onClick={()=>setTab(id)} type="button">{label}</button>)}</nav>
  <div className="nf-toolbar"><div className="nf-actions"><button className="nf-button primary" disabled={busy||!ledger.accounts.length} onClick={()=>open('income')} type="button">+ دخل</button><button className="nf-button" disabled={busy||!ledger.accounts.length} onClick={()=>open('expense')} type="button">− مصروف</button><button className="nf-button" disabled={busy||ledger.accounts.length<2} onClick={()=>open('transfer')} type="button">تحويل</button><button className="nf-button" disabled={busy} onClick={()=>{setTab('debts');open('person');}} type="button">+ شخص</button></div><label className="nf-period">الفترة <input aria-label="شهر التقرير المالي" type="month" value={month} onChange={e=>setMonth(e.currentTarget.value)}/></label></div>
  {!ledger.accounts.length ? <div className="nf-empty"><h3>ابدأ بحسابك الأول</h3><p>أضف النقدي أو البنك، ثم أنشئ صندوق الادخار والطوارئ عند الحاجة. الرصيد الافتتاحي لا يُحتسب دخلًا.</p><button className="nf-button primary" onClick={()=>open('account')} type="button">إضافة حساب</button></div>:null}
  {tab==='overview'?<><div className="nf-metrics">{summaryCards.map(([label,value],i)=><article key={label} className={i===0?'nf-metric featured':'nf-metric'}><span>{label}</span><strong><FinanceAmount value={value}/></strong></article>)}</div><NoorContextHelp label="مساعدة: الأرصدة والديون والصناديق تُعرض">الأرصدة والديون والصناديق تُعرض حتى آخر حركة مسجلة. الدخل والمصروفات والصافي تخص الفترة المحددة. الصناديق جزء من إجمالي الرصيد؛ والتحويل والسداد لا يُحسبان دخلًا أو مصروفًا. أرقام النظرة العامة بالريال فقط؛ إجماليات الجنيه منفصلة في سجل الديون.</NoorContextHelp></>:null}
  {tab==='accounts'?<div className="nf-account-grid">{ledger.accounts.map(a=><article className="nf-account" key={a.id}><span className="nf-badge">{FINANCE_ACCOUNT_LABELS[a.kind]}</span><h3>{a.name}</h3><strong><FinanceAmount value={summary.balances[a.id]??0}/></strong><p>افتتاحي: {moneyLabel(a.openingMinor)} · {a.date}</p><button className="nf-button" onClick={()=>{setAccountFilter(a.id);setTab('entries');}} type="button">عرض الحركات</button></article>)}</div>:null}
  {tab==='debts'?<DebtRegister ledger={ledger} today={today} busy={busy} onRepay={id=>open('repay',{debtId:id})} onAddPerson={()=>open('person')} onManagePerson={(person,hasRecords)=>open(person.archived?'restore-person':hasRecords?'archive-person':'delete-person',{personName:person.name,...(person.id?{personId:person.id}:{})})} onEditDebt={id=>open('editDebt',{debtId:id})} onEditPayment={id=>open('editPayment',{entryId:id})} onEditPerson={person=>open('editPerson',{personName:person.name,personNote:person.note,...(person.id?{personId:person.id}:{})})} onAddDebt={person=>open('debt',{personName:person.name,...(person.id?{personId:person.id}:{})})}/>:null}
  {tab==='overview'||tab==='entries'?<section className="nf-transactions"><div className="nf-list-heading"><h3>{tab==='overview'?'آخر الحركات في الفترة':'سجل الحركات'}</h3><div><input aria-label="بحث في الحركات المالية" placeholder="بحث بالوصف أو الشخص" value={query} onChange={e=>setQuery(e.currentTarget.value)}/><select aria-label="تصفية الحساب المالي" value={accountFilter} onChange={e=>setAccountFilter(e.currentTarget.value)}><option value="">كل الحسابات</option>{ledger.accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div></div>
  {entries.length===0?<p className="nf-empty">لا توجد حركات تطابق الفترة والبحث.</p>:entries.slice(0,tab==='overview'?5:limit).map(e=><article className={`nf-entry${e.voidedAt?' is-void':''}`} key={e.id}><div><span className="nf-badge">{FINANCE_KIND_LABELS[e.kind]}</span><strong>{e.category}{e.debtId?` · ${debtName(e.debtId)}`:''}</strong><p>{e.date} · {accountName(e.accountId)}{e.targetAccountId?` ← ${accountName(e.targetAccountId)}`:''}</p>{e.note?<FinanceNote note={e.note}/>:null}{e.voidedAt?<p>ملغاة للتصحيح: {e.voidReason}</p>:null}</div><div className="nf-entry-amount"><strong><FinanceAmount value={e.amountMinor} currency={ledger.debts.find(d=>d.id===e.debtId)?.currency}/></strong>{!e.voidedAt?<button className="nf-link" disabled={busy} onClick={()=>open('void',{entryId:e.id})} type="button">إلغاء للتصحيح</button>:<span>ملغاة</span>}</div></article>)}
  {tab==='entries'&&entries.length>limit?<button className="nf-button" onClick={()=>setLimit(limit+25)} type="button">عرض المزيد</button>:null}</section>:null}
  {modal?createPortal(<div className="nf-backdrop" onClick={e=>{if(e.target===e.currentTarget)close();}}><div role="dialog" aria-modal="true" aria-label={personAction?'إدارة ملف الشخص':'تسجيل حركة مالية'} className="nf-dialog" ref={panel} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const nodes=Array.from(panel.current?.querySelectorAll<HTMLElement>('input:not(:disabled),textarea:not(:disabled),select:not(:disabled),button:not(:disabled)')??[]);if(!nodes.length){e.preventDefault();return;}if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus();}}}}><h2>{modal.kind==='delete-person'?'حذف الشخص':modal.kind==='archive-person'?'أرشفة الشخص':modal.kind==='restore-person'?'استعادة الشخص':({editDebt:'تعديل مبلغ الدين',editPayment:'تعديل دفعة السداد',editPerson:'تعديل الشخص',person:'إضافة شخص',account:'إضافة حساب أو صندوق',income:'تسجيل دخل',expense:'تسجيل مصروف',transfer:'تحويل بين الحسابات',debt:'تسجيل دين',repay:selectedDebt?.direction==='receivable'?'تحصيل من مدين':'سداد لدائن',void:'إلغاء حركة للتصحيح'})[modal.kind]}</h2>
  <form onSubmit={e=>{void submit(e);}}><fieldset disabled={busy}>
   {personAction?<p><strong>{modal.personName}</strong><br/>{modal.kind==='delete-person'?'سيُحذف ملف الشخص نهائيًا من سجل الأشخاص.':modal.kind==='archive-person'?'سيُخفى الشخص من القائمة النشطة. تبقى ديونه ودفعاته في السجل المالي، ويمكن استعادته.':'سيظهر الشخص مجددًا في القائمة النشطة.'}</p>:(modal.kind==='editDebt'||modal.kind==='editPayment'?<><p className="nf-help">يُحفظ التصحيح في السجل. العملة والاتجاه والحساب تظل كما هي؛ الأرصدة تتحدث بقيمة التصحيح.</p><label>المبلغ<input name="amount" dir="ltr" inputMode="decimal" required defaultValue={editEntry?String(editEntry.amountMinor/100):''}/></label><GregorianDateInput id="edit-finance-date" name="date" label="التاريخ الميلادي" required defaultValue={editEntry?.date??today} max={today}/>{modal.kind==='editDebt'?<GregorianDateInput id="edit-finance-due" name="dueDate" label="الاستحقاق (اختياري)" defaultValue={selectedDebt?.dueDate??''}/>:null}<label>ملاحظة<textarea dir="rtl" name="note" maxLength={1000} defaultValue={modal.kind==='editDebt'?selectedDebt?.note:editEntry?.note}/></label><label>سبب التصحيح<textarea dir="rtl" name="reason" required maxLength={500}/></label></>:modal.kind==='person'||modal.kind==='editPerson'?<><label>اسم الشخص / الجهة<input name="name" required maxLength={100} defaultValue={modal.kind==='editPerson'?modal.personName:''}/></label><label>ملاحظات الشخص (اختياري)<textarea dir="rtl" name="note" maxLength={1000} rows={2} defaultValue={modal.kind==='editPerson'?modal.personNote:''}/></label><NoorContextHelp label="مساعدة: داخل ملف الشخص تستطيع">داخل ملف الشخص تستطيع إضافة عدة مبالغ ودفعات سداد، مع فصل العملات.</NoorContextHelp></>:modal.kind==='void'?<><p>{selectedEntry?`${FINANCE_KIND_LABELS[selectedEntry.kind]} · ${moneyLabel(selectedEntry.amountMinor,ledger.debts.find(d=>d.id===selectedEntry.debtId)?.currency)}`:''}</p><p className="nf-help">سيُعكس أثر الحركة على الأرصدة، ويبقى أصلها وسبب الإلغاء في السجل. لا يمكن إلغاء أصل دين قبل إلغاء دفعاته، أو إلغاء حركة إذا تسبب ذلك في رصيد سالب.</p><label>سبب التصحيح<textarea dir="rtl" name="reason" required maxLength={500} rows={3}/></label></>:<>
   {modal.kind==='account'?<><label>اسم الحساب<input name="name" required maxLength={60} placeholder="مثال: الحساب البنكي"/></label><label>النوع<select name="accountKind" defaultValue="cash">{Object.entries(FINANCE_ACCOUNT_LABELS).map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label></>:null}
   {modal.kind==='debt'?<><label>الاسم / الجهة<input name="person" required maxLength={100} defaultValue={modal.personName??''} readOnly={!!modal.personName}/></label><label>صفة الطرف<select name="direction" defaultValue="receivable"><option value="receivable">مدين — مستحق لك</option><option value="payable">دائن — مستحق عليك</option></select></label></>:null}
   {modal.kind==='repay'?<p>{selectedDebt?.person} · المتبقي {moneyLabel(summary.outstanding[modal.debtId!]??0,selectedDebt?.currency)}</p>:null}
   {modal.kind==='debt'?<label>العملة<select name="debtCurrency" value={debtCurrency} onChange={e=>setDebtCurrency(e.currentTarget.value as 'SAR'|'EGP')}><option value="SAR">ريال سعودي</option><option value="EGP">جنيه مصري</option></select></label>:null}
   <label>{modal.kind==='account'?'الرصيد الافتتاحي':'المبلغ'} ({(modal.kind==='debt'?debtCurrency:modal.kind==='repay'?selectedDebt?.currency:'SAR')==='EGP'?'ج.م':'ر.س'})<input name="amount" dir="ltr" inputMode="decimal" required defaultValue={modal.kind==='account'?'0':''} placeholder="0.00" autoComplete="off"/></label>
   <GregorianDateInput id="finance-date" name="date" label={modal.kind==='account'?'تاريخ الرصيد الافتتاحي الميلادي':'تاريخ الحركة الميلادي'} required defaultValue={today} max={today}/>
   {modal.kind!=='account'?<label>{modal.kind==='debt'?'أثر الدين على الحساب':modal.kind==='transfer'?'من حساب':'الحساب'}<select name="accountId" required={modal.kind!=='debt'&&modal.kind!=='repay'} defaultValue={modal.kind==='debt'||modal.kind==='repay'?'':ledger.accounts[0]?.id??''}>{modal.kind==='debt'||modal.kind==='repay'?<option value="">{modal.kind==='debt'?'دين سابق — بدون تغيير الرصيد':'سداد خارج الحسابات المسجلة'}</option>:null}{(modal.kind==='debt'?debtCurrency:modal.kind==='repay'?selectedDebt?.currency:'SAR')==='EGP'?null:accountOptions}</select>{modal.kind==='repay'?<small>بدون حساب: تسجيل سداد سابق أو خارج الحسابات فقط، دون تغيير أرصدة الحسابات. اختيار حساب يربط الدفعة برصيده، وبنفس العملة.</small>:null}{modal.kind==='debt'?<small>اختيار حساب يعني أن المبلغ صُرف منه إذا كان الطرف مدينًا، أو أُضيف إليه إذا كان الطرف دائنًا.</small>:null}</label>:null}
   {modal.kind==='transfer'?<><label>إلى حساب / صندوق<select name="targetAccountId" required defaultValue={ledger.accounts[1]?.id??''}>{accountOptions}</select></label><NoorContextHelp label="مساعدة: هذا تحويل داخلي">هذا تحويل داخلي، ولن يُحتسب مصروفًا أو دخلًا.</NoorContextHelp></>:null}
   {modal.kind==='income'||modal.kind==='expense'?<label>الفئة<input name="category" list="nf-categories" required maxLength={60} defaultValue={modal.kind==='income'?'راتب':''}/><datalist id="nf-categories">{(modal.kind==='income'?['راتب','عمل حر','دخل آخر']:['طعام','سكن','مواصلات','صحة','تعليم','التزامات','مصروف آخر']).map(x=><option value={x} key={x}/>)}</datalist></label>:null}
   {modal.kind==='debt'?<GregorianDateInput id="finance-due-date" name="dueDate" label="تاريخ الاستحقاق الميلادي (اختياري)"/>:null}
   {modal.kind!=='account'?<label>ملاحظة (اختياري)<textarea dir="rtl" name="note" maxLength={1000} rows={2}/></label>:<NoorContextHelp label="مساعدة: الرصيد الافتتاحي يُستخدم">الرصيد الافتتاحي يُستخدم لبدء المتابعة ولا يدخل ضمن الدخل.</NoorContextHelp>}
  </>)}
  <div className="nf-modal-actions"><button className="nf-button" onClick={close} type="button">إلغاء</button><button className={`nf-button primary${modal.kind==='delete-person'?' nf-danger':''}`} type="submit">{busy?'جارٍ الحفظ…':modal.kind==='void'?'تأكيد الإلغاء':modal.kind==='delete-person'?'تأكيد الحذف':modal.kind==='archive-person'?'تأكيد الأرشفة':modal.kind==='restore-person'?'تأكيد الاستعادة':'حفظ'}</button></div></fieldset>{error?<p role="alert" className="nf-error">{error}</p>:null}</form></div></div>,document.body):null}
 </section>;
}

function HistoricalEventsManager({events=[],busy,onCommand}:{events?:WorkspaceViewModel["historicalEvents"];busy:boolean;onCommand:(command:NoorPersonalCommandInput)=>Promise<boolean>}):ReactElement{
  const [editing,setEditing]=useState<NonNullable<WorkspaceViewModel["historicalEvents"]>[number]|null>(null);
  const [calendar,setCalendar]=useState<"gregorian"|"hijri">("gregorian");
  const [year,setYear]=useState("");const [month,setMonth]=useState("1");const [day,setDay]=useState("1");const [title,setTitle]=useState("");const [details,setDetails]=useState("");const [source,setSource]=useState("");const [enabled,setEnabled]=useState(true);const [error,setError]=useState("");
  useEffect(()=>{if(!editing){setCalendar("gregorian");setYear("");setMonth("1");setDay("1");setTitle("");setDetails("");setSource("");setEnabled(true);return;}setCalendar(editing.calendar);setYear(editing.year===null?"":String(editing.year));setMonth(String(editing.month));setDay(String(editing.day));setTitle(editing.title);setDetails(editing.details);setSource(editing.source);setEnabled(editing.enabled);},[editing]);
  const submit=async(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();setError("");const payload={calendar,year:year.trim()?Number(year):null,month:Number(month),day:Number(day),title:title.trim(),details:details.trim(),source:source.trim(),enabled};if(!payload.title||!Number.isInteger(payload.month)||!Number.isInteger(payload.day)||(payload.year!==null&&!Number.isInteger(payload.year))){setError("أكمل عنوان التاريخ والحدث بشكل صحيح.");return;}const command:NoorPersonalCommandInput=editing?{type:"update-historical-event",eventId:editing.id,expectedUpdatedAt:editing.updatedAt,...payload}:{type:"create-historical-event",id:globalThis.crypto?.randomUUID?.()??`event-${Date.now()}`,...payload};if(await onCommand(command))setEditing(null);else setError("تعذر حفظ الحدث. حدّث القائمة ثم أعد المحاولة.");};
  const remove=async(event:NonNullable<WorkspaceViewModel["historicalEvents"]>[number])=>{if(!window.confirm(`حذف الحدث «${event.title}»؟`))return;await onCommand({type:"delete-historical-event",eventId:event.id,expectedUpdatedAt:event.updatedAt});};
  return <section className="np-cc-events" aria-label="الأحداث التاريخية الشخصية"><div className="np-cc-title"><div><h2>الأحداث التاريخية الشخصية<NoorContextHelp>سجلاتك الشخصية مستقلة عن الأحداث التاريخية العامة.</NoorContextHelp></h2></div><button className="np-cc-button primary" type="button" disabled={busy} onClick={()=>setEditing(null)}>حدث جديد</button></div><form onSubmit={event=>{void submit(event);}}><label>التقويم<select value={calendar} onChange={e=>setCalendar(e.currentTarget.value as "gregorian"|"hijri")} disabled={busy}><option value="gregorian">ميلادي</option><option value="hijri">هجري</option></select></label><label>السنة (اختياري)<input inputMode="numeric" value={year} onChange={e=>setYear(e.currentTarget.value)} disabled={busy}/></label><label>الشهر<input inputMode="numeric" min={1} max={12} value={month} onChange={e=>setMonth(e.currentTarget.value)} disabled={busy} required/></label><label>اليوم<input inputMode="numeric" min={1} max={31} value={day} onChange={e=>setDay(e.currentTarget.value)} disabled={busy} required/></label><label>العنوان<input maxLength={160} value={title} onChange={e=>setTitle(e.currentTarget.value)} disabled={busy} required/></label><label>التفاصيل (اختياري)<textarea dir="rtl" maxLength={2000} value={details} onChange={e=>setDetails(e.currentTarget.value)} disabled={busy}/></label><label>المصدر أو الرابط (اختياري)<input maxLength={500} value={source} onChange={e=>setSource(e.currentTarget.value)} disabled={busy}/></label><label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.currentTarget.checked)} disabled={busy}/> مفعّل</label><div><button className="np-cc-button primary" type="submit" disabled={busy}>{editing?"حفظ التعديل":"إضافة الحدث"}</button>{editing?<button className="np-cc-button" type="button" onClick={()=>setEditing(null)}>إلغاء</button>:null}</div>{error?<p role="alert" className="np-action-error">{error}</p>:null}</form><div>{events?.length?<>{events.map(event=><article key={event.id}><strong>{event.title}</strong><small>{event.calendar==="gregorian"?"ميلادي":"هجري"} · {event.year??"كل عام"}/{event.month}/{event.day}{event.source?` · ${event.source}`:""}</small><div><button type="button" disabled={busy} onClick={()=>setEditing(event)}>تعديل</button><button type="button" disabled={busy} onClick={()=>{void remove(event);}}>حذف</button></div></article>)}</>:<p>لا توجد أحداث شخصية محفوظة.</p>}</div></section>;
}

type ControlSection="tools"|"settings"|"Habit"|"Task"|"appearance"|"finance"|"categories"|"ordering"|"weights"|"statistics"|"location"|"account"|"reminders"|"historical-events";

function ControlCenter({pendingDefinitionIds=[], busy, orderingPending=false, initialCountdownCreate=false, initialSection="Habit", onSectionChanged, workspace, executions, onCommand, onLogout, logoutPending, onReconnect, reconnecting, defaultStartDate, appearance, onAppearance, timeZone, timePreferences, onTimePreferences, onLocationCommit }: {pendingDefinitionIds?:readonly string[]; busy: boolean; onLogout:()=>void; logoutPending:boolean; onReconnect:()=>void; reconnecting:boolean; orderingPending?:boolean; initialCountdownCreate?:boolean; initialSection?:ControlSection; onSectionChanged?:(section:string)=>void; workspace: WorkspaceViewModel | null; executions: readonly ExecutionItem[]; onCommand: (command: NoorPersonalCommandInput) => Promise<boolean>; defaultStartDate: string; appearance: NoorAppearance; onAppearance: (value: NoorAppearance) => void; timeZone:string;timePreferences:NoorR232Preferences;onTimePreferences:(value:NoorR232Preferences)=>void;onLocationCommit:(city:NoorR232City)=>Promise<boolean> }): ReactElement {
  const [section,setSection] = useState<ControlSection>(initialCountdownCreate?"Task":initialSection);
  useEffect(()=>{onSectionChanged?.(section);},[section]);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("active");
  const [categoryFilter,setCategoryFilter]=useState("all");
  const [selectedId,setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if(!selectedId)return;
    const timer=window.setTimeout(()=>{
      const panel=document.getElementById(`np-detail-${selectedId}`);
      if(panel&&typeof panel.scrollIntoView==="function"){
        const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        panel.scrollIntoView({block:"nearest",inline:"nearest",behavior:reduce?"auto":"smooth"});
      }
    },0);
    return ()=>window.clearTimeout(timer);
  },[selectedId]);

  const [creating,setCreating] = useState(initialCountdownCreate);
  const [quickCountdown,setQuickCountdown]=useState(initialCountdownCreate);
  const [editing,setEditing] = useState<DefinitionItem|undefined>(undefined);
  const [formSession,setFormSession] = useState(0);
  const [formError,setFormError] = useState<string | null>(null);
  const [definitionSaving,setDefinitionSaving]=useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [modalViewport,setModalViewport]=useState<{top:number;height:number}|null>(null);
  useEffect(()=>{
    if(!creating)return;
    const update=()=>{const viewport=window.visualViewport;setModalViewport({top:Math.max(0,viewport?.offsetTop??0),height:Math.max(120,Math.round(viewport?.height??window.innerHeight))});};
    update();
    window.addEventListener("resize",update);
    window.visualViewport?.addEventListener("resize",update);
    window.visualViewport?.addEventListener("scroll",update);
    return()=>{window.removeEventListener("resize",update);window.visualViewport?.removeEventListener("resize",update);window.visualViewport?.removeEventListener("scroll",update);};
  },[creating]);
  useEffect(() => {
    if (!creating) return;
    const opener=document.activeElement as HTMLElement | null;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    dialogRef.current?.querySelector<HTMLInputElement>("#definition-title")?.focus();
    return () => { document.body.style.overflow=previousOverflow;if(opener?.isConnected)opener.focus(); };
  }, [creating]);
  const closeCreate = () => { if(!busy&&!definitionSaving)setCreating(false); };
  const trapDialogKeys = (event: import("react").KeyboardEvent<HTMLDivElement>) => {
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();closeCreate();return;}
    if(event.key!=="Tab")return;
    const nodes=Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary,[tabindex="0"]')??[]).filter(node=>{
      const collapsed=node.closest("details:not([open])");
      return !collapsed||collapsed.firstElementChild===node;
    });
    const first=nodes[0],last=nodes[nodes.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  };

  const [confirmArchive,setConfirmArchive] = useState<string | null>(null);
  const [deleteId,setDeleteId]=useState<string|null>(null);
  const definitions = workspace?.definitions ?? [];
  const kind = section === "Task" ? "Task" : "Habit";
  const currentExecution = (id: string) => executions.find(item => item.definitionId === id);
  const all = definitions.filter(item => item.kind === kind);
  const categoryOptions=[...new Set(all.filter(item=>item.kind==="Habit").map(item=>item.category.trim()||"عام"))].sort((a,b)=>{
    const ranks=workspace?.categories??[],left=ranks.indexOf(a),right=ranks.indexOf(b);
    return (left<0?Number.MAX_SAFE_INTEGER:left)-(right<0?Number.MAX_SAFE_INTEGER:right)||a.localeCompare(b,"ar");
  });
  const matches = all.filter(item => {
    const execution = currentExecution(item.id);
    const stateMatch = filter === "all" || (filter === "active" && item.state === "Active") || (filter === "paused" && item.state === "Paused") || (filter === "archived" && item.state === "Archived") || (filter === "completed" && execution?.status === "Completed") || (filter==="sessions" && item.kind==="Task" && !!item.sessionPlan) || (filter==="unfinished" && item.kind==="Task" && item.state==="Active" && execution?.status!=="Completed");
    const needle=query.trim().toLocaleLowerCase("ar");
    return stateMatch && (kind!=="Habit"||categoryFilter==="all"||item.category.trim()===categoryFilter) && (!needle || `${item.title} ${item.category}`.toLocaleLowerCase("ar").includes(needle));
  });
  const habitGroups=categoryOptions.map(category=>[category,matches.filter(item=>(item.category.trim()||"عام")===category)] as const).filter(([,items])=>items.length>0);
  const selected=matches.find(item=>item.id===selectedId) ?? null;
  const persistedDefinitions=definitions.filter(item=>!item.id.startsWith("pending:"));
  const selectedSaving=!!selected&&pendingDefinitionIds.includes(selected.id);
  const changeSection = (value: typeof section) => { setSection(value);setQuery("");setFilter("active");setCategoryFilter("all");setSelectedId(null);setCreating(false);setConfirmArchive(null); };
  const apply = async (command: NoorPersonalCommandInput): Promise<boolean> => { const ok=await onCommand(command);if(command.type==="create-definition"||command.type==="update-definition")setFormError(ok?null:"تعذر الحفظ. راجع البيانات وحاول مرة أخرى.");if(ok){if(command.type==="delete-definition"){setSelectedId(null);setDeleteId(null);}setConfirmArchive(null);if(command.type==="create-definition"||command.type==="update-definition"){setCreating(false);setEditing(undefined);};}return ok; };
  const sectionDetails:Record<ControlSection,{label:string;description:string}>={
    tools:{label:"أدوات نور",description:"كل ما تحتاجه لتنظيم يومك ومتابعة تقدّمك في مكان واحد."},
    settings:{label:"إعدادات نور",description:"خصّص المظهر والتوقيت وبيانات الحساب بما يناسبك."},
    Habit:{label:"العادات",description:"إدارة العادات النشطة وجداولها وتصنيفاتها."},
    Task:{label:"المهام",description:"إدارة المهام والأهداف والجلسات المسجلة."},
    categories:{label:"التصنيفات",description:"رتّب العادات والمهام داخل مجموعات واضحة."},
    ordering:{label:"تنظيم العرض",description:"حدّد ترتيب الأقسام والعناصر داخل لوحة نور."},
    weights:{label:"الإنجاز والأوزان",description:"اضبط أهمية العادات وقواعد الإنجاز واحتساب الصلوات."},
    statistics:{label:"الإحصائيات",description:"راجع الإنجاز الموزون والتقدّم عبر الأيام."},
    reminders:{label:"التذكيرات",description:"أنشئ مواعيد تذكير مرتبطة بالعادات والمهام المهمة."},
    "historical-events":{label:"الأحداث التاريخية",description:"احفظ المناسبات والأحداث التي تريد متابعتها."},
    finance:{label:"المالية",description:"تابع الحسابات والحركات والالتزامات المالية."},
    appearance:{label:"المظهر",description:"اختر الثيم الذي ترتاح له مع بقاء الكروت واضحة."},
    location:{label:"التوقيت والموقع",description:"اضبط المنطقة الزمنية والمدينة ومواقيت اليوم."},
    account:{label:"الحساب والأمان",description:"راجع بيانات الملف الشخصي وخيارات الحماية."}
  };
  const sectionIcon=(value:ControlSection)=>({tools:"grid",settings:"settings",Habit:"leaf",Task:"check",categories:"layers",ordering:"grid",weights:"mosque",statistics:"bars",reminders:"bell","historical-events":"history",finance:"calendar",appearance:"stars",location:"direction",account:"user"} as const)[value];
  const icon=(value:ControlSection)=><NoorR323Icon name={sectionIcon(value)}/>;
  const accountEnabled=import.meta.env?.VITE_NOOR_ACCOUNT_SELF_SERVICE_ENABLED==="true";
  const settingsSections:readonly ControlSection[]=["settings","appearance","location","ordering","weights","account"];
  const settingsRealm=settingsSections.includes(section);
  const navigationGroups:readonly (readonly [string,readonly (readonly [ControlSection,string])[]])[]=settingsRealm?
    [
      ["تخصيص نور",[["appearance","المظهر"],["location","التوقيت والموقع"]]],
      ["سلوك المنصة",[["ordering","تنظيم العرض"],["weights","الإنجاز والأوزان"],...(accountEnabled?[["account","الحساب والأمان"] as const]:[])]],
    ]:
    [
      ["إدارة اليوم",[["Habit","العادات"],["Task","المهام"],["categories","التصنيفات"]]],
      ["المتابعة",[["reminders","التذكيرات"],["statistics","الإحصائيات"],["historical-events","الأحداث التاريخية"],["finance","المالية"]]],
    ];
  const overviewCards=(section==="settings"?
    (["appearance","location","ordering","weights",...(accountEnabled?["account"]:[])] as ControlSection[]):
    (["Habit","Task","reminders","statistics","categories","historical-events","finance"] as ControlSection[])
  );
  const overviewDetail=(target:ControlSection)=>target==="Habit"?`${definitions.filter(item=>item.kind==="Habit"&&item.state==="Active").length} عادة`:target==="Task"?`${definitions.filter(item=>item.kind==="Task"&&item.state==="Active").length} مهمة`:target==="categories"?`${workspace?.categories?.length??0} تصنيفًا`:"";
  // R135: preserve the existing per-definition edit and safety actions inside cards.
  const renderControlRow=(item:DefinitionItem)=><div className="np-cc-expandable" key={item.id}><button aria-expanded={selected?.id===item.id} aria-controls={`np-detail-${item.id}`} className={`np-cc-row${selected?.id===item.id?" is-selected":""}`} disabled={!item.revisionId&&item.id.startsWith("pending:")} onClick={()=>{setSelectedId(selectedId===item.id?null:item.id);setConfirmArchive(null);}} type="button"><span className="np-cc-row-icon">{icon(item.kind)}</span><span className="np-cc-row-copy"><strong>{item.title}</strong><span>{item.category} · {scheduleLabel(item)}{item.kind==="Task"&&item.measurement?" · المستهدف "+item.measurement.target+" "+item.measurement.unit:""}{item.kind==="Task"&&item.sessionPlan?" · جلسات "+item.sessionPlan.sessions.filter(s=>sessionFinishedR254(s,item.activityLog)).length+"/"+item.sessionPlan.sessions.length:""}</span></span><span className={`np-cc-status ${item.state.toLowerCase()}`}>{item.state==="Paused"?"متوقفة":item.state==="Archived"?"مؤرشفة":currentExecution(item.id)?.status==="Completed"?"مكتملة اليوم":"نشطة"}</span></button>{selected?.id===item.id?<div aria-label="تفاصيل العنصر" className="np-cc-inline-detail" id={`np-detail-${item.id}`}><p className="np-cc-kicker">{selected.kind==="Habit"?"تفاصيل العادة":"تفاصيل المهمة"}</p><h2>{selected.title}</h2><dl><dt>القسم</dt><dd>{selected.category}</dd><dt>الحالة</dt><dd>{selected.state==="Active"?"نشطة":selected.state==="Paused"?"متوقفة مؤقتًا":selected.state==="Stopped"?"متوقفة نهائيًا":"مؤرشفة"}</dd><dt>تاريخ البداية</dt><dd>{selected.startDate}</dd><dt>تاريخ النهاية</dt><dd>{selected.endDate??"غير محدد"}</dd><dt>الجدول</dt><dd>{scheduleLabel(selected)}</dd>{selected.timeOfDay?<><dt>موعد التنفيذ</dt><dd>{selected.timeOfDay}</dd></>:null}<dt>الأهمية</dt><dd>{({Essential:"أساسي",Important:"مهم",Supporting:"داعم",Optional:"اختياري"} as Record<string,string>)[selected.importance]??selected.importance}</dd>{selected.kind==="Task"?<><dt>الوزن في إنجاز اليوم</dt><dd>{selected.weight}</dd><dt>المستهدف</dt><dd>{selected.measurement?`${selected.measurement.target} ${selected.measurement.unit}`:"دون كمية محددة"}</dd>{selected.sessionPlan?<><dt>الجلسات المكتملة</dt><dd>{selected.sessionPlan.sessions.filter(s=>sessionFinishedR254(s,selected.activityLog)).length} من {selected.sessionPlan.sessions.length}</dd><dt>التقدم المسجل</dt><dd>{selected.activityLog.reduce((n,e)=>n+e.amount,0)} {selected.measurement?.unit??""}</dd></>:null}</>:null}</dl>{selected.kind==="Task"&&selected.sessionPlan?<TaskSessionListR254 plan={selected.sessionPlan} log={selected.activityLog} definitionId={selected.id} executionId={selected.state==="Active"&&["Planned","Pending","InProgress"].includes(currentExecution(selected.id)?.status??"")?currentExecution(selected.id)!.id:null} busy={busy} onCommand={onCommand} title={selected.title} unit={selected.measurement?.unit??""} revisionId={selected.revisionId} taskGeneralNote={selected.taskGeneralNote??""} todayDate={defaultStartDate}/>:null}<div className="np-cc-actions">
        <button className="np-cc-button primary" disabled={busy||selectedSaving||!selected.revisionId} type="button" onClick={()=>{setEditing(selected);setQuickCountdown(false);setFormError(null);setFormSession(v=>v+1);setCreating(true);}}>تعديل البيانات والجدول</button>
        {selected.state!=="Archived"?<button className="np-cc-button" disabled={busy||selectedSaving} onClick={()=>{void apply({type:"set-definition-state",definitionId:selected.id,state:selected.state==="Paused"?"Active":"Paused"});}} type="button">{selected.state==="Paused"?"إعادة التشغيل":"إيقاف مؤقت"}</button>:null}
        {selected.kind==="Task"&&selected.state!=="Archived"&&currentExecution(selected.id)?<button className="np-cc-button primary" disabled={busy||selectedSaving||currentExecution(selected.id)?.status==="Suppressed"||
           (!!selected.sessionPlan&&currentExecution(selected.id)?.status!=="Completed"&&
             (selected.sessionPlan.sessions.length===0||
              selected.sessionPlan.sessions.some(s=>!sessionFinishedR254(s,selected.activityLog))||
              !!selected.measurement&&selected.activityLog.reduce((n,e)=>n+e.amount,0)<selected.measurement.target))}
         onClick={()=>{const item=currentExecution(selected.id);if(item)void apply({type:"set-execution-completed",executionId:item.id,completed:item.status!=="Completed"});}} type="button">{currentExecution(selected.id)?.status==="Completed"?"إعادة فتح المهمة":"إنهاء مهمة اليوم"}</button>:selected.kind==="Task"&&selected.state!=="Archived"?<NoorContextHelp label="مساعدة: يظهر زر الإنجاز عندما">يظهر زر الإنجاز عندما يكون للمهمة تنفيذ مجدول اليوم.</NoorContextHelp>:null}
        {selected.state!=="Archived"?<button className="np-cc-button danger" disabled={busy||selectedSaving} onClick={()=>setConfirmArchive(selected.id)} type="button">أرشفة {selected.kind==="Habit"?"العادة":"المهمة"}</button>:<p className="np-cc-help">العنصر مؤرشف، وسجله محفوظ.</p>}
        <button className="np-cc-button danger" disabled={busy||selectedSaving} onClick={()=>{setDeleteId(selected.id);}} type="button">حذف نهائي من قاعدة البيانات</button>

        {confirmArchive===selected.id?<div className="np-cc-confirm" role="alert"><p>أرشفة هذا العنصر؟ سيُحفظ تاريخه.</p><button className="np-cc-button danger" disabled={busy} onClick={()=>{void apply({type:"archive-definition",definitionId:selected.id});}} type="button">تأكيد الأرشفة</button><button className="np-cc-button" disabled={busy} onClick={()=>setConfirmArchive(null)} type="button">إلغاء</button></div>:null}
      </div></div>:null}</div>;
  return <div className="np-cc-shell" data-testid="control-center-r65">
    <NoorBrandHeader scope="personal" />
    <header className="np-cc-header np-r356-control-header"><div className="np-cc-heading"><div className="np-logo-frame np-cc-header-logo"><img alt="شعار NOOR Personal" className="np-platform-logo" src={NOOR_BRAND.personal.entryLogo} /></div><div className="np-cc-heading-copy"><h1 className="np-control-title">{section==="account"?"الملف الشخصي":section==="tools"?"الأدوات":section==="settings"?"الإعدادات":sectionDetails[section].label}</h1></div></div></header>
    <section className="np-card np-control np-cc"><div className="np-cc-layout">
      <nav aria-label={settingsRealm?"أقسام الإعدادات":"أقسام الأدوات"} className={`np-cc-nav np-r356-control-nav ${settingsRealm?"np-r357-settings-nav":"np-r357-tools-nav"}`}><button aria-current={section===(settingsRealm?"settings":"tools")?"page":undefined} className={`np-cc-nav-item np-r356-nav-home${section===(settingsRealm?"settings":"tools")?" is-selected":""}`} onClick={()=>changeSection(settingsRealm?"settings":"tools")} type="button">{icon(settingsRealm?"settings":"tools")}<span>{settingsRealm?"الإعدادات":"كل الأدوات"}</span></button>{navigationGroups.map(([group,items])=><section className="np-r356-nav-group" aria-label={group} key={group}><p>{group}</p>{items.map(([id,label])=><button aria-current={section===id?"page":undefined} className={`np-cc-nav-item${section===id?" is-selected":""}`} key={id} onClick={event=>{changeSection(id);event.currentTarget.scrollIntoView?.({block:"nearest",inline:"center"});}} type="button">{icon(id)}<span>{label}</span>{(id==="Habit"||id==="Task")?<small>{definitions.filter(d=>d.kind===id&&d.state==="Active").length}</small>:null}</button>)}</section>)}</nav>
      <main className="np-cc-main">
        {section==="tools"||section==="settings"?<section className={`np-r356-overview ${section==="settings"?"np-r357-settings-overview":"np-r357-tools-overview"}`} aria-label={sectionDetails[section].label}><div className="np-cc-title"><div><h2>{sectionDetails[section].label}</h2></div></div><div className="np-r356-overview-grid">{overviewCards.map(target=>{const detail=overviewDetail(target);return <button className="np-r356-overview-card" key={target} type="button" onClick={()=>changeSection(target)}><span className="np-r356-overview-icon">{icon(target)}</span><span className="np-r356-overview-copy"><strong>{sectionDetails[target].label}</strong>{detail?<small>{detail}</small>:null}</span><NoorR323Icon name="arrow"/></button>;})}</div></section>:
        section==="statistics"?<StatisticsCenter workspace={workspace}/>:section==="reminders"?<NoorReminderSettingsR314 definitions={persistedDefinitions} busy={busy} onCommand={onCommand}/>:section==="historical-events"?<HistoricalEventsManager events={workspace?.historicalEvents} busy={busy} onCommand={onCommand}/>:section==="weights"?<NoorHabitWeightManagerR251 definitions={persistedDefinitions} executions={executions} busy={busy||!workspace} onCommand={onCommand} prayerPolicy={workspace?.prayerScorePolicyR334??null}/>:section==="ordering"?<DisplayOrderManager workspace={workspace} busy={busy&&!orderingPending} onCommand={onCommand}/>:section==="categories"?<CategoryManager categories={workspace?.categories??COMMON_CATEGORIES} busy={busy} onCommand={onCommand}/>:section==="finance"?<FinanceCenter ledger={workspace?.finance ?? null} busy={busy} onCommand={onCommand} today={defaultStartDate}/>:section==="location"?<NoorR232ControlLocation serverZone={timeZone} preferences={timePreferences} onChange={onTimePreferences} onCommit={onLocationCommit}/>:section==="account"?<NoorAccountSettingsR312 profile={workspace?.profile??null} busy={busy} onCommand={onCommand} onReconnect={onReconnect} reconnecting={reconnecting} onLogout={onLogout} logoutPending={logoutPending}/>:section==="appearance"?<><div className="np-cc-title"><div><h2>مظهر نور</h2></div></div><div aria-label="اختيار المظهر" className="np-cc-themes">{NOOR_APPEARANCES.map(([id,title])=><button aria-pressed={appearance===id} className={`np-cc-theme ${id}`} key={id} onClick={()=>onAppearance(id)} type="button"><span aria-hidden="true" className="np-cc-theme-preview"><i/><i/><i/></span><strong>{title}</strong>{appearance===id?<small>الحالي</small>:null}</button>)}</div></>:<>
          <div className="np-cc-title"><div><h2>{kind==="Habit"?"العادات":"المهام"}</h2></div><button className="np-cc-button primary" onClick={()=>{setEditing(undefined);setQuickCountdown(false);setFormError(null);setFormSession(value=>value+1);setCreating(true);}} type="button" aria-expanded={creating}>{kind==="Habit"?"+ إضافة عادة":"+ إضافة مهمة"}</button></div>
          <div className={`np-cc-tools${kind==="Habit"?" np-cc-tools-habit-cards-r135":""}`}><input aria-label="البحث في العناصر" className="np-input" onChange={event=>setQuery(event.target.value)} onInput={event=>setQuery(event.currentTarget.value)} placeholder="ابحث بالاسم أو القسم…" type="search" value={query}/><select aria-label="تصفية الحالة" className="np-select" onChange={event=>{setFilter(event.target.value);setConfirmArchive(null);}} value={filter}><option value="active">النشطة</option><option value="paused">المتوقفة</option><option value="all">الكل</option>{kind==="Task"?<><option value="completed">المكتملة اليوم</option><option value="unfinished">المهام غير المكتملة اليوم</option><option value="sessions">المهام ذات الجلسات</option></>:null}<option value="archived">المؤرشفة</option></select>{kind==="Habit"?<select data-testid="control-category-filter-r135" aria-label="اختيار تصنيف العادات في مركز التحكم" className="np-select" value={categoryFilter} onChange={event=>{setCategoryFilter(event.currentTarget.value);setSelectedId(null);setConfirmArchive(null);}}><option value="all">كل كروت التصنيفات</option>{categoryOptions.map(category=><option value={category} key={category}>{habitCardDisplayTitle(category)}</option>)}</select>:null}</div>
          <div className="np-cc-results" aria-live="polite">{matches.length} {kind==="Habit"?"عادة":"مهمة"}</div>
          {!workspace?<p role="status" className="np-empty">تعذر تحميل العناصر حاليًا. أعد فتح مركز التحكم بعد تحديث الصفحة.</p>:matches.length===0?<div className="np-empty"><strong>لا توجد عناصر مطابقة</strong><span>غيّر البحث أو الفلتر، أو أضف عنصرًا جديدًا.</span></div> :kind==="Habit"?<div aria-label="كروت تصنيفات العادات في مركز التحكم" className="np-cc-category-groups-r135" data-testid="control-habit-cards-r135">{habitGroups.map(([category,items])=><details className="np-cc-category-card-r135" data-testid="control-habit-category-card-r135" key={category}><summary aria-label={`فتح أو إغلاق كارت ${habitCardDisplayTitle(category)}`}><span className="np-cc-category-card-heading-r135"><span className="np-cc-category-card-title-r143"><NoorCategoryIcon category={category}/><strong>{habitCardDisplayTitle(category)}</strong></span><small>{items.length} من العادات · {items.filter(item=>item.state==="Active").length} نشطة</small></span><span className="np-cc-category-chevron-r135" aria-hidden="true"/></summary><div className="np-cc-category-items-r135">{items.map(renderControlRow)}</div></details>)}</div>:<div aria-label="قائمة المهام" className="np-cc-list">{matches.map(renderControlRow)}</div>}
        </>}

      </main>
    </div></section>
    {deleteId&&definitions.some(d=>d.id===deleteId)?<PermanentDeleteDialog key={deleteId} title={definitions.find(d=>d.id===deleteId)!.title} busy={busy} onClose={()=>setDeleteId(null)} onDelete={()=>apply({type:"delete-definition",definitionId:deleteId,confirm:true})}/>:null}
    {createPortal(<div className="np-cc-modal-backdrop" data-appearance={appearance} hidden={!creating} style={modalViewport?{top:modalViewport.top,height:modalViewport.height,bottom:"auto"}:undefined} onClick={event=>{if(event.target===event.currentTarget)closeCreate();}}>
      <div aria-labelledby="np-create-dialog-title" aria-modal="true" className="np-cc-modal" onKeyDown={trapDialogKeys} ref={dialogRef} role="dialog" tabIndex={-1}>
        <div className="np-cc-modal-head"><div><p className="np-cc-kicker">إضافة إلى نور</p><h2 id="np-create-dialog-title">{editing?"تعديل البيانات والجدول":quickCountdown?"موعد جديد":kind==="Habit"?"عادة جديدة":"مهمة جديدة"}</h2></div><button aria-label="إغلاق نافذة الإضافة" className="np-cc-button" disabled={busy} onClick={closeCreate} type="button"><NoorCloseGlyph/></button></div>
        <div className="np-cc-modal-body">{formError?<p className="np-action-error" role="alert">{formError}</p>:null}{creating?<DefinitionForm key={`${kind}-${formSession}`} busy={busy||definitionSaving} onSavingChange={setDefinitionSaving} defaultStartDate={defaultStartDate} defaultKind={kind} defaultCountdownKind={quickCountdown&&!editing?"appointment":"none"} {...(editing?{initial:editing}:{})} categories={workspace?.categories??COMMON_CATEGORIES} onCommand={apply}/>:null}
          {creating&&kind==="Habit"&&!editing&&workspace?<div className="np-create-prayer-settings">
            <NoorPrayerScoreApprovalR334 key={workspace.prayerScorePolicyR334?.policyId??"unapproved"} definitions={definitions} policy={workspace.prayerScorePolicyR334??null} busy={busy||definitionSaving} onCommand={onCommand}/>
          </div>:null}
        </div>
        <div className="np-cc-modal-footer"><span>الحقول المعلّمة بنجمة مطلوبة.</span><div className="np-definition-footer-actions"><button className="np-cc-button" disabled={busy} onClick={closeCreate} type="button">إلغاء</button><button data-testid="np-definition-save-r130" className="np-cc-button primary np-definition-save-button" type="submit" form="np-definition-edit-form" disabled={busy||definitionSaving} aria-label={editing?"حفظ تعديل العادة أو المهمة":"حفظ العادة أو المهمة الجديدة"}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 3h14l3 3v15H3V3h1Z"/><path d="M7 3v7h10V3"/><path d="M7 21v-8h10v8"/></svg><span>{definitionSaving?"يُحفظ في الخلفية…":busy?"جارٍ الحفظ…":editing?"حفظ التعديلات":"حفظ"}</span></button></div></div>
      </div>
    </div>, document.querySelector(".np-page")?.parentElement ?? document.body)}
  </div>;
}

const END_REASON_LABELS = {achieved:"تم الإنجاز",expired:"انتهى الوقت دون اكتمال",cancelled:"إلغاء المهمة"};
function keepFocusInDialog(event:React.KeyboardEvent<HTMLElement>):void{
  if(event.key!=="Tab")return;
  const controls=[...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary")]
    .filter(element=>element.getClientRects().length>0);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
}

function QuickAddDialog({busy,categories,date,appearance,onSave,onClose}:{
  busy:boolean;categories:readonly string[];date:string;appearance:NoorAppearance;
  onSave:(command:NoorPersonalCommandInput)=>Promise<boolean>;onClose:()=>void;
}):ReactElement{
  const [kind,setKind]=useState<"Task"|"Habit"|"appointment"|null>(null);
  const [saving,setSaving]=useState(false);
  const viewport=useDashboardDialog(".np-r324-quick-sheet");
  useEffect(()=>{
    if(!kind)return;
    document.querySelector<HTMLElement>(".np-r324-quick-sheet > header button")?.focus({preventScroll:true});
  },[kind]);
  const label=kind==="Task"?"إضافة مهمة":kind==="Habit"?"إضافة عادة":kind==="appointment"?"إضافة موعد":"إضافة سريعة";
  return createPortal(<div className="np-r324-quick-backdrop" data-appearance={appearance} style={viewport} onMouseDown={event=>{if(event.target===event.currentTarget&&!saving)onClose();}}>
    <section role="dialog" aria-modal="true" aria-label={label} className="np-r324-quick-sheet" dir="rtl" onKeyDown={event=>{if(event.key==="Escape"&&!saving)onClose();keepFocusInDialog(event);}}>
      <header><h2>{label}</h2><button type="button" aria-label="إغلاق الإضافة السريعة" disabled={saving} onClick={onClose}><NoorCloseGlyph/></button></header>
      {kind===null?([["Task","إضافة مهمة"],["Habit","إضافة عادة"],["appointment","إضافة موعد"]] as const).map(([value,title])=>
        <button type="button" key={value} onClick={()=>setKind(value)}>{title}</button>
      ):<>
        <div className="np-quick-form-body"><DefinitionForm busy={busy} defaultKind={kind==="Habit"?"Habit":"Task"}
          defaultCountdownKind={kind==="appointment"?"appointment":"none"} defaultStartDate={date}
          categories={categories} onSavingChange={setSaving} onCommand={async command=>{
            const saved=await onSave(command);
            if(saved&&command.type==="create-definition")onClose();
            return saved;
          }}/></div>
        <footer><button type="button" disabled={saving} onClick={()=>setKind(null)}>رجوع</button>
          <button type="submit" form="np-definition-edit-form" data-testid="np-definition-save-r130" className="np-cc-button primary" disabled={busy||saving}>حفظ</button></footer>
      </>}
    </section>
  </div>,document.body);
}

function NoorCloseGlyph():ReactElement{
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>;
}

function ActivityCard({item,definition,busy,pending=false,historicalDate=null,todayDate,onCommand,remainingMode=false,showSessions=false,onOpenSleep,prayerCompletion}:{item:ExecutionItem;definition?:DefinitionItem|undefined;busy:boolean;pending?:boolean;historicalDate?:string|null;todayDate?:string|undefined;onCommand:(command:NoorPersonalCommandInput)=>Promise<boolean>;remainingMode?:boolean;showSessions?:boolean;onOpenSleep?:((trigger:HTMLButtonElement)=>void)|undefined;prayerCompletion?:{checked:boolean;disabled:boolean;open:()=>void}|undefined;}):ReactElement {
 const [mode,setMode]=useState<"note"|"finish"|"sessions"|"complete"|null>(null);
 const formId=useId();
 const viewport=useDialogViewport(mode!==null);
 const [error,setError]=useState("");
 const [noteEdit,setNoteEdit]=useState<{entry:ActivityEntry;body:string;deleting:boolean}|null>(null);
 const [noteError,setNoteError]=useState("");
 const noteOpener=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(!noteEdit)return;panel.current?.querySelector<HTMLElement>('[data-note-editor] textarea,[data-note-editor] button')?.focus();return()=>noteOpener.current?.focus();},[noteEdit?.entry.id,noteEdit?.deleting]);
 const editNote=(entry:ActivityEntry,deleting:boolean)=>{noteOpener.current=document.activeElement as HTMLElement;setNoteError("");setNoteEdit({entry,body:entry.note,deleting});};
 const saveNote=async()=>{if(!noteEdit||busy||pending)return;if(!noteEdit.deleting&&!noteEdit.body.trim()){setNoteError("اكتب الملاحظة، أو استخدم زر حذف الملاحظة.");return;}const edit=noteEdit;setNoteError("");let ok=false;try{ok=await onCommand({type:"edit-activity-note",executionId:edit.entry.executionId,entryId:edit.entry.id,expectedNote:edit.entry.note,note:edit.deleting?null:edit.body.trim()});}catch{ok=false;}if(ok){setNoteEdit(null);setMode(null);}else setNoteError("تعذر حفظ التعديل. النص ما زال هنا؛ أعد المحاولة أو ألغِ التعديل وحدّث الصفحة.");};
 const [entryId,setEntryId]=useState("");
 const panel=useRef<HTMLDivElement>(null);
 const opener=useRef<HTMLElement|null>(null);
 const log=definition?.activityLog ?? [];
 const total=Math.round(log.reduce((sum,e)=>sum+e.amount,0)*1e6)/1e6;
 const completed=item.status==="Completed";
 const sessionsDone=!definition?.sessionPlan || (definition.sessionPlan.sessions.length>0 &&
   definition.sessionPlan.sessions.every(s=>sessionFinishedR254(s,log)));
 const parentTargetDone=!definition?.sessionPlan||!definition.measurement||total>=definition.measurement.target;
 const task=item.kind==="Task";
 const taskNeedsDetails=task&&!historicalDate&&!!(definition?.measurement||definition?.sessionPlan);
 const displayTitle=definition?.title??item.title;
 const quranQuarter=definition?.quranPlan?quranQuarterForDateR289(definition.quranPlan,definition.startDate,historicalDate??todayDate??"",definition.scheduleKind,definition.weekdays):null;
 const ended=definition?.state==="Stopped";
 const canRecord=historicalDate ? !!definition && ["Completed","Pending","Planned","InProgress","Missed"].includes(item.status) : item.status!=="Suppressed" && definition?.state==="Active";
 const disabled=busy || !canRecord;
 const relevant=historicalDate ? log.filter(e=>e.executionId===item.id&&!e.taskSessionId) : task ? log.filter(e=>!e.taskSessionId) : log.filter(e=>e.executionId===item.id);
 const latest=relevant.at(-1);
 const visibleHistory=relevant.filter(e=>e.note||e.amount>0||e.endReason);
 const latestNote=relevant.slice().reverse().find(e=>e.note);
 const open=(value:"note"|"finish"|"sessions"|"complete")=>{opener.current=document.activeElement as HTMLElement;setError("");setNoteEdit(null);setNoteError("");setEntryId(globalThis.crypto.randomUUID());setMode(value);};
 useEffect(()=>{
  if(!mode)return;
  const previous=document.body.style.overflow;document.body.style.overflow="hidden";
  panel.current?.focus({preventScroll:true});
  return()=>{document.body.style.overflow=previous;opener.current?.focus({preventScroll:true});};
 },[mode]);
 const close=()=>{if(!busy)setMode(null);};
 const save=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(busy)return;
  const data=new FormData(event.currentTarget);
  const amount=Number(data.get("amount") || 0);
  const note=String(data.get("note") ?? "").trim();
  const endReason=mode==="complete"?"achieved":mode==="finish" ? String(data.get("endReason")) as "achieved"|"expired"|"cancelled" : null;
  if(!note && !amount && !endReason){setError("اكتب ملاحظة أو أضف كمية منجزة.");return;}
  if(definition?.measurement && Math.round((total+amount)*1e6)/1e6>definition.measurement.target){setError("الكمية الجديدة تتجاوز الهدف المتبقي.");return;}
  if(endReason==="achieved"&&(!sessionsDone||!parentTargetDone)){setError("أكمل جميع الجلسات قبل اختيار تم الإنجاز، أو اختر سبب إنهاء آخر.");return;}
  if(endReason==="achieved" && definition?.measurement && Math.round((total+amount)*1e6)/1e6<definition.measurement.target){setError("سجّل الكمية المتبقية أولًا، أو اختر سبب إنهاء آخر.");return;}
  setError("");
  if(await onCommand({type:"record-activity",executionId:item.id,entryId,note,amount,endReason}))setMode(null);
  else setError("تعذر تأكيد الحفظ. بياناتك ما زالت هنا؛ يمكنك إعادة المحاولة.");
 };
 return <div className={`np-item np-activity-item${task?" np-r332-task":" np-habit-row"}${completed?" is-completed":""}${showSessions?" np-task-detail-card":""}`} data-testid={`${remainingMode?"remaining-activity":"activity-card"}-${item.id}`} data-definition-id={definition?.id}>
  <div className="np-item-main">{task&&!remainingMode&&!showSessions?<span className="np-r332-task-icon" aria-hidden="true"><NoorR323Icon name={definition?.sessionPlan?"layers":"check"}/></span>:null}<div className="np-habit-title-with-help-r288"><p className="np-item-title">{displayTitle}</p>{task&&definition?.subcategory?<small className="np-task-subcategory">{definition.subcategory}</small>:null}{definition?<details className="np-habit-help-r288" data-testid={task?`r293-task-help-${definition.id}`:`r288-habit-help-${definition.id}`}><summary aria-label={`تفاصيل ${task?"مهمة":"عادة"} ${displayTitle}`} title="تفاصيل العنصر">؟</summary><div className="np-habit-help-r288-content"><strong>بيانات {task?"المهمة":"العادة"} المسجلة</strong>{definition.description?<p className="np-definition-description-r293" data-testid="r293-definition-description"><b>الوصف:</b> {definition.description}</p>:null}<p>التصنيف: {definition.category}</p><p>التكرار: {scheduleLabel(definition)}</p><p>الأهمية: {({Essential:"أساسي",Important:"مهم",Supporting:"داعم",Optional:"اختياري"} as Record<string,string>)[definition.importance]??definition.importance} · وزن الإنجاز: {definition.weight}</p>{definition.timeOfDay?<p>موعد التنفيذ: {definition.timeOfDay}</p>:null}{definition.quranPlan?<div className="np-quran-habit-detail-r289" data-testid="r289-quran-habit-today">{quranQuarter?<><p><strong>ورد اليوم: ربع الحزب {quranQuarter.number} من 240</strong></p><p>سورة {quranQuarter.surahName} · الآية {quranQuarter.ayah}</p><p>بداية أول آية: <span dir="rtl">{quranQuarter.opening}</span></p><a target="_blank" rel="noopener noreferrer" href={`https://quran.com/${quranQuarter.surah}/${quranQuarter.ayah}`}>عرض الآية في المصحف</a></>:<p>لا يوجد ربع مستحق في هذا التاريخ؛ تحقق من موعد العادة.</p>}</div>:null}</div></details>:null}</div>{definition?.timeOfDay?<time className="np-habit-time" dateTime={definition.timeOfDay}>◷ {definition.timeOfDay}</time>:null}{task?<div className="np-item-meta"><span className="np-kind-badge">وزن {item.weight}</span>{definition?.category?<span className="np-r332-task-category">{definition.category}</span>:null}<span className="np-r332-task-status">{ended && latest?.endReason ? END_REASON_LABELS[latest.endReason] : STATUS_LABELS[item.status] ?? item.status}</span></div>:null}
  {definition?.measurement ? <div className="np-progress-copy"><span>{arabicNumber(total)} / {arabicNumber(definition.measurement.target)} {definition.measurement.unit}</span>{task?<strong className="np-r332-task-percent">{Math.min(100,Math.round(total/definition.measurement.target*100))}%</strong>:null}<progress aria-label={`تقدم ${displayTitle}`} max={definition.measurement.target} value={total}/></div> : null}
  {item.completionDate?<small className="np-r331-recovered">{definition?.sessionPlan?"استدراك جلسة":"الإتمام"} <time dateTime={item.completionDate} dir="ltr">{item.completionDate}</time> · {Number((item.recoveredWeight??0).toFixed(3))} نقطة</small>:historicalDate&&item.credit!==undefined&&item.status==="Completed"&&item.credit<1?<small className="np-r331-recovered">استدراك · {Number((item.credit*100).toPrecision(4))}% من الوزن</small>:null}
  {latestNote?.note ? <p className="np-activity-note">{latestNote.note}</p> : null}</div>
  <div className="np-activity-actions"><button aria-label={`تسجيل ملاحظة${task?" أو تقدم":""}: ${displayTitle}`} title="تسجيل ملاحظة" className="np-btn secondary np-pencil" onClick={()=>open("note")} type="button"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 6Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>{task&&!remainingMode?<span>{definition?.measurement?"تسجيل تقدم":"ملاحظة"}</span>:null}</button>
  {task&&!taskNeedsDetails&&!historicalDate&&definition&&(!remainingMode?!definition.measurement&&!definition.sessionPlan:sessionsDone&&parentTargetDone&&(!definition.measurement||total>=definition.measurement.target))&&!ended?<button type="button" className="np-btn secondary np-r331-task-done" aria-pressed={completed} aria-busy={pending} disabled={disabled} onClick={()=>{void onCommand({type:"set-execution-completed",executionId:item.id,completed:!completed});}}>{completed?"إلغاء إتمام اليوم":"تم اليوم"}</button>:null}
  {taskNeedsDetails&&(!ended||completed)?<button type="button" role="checkbox" aria-checked={completed} aria-haspopup="dialog" aria-label={`تسجيل تفاصيل ${displayTitle}`} className="np-habit-check-target np-detail-check" aria-busy={pending} disabled={disabled||ended} onClick={()=>open(definition?.sessionPlan?"sessions":"complete")}><span aria-hidden="true">{completed?"✓":""}</span></button>:null}
  {task ? remainingMode ? null : historicalDate ? <button className="np-btn complete" disabled={disabled||pending} onClick={()=>{void onCommand({type:"set-execution-completed",executionId:item.id,completed:!completed});}} type="button">{historicalDate?(completed?"إلغاء الإتمام":"تصحيح السجل"):"إنهاء"}</button> : <button className="np-btn complete" disabled={disabled||pending} onClick={()=>open("finish")} type="button">{ended?"منتهية":showSessions?"إنهاء المهمة":"إنهاء"}</button> : prayerCompletion?<button type="button" role="checkbox" aria-checked={prayerCompletion.checked} aria-busy={pending} aria-haspopup="dialog" aria-label={pending?`قيد حفظ أداء ${displayTitle}`:`تسجيل أداء ${displayTitle}`} title={pending?"قيد الحفظ":undefined} className="np-habit-check-target np-detail-check" disabled={disabled||pending||prayerCompletion.disabled} onClick={prayerCompletion.open}><span aria-hidden="true">{pending?"…":prayerCompletion.checked?"✓":""}</span></button>: onOpenSleep?<button type="button" role="checkbox" aria-checked={completed} aria-haspopup="dialog" aria-label={completed?"مراجعة النوم":"تسجيل النوم"} className="np-habit-check-target np-detail-check" disabled={disabled||pending} onClick={event=>onOpenSleep(event.currentTarget)}><span aria-hidden="true">{completed?"✓":""}</span></button>:<label className="np-habit-check-target"><input aria-label={`إتمام عادة ${displayTitle} ${historicalDate?`بتاريخ ${historicalDate}`:"اليوم"}`} className="np-habit-check" type="checkbox" checked={completed} aria-busy={pending} disabled={disabled} onChange={event=>{void onCommand({type:"set-execution-completed",executionId:item.id,completed:event.currentTarget.checked});}}/></label>}</div>
  {mode!=="sessions"&&task&&definition?.sessionPlan&&!historicalDate?<TaskSessionListR254 plan={definition.sessionPlan} log={log} definitionId={definition.id} executionId={canRecord&&["Planned","Pending","InProgress"].includes(item.status)?item.id:null} busy={busy} onCommand={onCommand} title={displayTitle} unit={definition.measurement?.unit??""} revisionId={definition.revisionId} taskGeneralNote={definition.taskGeneralNote??""} todayDate={todayDate} expanded={showSessions}/>:null}
  {mode ? createPortal(<div className={`np-activity-backdrop np-activity-editor-overlay${remainingMode?" np-r331-remaining-editor":""}`} style={viewport} onClick={event=>{if(event.target===event.currentTarget)close();}}><div aria-modal="true" aria-label={`${mode==="finish"?"إنهاء":"تسجيل"} ${displayTitle}`} className="np-activity-dialog" ref={panel} role="dialog" tabIndex={-1} onKeyDown={event=>{
   if(event.key==="Escape"){event.preventDefault();event.stopPropagation();if(noteEdit){if(!busy){setNoteEdit(null);setNoteError("");}}else close();}
   if(event.key==="Tab"){
    const controls=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled)') ?? []);
    const first=controls[0],last=controls.at(-1);
    if(!first){event.preventDefault();return;}
    if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first?.focus();}
   }
  }}><div className="np-activity-scroll"><h2>{mode==="sessions"?"تسجيل الجلسات":mode==="complete"?"تسجيل إتمام المهمة":mode==="finish"?"إنهاء المهمة":"تسجيل ملاحظة أو إنجاز"}</h2><p>{displayTitle}</p>
  {mode==="sessions"&&definition?.sessionPlan?<div className="np-page np-session-editor-content"><TaskSessionListR254 plan={definition.sessionPlan} log={log} definitionId={definition.id} executionId={canRecord&&["Planned","Pending","InProgress"].includes(item.status)?item.id:null} busy={busy} onCommand={onCommand} title={displayTitle} unit={definition.measurement?.unit??""} revisionId={definition.revisionId} taskGeneralNote={definition.taskGeneralNote??""} todayDate={todayDate} expanded/></div>:null}
  {mode==="sessions"&&sessionsDone&&parentTargetDone&&!completed?<button type="button" className="np-btn complete" disabled={busy||pending} onClick={()=>setMode("complete")}>متابعة لتأكيد إتمام المهمة</button>:null}
  {mode!=="sessions"&&canRecord ? <form id={formId} onSubmit={event=>{void save(event);}}>
  {task && definition?.measurement && !definition.sessionPlan ? <label>الكمية المنجزة الجديدة ({definition.measurement.unit})<input name="amount" type="number" min="0" max={Math.max(0,definition.measurement.target-total)} step="0.000001" defaultValue="0" disabled={busy}/><small>المسجل سابقًا: {arabicNumber(total)} — أضف إنجاز هذه المرة فقط.</small></label> : null}
  {mode==="finish" ? <label>سبب الإنهاء<select name="endReason" required disabled={busy} defaultValue=""><option disabled value="">اختر السبب</option><option value="achieved" disabled={!!definition?.sessionPlan&&(!sessionsDone||!parentTargetDone)}>تم الإنجاز</option><option value="expired">انتهى الوقت دون اكتمال</option><option value="cancelled">إلغاء المهمة</option></select></label> : null}
  <label>{task?"تفاصيل الإنجاز / الملاحظة":historicalDate?"ملاحظة اليوم المختار":"ملاحظة اليوم"}<textarea dir="rtl" name="note" rows={3} maxLength={2000} disabled={busy}/></label>
  {mode==="finish" ? <p className="np-activity-help">سيُحفظ السبب وتتوقف المهمة عن الظهور في الأيام التالية. الإنهاء دون إنجاز لا يُحسب إنجازًا.</p> : null}
  {error ? <p role="alert" className="np-action-error">{error}</p> : null}
  </form> : null}
  <details className="np-activity-history" open={!canRecord||visibleHistory.some(e=>e.note)||undefined} data-note-management="r86"><summary>السجل ({arabicNumber(visibleHistory.length)})</summary>{visibleHistory.length===0?<p>لا توجد تسجيلات بعد.</p>:visibleHistory.slice().reverse().map(e=><div key={e.id} data-note-entry={e.id}><time dateTime={e.at}>{e.localDate}</time>{e.amount>0?<span> +{arabicNumber(e.amount)} {definition?.measurement?.unit}</span>:null}{e.endReason?<strong> · {END_REASON_LABELS[e.endReason]}</strong>:null}{e.note?<p>{e.note}</p>:null}
  {noteEdit?.entry.id===e.id?<div data-note-editor="r86" className="np-note-editor">{noteEdit.deleting?<p>حذف نص الملاحظة؟ سيبقى الإنجاز المسجّل وحالة المهمة كما هما.</p>:<label>تعديل الملاحظة<textarea dir="rtl" aria-label="تعديل نص الملاحظة" maxLength={2000} rows={3} disabled={busy} value={noteEdit.body} onInput={event=>setNoteEdit({...noteEdit,body:event.currentTarget.value})}/></label>}{noteError?<p role="alert">{noteError}</p>:null}<div className="np-note-tools"><button className="np-btn secondary" type="button" disabled={busy} onClick={()=>{setNoteEdit(null);setNoteError("");}}>إلغاء تعديل الملاحظة</button><button className={`np-btn ${noteEdit.deleting?"np-note-delete":"complete"}`} type="button" disabled={busy||pending} onClick={()=>{void saveNote();}}>{busy?"جارٍ الحفظ…":noteEdit.deleting?"تأكيد حذف الملاحظة":"حفظ تعديل الملاحظة"}</button></div></div>:e.note?<div className="np-note-tools"><button className="np-btn secondary" type="button" disabled={busy||pending} onClick={()=>editNote(e,false)}>تعديل الملاحظة</button><button className="np-btn np-note-delete" type="button" disabled={busy||pending} onClick={()=>editNote(e,true)}>حذف الملاحظة</button></div>:null}</div>)}</details>

  </div>
  {mode!=="sessions"&&canRecord ? <div className="np-activity-footer"><button className="np-btn secondary" disabled={busy} onClick={close} type="button">إلغاء</button><button className="np-btn complete" disabled={busy} type="submit" form={formId}>{busy?"جارٍ الحفظ…":"حفظ"}</button></div> : <div className="np-activity-footer"><button className="np-btn secondary" onClick={close} type="button">إغلاق</button></div>}
  </div></div>,document.body) : null}
 </div>;
}

/* R106 presentation-only: remove numeric Notion prefixes from card labels. */
export function habitCardDisplayTitle(label:string):string {
  const clean=label.replace(/^\s*[0-9٠-٩۰-۹]+\s*[-–—]\s*/u,"").trim();
  return clean || label.trim();
}


/* NOOR_R143_SEMANTIC_CATEGORY_ICONS: deterministic, dependency-free SVG glyphs.
   All rendering is presentational. Category names, IDs and persistence stay unchanged. */
type NoorCategoryIconKind = "prayer" | "sunnah" | "quran" | "dhikr" | "body-care" | "hair-care" | "growth" | "fitness" | "health" | "nutrition" | "sleep" | "learning" | "reading" | "language" | "work" | "finance" | "family" | "home" | "technology" | "planning" | "travel" | "general";
export function noorCategoryIconKind(label: string): NoorCategoryIconKind {
  const value=habitCardDisplayTitle(label).normalize("NFKC").toLocaleLowerCase("ar")
    .replace(/[\u064b-\u065f\u0670\u0640]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي");
  // NOOR_R145_EXPLICIT_ARABIC_CATEGORIES: distinguish related but different habits.
  if(/سنن|نوافل|نافله|نفل|sunnah|supererogatory/.test(value))return "sunnah";
  if(/شعر|شامبو|فرو[هة]\s*الراس|تسريح|حلاق[هة]|hair\s*care|haircare|scalp|shampoo/.test(value))return "hair-care";
  if(/عناي[هة]\s*بالجسم|عناي[هة]\s*بالبشر[هة]|عناي[هة]\s*شخصي[هة]|بشر[هة]|جلد|استحمام|نظاف[هة]\s*الجسم|نظاف[هة]\s*شخصي[هة]|body\s*care|skin\s*care|personal\s*care/.test(value))return "body-care";
  if(/تطور|تطوير|تنمي[هة]|ارتقا|تحسين\s*الذات|self[-\s]?improvement|personal\s*growth|development|growth/.test(value))return "growth";
  if(/قران|تلاو|حفظ.*سور|qur.?an|quran/.test(value))return "quran";
  if(/اذكار|ذكر|استغفار|دعاء|تسبيح|dhikr/.test(value))return "dhikr";
  if(/صلا[هة]|صلوات|صلات|صلي|مسجد|عباد|دين|ايمان|روحان|prayer|worship|faith/.test(value))return "prayer";
  if(/رياض|تمرين|جيم|لياق|عضل|مشي|ركض|جري|سباح|sport|fitness|gym|exercise|workout/.test(value))return "fitness";
  if(/صح[هة]|دواء|ادوي|علاج|طبي|استشفاء|health|medical|medicine/.test(value))return "health";
  if(/غذا|طعام|وجب|طبخ|تغذي|اكل|شرب|ماء|nutrition|food|meal|diet/.test(value))return "nutrition";
  if(/نوم|راح[هة]|استرخاء|sleep|rest/.test(value))return "sleep";
  if(/لغه|لغات|انجليزي|عربي[هة]|ترجم|language|english|arabic/.test(value))return "language";
  if(/قراء[هة]|كتاب|كتب|مطالع[هة]|reading|books?/.test(value))return "reading";
  if(/دراس|تعلم|تعليم|علم|معرف|بحث|كورسات|دور[هة]|تدريب|study|learn|education|course/.test(value))return "learning";
  if(/برمج|تقني|كود|كمبيوتر|حاسوب|ذكاء اصطناع|software|coding|code|tech|computer|ai\b/.test(value))return "technology";
  if(/مالي|مالي[هة]|فلوس|اموال|ميزاني|ادخار|نقود|ديون|راتب|مصروف|finance|money|budget|saving/.test(value))return "finance";
  if(/عمل|وظيف|مهن|مشروع|تجاره|مبيعات|work|business|career|job/.test(value))return "work";
  if(/اسر|عائل|علاقات|اهل|ابناء|اطفال|والد|اصدقاء|اجتماع|family|social|relation/.test(value))return "family";
  if(/منزل|بيت|نظاف|ترتيب المنزل|غسيل|مطبخ|home|house|clean/.test(value))return "home";
  if(/تخطيط|اهداف|انجاز|تنظيم|انتاجي|اولويات|خطط|planning|goals?|productiv/.test(value))return "planning";
  if(/سفر|رحل|تنقل|مواصلات|سياح|travel|trip|journey/.test(value))return "travel";
  return "general";
}
function NoorCategoryIcon({category}:{category:string}):ReactElement {
  const kind=noorCategoryIconKind(category);
  const drawings:Record<NoorCategoryIconKind,ReactElement>={
    prayer:<><path d="M3 20h18M5 20v-9l7-5 7 5v9M9 20v-6a3 3 0 0 1 6 0v6"/><path d="M12 6V3M8.5 11h7"/></>,
    // A prayer rug with a small star, distinct from the mosque used for prayers.
    sunnah:<><rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M7.5 18V11l4.5-4 4.5 4v7M7.5 18h9M7.5 4.5h9"/><path d="m12 11.5.6 1.4 1.5.2-1.1 1 .3 1.5-1.3-.7-1.3.7.3-1.5-1.1-1 1.5-.2Z"/></>,
    quran:<><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/><path d="M12 6v14M6 10h3M15 10h3M6 13h3M15 13h3"/></>,
    dhikr:<><circle cx="7.2" cy="6.5" r="2"/><circle cx="12.8" cy="5.3" r="2"/><circle cx="18" cy="8.2" r="2"/><circle cx="18" cy="14" r="2"/><circle cx="12.7" cy="18.5" r="2"/><circle cx="7" cy="17.4" r="2"/><path d="M5.8 13.4a7.6 7.6 0 0 1-.4-2.8M12 22v-1"/></>,
    // Human figure and sparkle: body care, not exercise or medical care.
    "body-care":<><circle cx="10.5" cy="5.7" r="2.5"/><path d="M5.7 20.5v-5.6c0-2.9 2.1-4.7 4.8-4.7s4.8 1.8 4.8 4.7v5.6M9 15h3"/><path d="M19 3v5m-2.5-2.5h5m-2.5 7.5.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5Z"/></>,
    // A comb with visible teeth and a curved upper hairline.
    "hair-care":<><path d="M5 10c0-4 2.5-7 7-7s7 3 7 7"/><rect x="4" y="10.5" width="16" height="3" rx="1"/><path d="M6 13.5V21m3-7.5v5.5m3-5.5V21m3-7.5v5.5m3-5.5V21"/></>,
    // Upward trajectory with arrow: learning/growth/development.
    growth:<><path d="M3 20h18M5 16l5-5 4 3 6-8M16 6h4v4"/></>,
    fitness:<><path d="M4.5 8v8M7.5 6v12M16.5 6v12M19.5 8v8M7.5 12h9M2 10v4M22 10v4"/></>,
    health:<><path d="M20.8 8.4c0 5-8.8 11.7-8.8 11.7S3.2 13.4 3.2 8.4a4.5 4.5 0 0 1 8.8-1.1 4.5 4.5 0 0 1 8.8 1.1Z"/><path d="M5.9 11.2h3l1.7-2.5 2.2 5.3 1.6-2.8h3.6"/></>,
    nutrition:<><path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M15 21V9c0-3 2-5 5-6v18M15 14h5"/></>,
    sleep:<><path d="M20.8 15.5A8.7 8.7 0 0 1 8.5 3.2 8.7 8.7 0 1 0 20.8 15.5Z"/><path d="m16.5 3 .7 1.7 1.8.6-1.8.6-.7 1.7-.6-1.7-1.8-.6 1.8-.6Z"/></>,
    learning:<><path d="m2 9 10-5 10 5-10 5-10-5ZM6 11v5c3.4 2.5 8.6 2.5 12 0v-5M22 9v7"/></>,
    reading:<><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/><path d="M12 6v14"/></>,
    language:<><path d="M3 6h13M9.5 4v2M6 9c1 4 3.8 6.6 7.5 8M13 9c-1 4-4 7-8 9"/><path d="m15 21 3.2-9 3.3 9M16.1 18h4.2"/></>,
    work:<><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c5 4 13 4 18 0M10 14h4"/></>,
    finance:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M15 14h6M17 14h1"/></>,
    family:<><circle cx="9" cy="8" r="3"/><circle cx="17.5" cy="9" r="2.3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M15 15a4.5 4.5 0 0 1 6 4v1"/></>,
    home:<><path d="m3 11 9-8 9 8v10H3V11ZM9 21v-8h6v8"/></>,
    technology:<><rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="m9 9-3 3 3 3m6-6 3 3-3 3M13 8l-2 8"/></>,
    planning:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></>,
    travel:<><path d="m21 3-8.5 18-2.5-7.5L3 11l18-8Z"/><path d="m10 14 4-4"/></>,
    general:<><path d="M5 3h14v18l-7-4-7 4V3Z"/><path d="m9 10 2 2 4-4"/></>,
  };
  return <span aria-hidden="true" className={`np-category-symbol np-category-symbol-r143 np-category-icon-${kind}`} data-category-icon={kind}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" focusable="false">{drawings[kind]}</svg>
  </span>;
}

function WeatherMetric({icon,label,value,rotation}: {
  icon: "wind" | "direction" | "uv" | "drop";
  label: string;
  value: string;
  rotation?: number;
}) {
  const description = `${label} ${value}`;
  return <span className="np-weather-metric" role="img" aria-label={description} title={description}>
    <span aria-hidden="true" style={rotation===undefined?undefined:{transform:`rotate(${rotation}deg)`}}><NoorR323Icon name={icon}/></span>
    <bdi>{value}</bdi>
  </span>;
}

function prayerFromOutbox(entry:NoorDurableOutboxEntry){
  try{
    const command:unknown=JSON.parse(entry.body);
    return !entry.queue&&entry.entryId===entry.requestId&&isNoorDurableOutboxCommand(command)&&
      command.type==="record-prayer-r331"&&validStatisticDate(command.localDate)&&R331_PRAYERS.includes(command.key)
      ?command:undefined;
  }catch{return undefined;}
}

function Dashboard({ view:providedView, workspace, confirmedPrayers, pendingPrayers, busy, actionError, onCommand, onOpenControl, onOpenAccount, onOpenSettings, onOpenReminders, onOpenPrayerWeights, onAddCountdown, onReconnect, reconnecting, connectionWarning, boundaryStale, nowMs,pendingIds=[],lockedIds=[],onHistoryCommand,timePreferences,onTimePreferencesChange }: { view: TodayViewModel; onReconnect:()=>void; reconnecting:boolean; connectionWarning:boolean; boundaryStale:boolean; workspace: WorkspaceViewModel | null; confirmedPrayers:WorkspaceViewModel["prayerHistoryR331"]; pendingPrayers:readonly Readonly<{localDate:string;key:PrayerKeyR331}>[]; busy: boolean; actionError: string | null; onCommand: (command: NoorPersonalCommandInput,beforeSave?:()=>Promise<void>) => Promise<boolean>;  onHistoryCommand: (command:NoorPersonalCommandInput)=>Promise<boolean>; onOpenControl: () => void; onOpenAccount: () => void; onOpenSettings: () => void; onOpenReminders: () => void; onOpenPrayerWeights: () => void; onAddCountdown: () => void; nowMs: number;pendingIds?:readonly string[];lockedIds?:readonly string[];timePreferences:NoorR232Preferences;onTimePreferencesChange:(value:NoorR232Preferences)=>void }): ReactElement {
  // Today's execution projection is authoritative for recurrence and the personal-day boundary.
  const definitionsById = new Map((workspace?.definitions ?? []).map(definition => [definition.id, definition] as const));
  // NOOR_INPAGE_HISTORY_R110: the selected date drives the existing day grid.
  const [weekShift,setWeekShift]=useState(0);
  const [historyDate,setHistoryDate]=useState<string|null>(null);
  const [showRemaining,setShowRemaining]=useState(false);
  const [showYesterday,setShowYesterday]=useState(false);
  const [showRecovery,setShowRecovery]=useState(false);
  const [recoveryDate,setRecoveryDate]=useState<string|null>(null);
  const [showHistoryEvents,setShowHistoryEvents]=useState(false);
  const [historyEventPeriod,setHistoryEventPeriod]=useState<"today"|"week">("today");
  const [historyEventCalendar,setHistoryEventCalendar]=useState<"all"|"gregorian"|"hijri">("all");
  const [showTaskList,setShowTaskList]=useState(false);
  const [taskSheetId,setTaskSheetId]=useState<string|null>(null);
  const [taskSheetHistory,setTaskSheetHistory]=useState(false);
  const [showPrayerTimes,setShowPrayerTimes]=useState(false);
  const openPrayerTimes = () => {
    if (historyDate) {
      setHistoryDate(null);
      setWeekShift(0);
    }
    setShowPrayerTimes(true);
  };
  const dashboardDialog = useDashboardDialog(showHistoryEvents ? '[aria-label="الأحداث التاريخية"][role="dialog"]'
    : showYesterday ? '[aria-label="فائت أمس"][role="dialog"]'
    : showTaskList ? '[aria-label="المهام"][role="dialog"]'
    : showRecovery ? '[aria-label="تدارك الفائت"][role="dialog"]'
    : showPrayerTimes ? '[aria-label="مواقيت الصلوات"][role="dialog"]' : null);
  const [prayerEditor,setPrayerEditor]=useState<{key:PrayerKeyR331;label:string;mode:PrayerModeR331;timing:PrayerTimingR331;lateGroupExcuse?:"excused"|"unexcused";habitExecutionId?:string}|null>(null);
  const prayerDialog = useDashboardDialog(prayerEditor ? ".np-prayer-record-dialog" : null);
  const [prayerSaveError,setPrayerSaveError]=useState("");
  const [recoverError,setRecoverError]=useState("");
  const [recoverySave,setRecoverySave]=useState<{row:StatisticRow;performedOn:string;amount?:string;entryId?:string;note?:string}|null>(null);
  const [sessionRecovery,setSessionRecovery]=useState<{row:StatisticRow;session:StoredTaskSessionR254;entryId:string;amount:string;note:string;performedOn:string}|null>(null);
  const recoveryViewport=useDashboardDialog(recoverySave||sessionRecovery?'.np-recovery-date-sheet':null);
  const [sleepRequest,setSleepRequest]=useState<{executionId:string;date:string;trigger:HTMLButtonElement|null}|null>(null);
  useEffect(()=>{setPrayerEditor(null);},[historyDate]);
  const remainingCloseRef=useRef<HTMLButtonElement>(null);
  const remainingTriggerRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!showRemaining)return;remainingCloseRef.current?.focus();return()=>remainingTriggerRef.current?.focus();},[showRemaining]);
  const sessionDueOnDate=(item:ExecutionItem,date:string)=>{
    const plan=definitionsById.get(item.definitionId)?.sessionPlan;
    if(item.kind!=="Task"||!plan?.sessions.length||item.status==="Completed")return true;
    return plan.sessions.some(s=>!s.scheduledDate||s.scheduledDate===date);
  };
  const view=useMemo(()=>{
    const mapped=workspace?.prayerAchievementR334?.find(day=>day.date===(historyDate??providedView.localDate))?.score.excludedHabitDefinitionIds??[];
    const visible=(item:ExecutionItem)=>{const d=definitionsById.get(item.definitionId);if(item.kind==="Habit"&&mapped.includes(item.definitionId))return false;if(item.kind==="Task"&&["event","appointment"].includes(d?.countdownPlan?.kind??"task"))return false;return item.status!=="Suppressed" && (historyDate!==null || (d?.state!=="Archived"&&d?.state!=="Paused"&&(d?.state!=="Stopped"||["Completed","Missed","Cancelled"].includes(item.status))&&sessionDueOnDate(item,providedView.localDate??"")));};
    if(historyDate){
      // Only persisted execution rows, never current schedule definitions, become history cards.
      const rows=(workspace?.statistics.rows?.filter(row=>row.date===historyDate)??[]).filter(row=>!row.recoveryBonus);
      const occurrences=rows.map(row=>({id:row.id,definitionId:row.definitionId,title:row.title,kind:row.kind,status:row.status,weight:row.weight,...(row.credit!==undefined?{credit:row.credit}:{}),...(row.completionDate?{completionDate:row.completionDate,recoveredWeight:row.recoveredWeight}:{})}));
      return {...providedView,localDate:historyDate,tasks:occurrences.filter(item=>item.kind==="Task"&&visible(item)),habits:occurrences.filter(item=>item.kind==="Habit"&&visible(item))};
    }
    return {...providedView,tasks:providedView.tasks.filter(visible),habits:providedView.habits.filter(visible)};
  },[providedView,workspace,historyDate]);
  const dates = civilDateLabels(nowMs, view.timeZone);
  const location = view.location ?? headerLocationForTimeZone(view.timeZone);
  const [weather,setWeather] = useState<CurrentWeatherR338|null>(null);
  const [weatherUnavailable,setWeatherUnavailable]=useState(false);
  // Informational drink counters are not actionable habits or outstanding work.
  // Preserve their own card/history, but remove their weight from every achievement view.
  const achievementItems=[...view.habits,...view.tasks].filter(e=>
    e.status!=="Cancelled"&&!definitionsById.get(e.definitionId)?.beveragePlan&&
    !["event","appointment"].includes(definitionsById.get(e.definitionId)?.countdownPlan?.kind??"task"));
  const achievementDate=providedView.localDate??workspace?.statistics.currentDate??civilLocalDate(nowMs,view.timeZone);
  const countDate=historyDate??achievementDate;
  const achievementUnits=achievementItems.map(item=>{
    const definition=definitionsById.get(item.definitionId);
    return {item,...countDailyAchievementUnits(item,definition?.sessionPlan,definition?.activityLog??[],countDate)};
  });
  const totalToday=achievementUnits.reduce((sum,unit)=>sum+unit.scheduled,0);
  const completedToday=achievementUnits.reduce((sum,unit)=>sum+unit.completed,0);
  const remainingAchievementItems=achievementUnits.filter(unit=>unit.completed<unit.scheduled).map(unit=>unit.item);
  const sleepHabits=view.habits.filter(item=>/^(?:متابعة |تسجيل |جودة )?(?:النوم|نوم)(?:\s|$)/.test((definitionsById.get(item.definitionId)?.title??item.title).normalize("NFKC").replace(/[\u064b-\u065f\u0670]/g,"").trim()));
  const sleepAction=(item:ExecutionItem)=>!historyDate&&sleepHabits.some(habit=>habit.id===item.id)
    ?(trigger:HTMLButtonElement)=>{setShowRemaining(false);setSleepRequest({executionId:item.id,date:achievementDate,trigger});}
    :undefined;
  const todayRows:StatisticRow[]=[...providedView.tasks,...providedView.habits].filter(item=>item.status!=="Suppressed"&&!definitionsById.get(item.definitionId)?.beveragePlan&&
    !["event","appointment"].includes(definitionsById.get(item.definitionId)?.countdownPlan?.kind??"task")&&sessionDueOnDate(item,achievementDate)).map(item=>{
    const def=definitionsById.get(item.definitionId);
    const scored=def?.sessionPlan?sessionAchievementOnDate(def.sessionPlan,def.activityLog,achievementDate):null;
    return {id:item.id,definitionId:item.definitionId,title:item.title,kind:item.kind,
      date:achievementDate,weight:item.weight*(scored?.scheduled||1),status:item.status,amount:0,unit:"",
      ...(scored?{sessionWeight:item.weight}:{}),
      ...(scored?.scheduled===0?{nonAchievement:true}:{}),
      credit:scored?scored.scheduled?scored.earned/scored.scheduled:0:item.status==="Completed"?1:0};
  });
  const prayerDays=workspace?.prayerAchievementR334??[];
  const weightedHistory=weightedStatisticRowsR334(workspace?.statistics.rows??[],prayerDays,achievementDate);
  const weightedToday=weightedStatisticRowsR334([...todayRows,...(workspace?.statistics.rows??[]).filter(row=>row.date===achievementDate&&row.recoveryBonus)],prayerDays.filter(p=>p.date===achievementDate),achievementDate);
  const displayedDate=historyDate??achievementDate;
  const displayedPrayer=prayerDays.find(p=>p.date===displayedDate);
  const displayedWeightedRows=historyDate?weightedHistory.filter(r=>r.date===displayedDate):weightedToday;
  const displayedScore=summarizeProgress(displayedWeightedRows);
  const recoveryPoints=displayedWeightedRows.filter(row=>!row.recoveryBonus&&"recoveredWeight" in row&&row.completionDate).reduce((total,row)=>total+Math.min(row.weight*statisticEarnedShareR285(row),row.recoveredWeight??0),0);
  const sessionPoints=displayedWeightedRows.reduce((total,row)=>total+(row.kind==="Task"&&definitionsById.get(row.definitionId)?.sessionPlan?row.weight*statisticEarnedShareR285(row):0),0);
  const completionRate=displayedScore.rate??0;
  const achievementWeek=wholeWeekAchievement(weightedHistory,achievementDate,weightedToday),yesterday=yesterdayAchievement(weightedHistory,displayedDate);
  // NOOR_WEEK_HISTORY_NAV_R109: visual paging only. Historical mutations remain R108 commands.
  const firstHistoryDate=weightedHistory.filter(r=>r.date<=achievementDate).map(r=>r.date).sort()[0]??null;
  const canGoOlder=!!firstHistoryDate && !!achievementWeek[6] && shiftStatisticDate(achievementWeek[6].date,(weekShift-1)*7)>=firstHistoryDate;

  const currentWeekStart=achievementWeek[0]?.date;
  const previousWeekStart=currentWeekStart?shiftStatisticDate(currentWeekStart,-7):null;
  const previousWeekRows=previousWeekStart&&currentWeekStart
    ? weightedHistory.filter(row=>row.date>=previousWeekStart&&row.date<currentWeekStart) : [];
  const previousWeekTotals=summarizeProgress(previousWeekRows);
  const visibleWeek=achievementWeek.map(day=>{
    if(weekShift===0)return day;
    const date=shiftStatisticDate(day.date,weekShift*7);
    return {...day,date,current:false,future:false,...summarizeProgress(weightedHistory.filter(r=>r.date===date))};
  });
  const historicalRows=(workspace?.statistics.rows??[]).filter(r=>r.date<achievementDate&&!r.recoveryBonus&&!(r.kind==="Habit"&&prayerDays.find(p=>p.date===r.date)?.score.excludedHabitDefinitionIds.includes(r.definitionId))&&statisticEligible(r)&&["Missed","Pending","Planned","InProgress"].includes(r.status)).sort((a,b)=>b.date.localeCompare(a.date)||b.weight-a.weight);
  const recentMisses=historicalRows.filter(row=>canRecoverDueDate(row.date,achievementDate)&&row.weight>0);
  const recoverable=recentMisses.filter(r=>{const d=definitionsById.get(r.definitionId);return d&&!(r.kind==="Habit"&&prayerHabitCandidateR334(d.title))&&!d.sessionPlan&&!d.beveragePlan&&!["event","appointment"].includes(d.countdownPlan?.kind??"task")&&(!d.measurement||(r.kind==="Task"&&d.state==="Active"&&measuredRecoveryRemainingR288(d.activityLog,r.id,d.measurement.target)>0)||d.activityLog.filter(a=>a.executionId===r.id).reduce((sum,a)=>sum+a.amount,0)>=d.measurement.target);});
  const recoverableSessions=recentMisses.flatMap(row=>{
    const def=definitionsById.get(row.definitionId);
    if(row.kind!=="Task"||def?.state!=="Active")return [];
    return (def.sessionPlan?.sessions??[]).filter(s=>taskSessionRecoveryDueR288(s.scheduledDate,def.oneTimeDate??null,row.date)&&!sessionFinishedR254(s,def.activityLog)).map(session=>({row,session,def,progress:sessionProgressR254(def.activityLog,session.id)}));
  });
  const recoverySchedule=useMemo(()=>recoveryReminderSchedule(achievementDate,view.timeZone),[achievementDate,view.timeZone]);
  const yesterdayDate=shiftStatisticDate(achievementDate,-1);
  const yesterdaySessionIds=new Set(recoverableSessions.filter(item=>item.row.date===yesterdayDate).map(item=>item.row.id));
  const yesterdayOutstanding=historicalRows.filter(row=>row.date===yesterdayDate&&
    (!definitionsById.get(row.definitionId)?.sessionPlan||yesterdaySessionIds.has(row.id)));
  const yesterdayReminder=achievementDate===civilLocalDate(nowMs,view.timeZone)
    ?recoveryReminder(achievementDate,nowMs,recoverySchedule,yesterdayOutstanding,()=>{
      setHistoryDate(null);
      setRecoveryDate(yesterdayDate);
      setSessionRecovery(null);
      setRecoverError("");
      setShowRecovery(true);
    }):null;
  const saveRecoveredSession=async()=>{
    if(!sessionRecovery?.performedOn||busy)return;
    const def=definitionsById.get(sessionRecovery.row.definitionId),s=sessionRecovery.session;
    if(!def)return;
    const amount=s.target===null?0:Number(sessionRecovery.amount),previous=sessionProgressR254(def.activityLog,s.id);
    if(s.target!==null&&(!Number.isFinite(amount)||amount<=0||Math.round((amount+previous)*1e6)>Math.round(s.target*1e6))){setRecoverError("أدخل مقدارًا منجزًا لا يتجاوز المتبقي.");return;}
    setRecoverError("");
    const ok=await onHistoryCommand({type:"recover-task-session-r331",executionId:sessionRecovery.row.id,localDate:sessionRecovery.row.date,performedOn:sessionRecovery.performedOn,taskSessionId:s.id,entryId:sessionRecovery.entryId,amount,note:sessionRecovery.note});
    if(ok)setSessionRecovery(null);else setRecoverError("تعذر تسجيل الجلسة المتأخرة. تحقق من المقدار ثم أعد المحاولة.");
  };
  const recovery=(row:StatisticRow)=>{
    if(busy||!recoverable.some(item=>item.id===row.id))return;
    setRecoverError("");
    const d=definitionsById.get(row.definitionId);
    const remaining=d?.measurement&&row.kind==="Task"?measuredRecoveryRemainingR288(d.activityLog,row.id,d.measurement.target):0;
    setRecoverySave({row,performedOn:"",...(remaining>0?{amount:String(remaining),entryId:globalThis.crypto.randomUUID(),note:""}:{})});
  };
  const saveRecovery=async()=>{
    if(!recoverySave?.performedOn||busy)return;
    const {row,performedOn}=recoverySave;
    setRecoverError("");
    const def=definitionsById.get(row.definitionId),amount=Number(recoverySave.amount);
    if(recoverySave.entryId&&(!def?.measurement||!Number.isFinite(amount)||amount<=0||amount>measuredRecoveryRemainingR288(def.activityLog,row.id,def.measurement.target))){setRecoverError("أدخل مقدارًا لا يتجاوز المتبقي.");return;}
    const ok=await onHistoryCommand(recoverySave.entryId?{type:"record-historical-progress",executionId:row.id,localDate:row.date,performedOn,entryId:recoverySave.entryId,amount,note:recoverySave.note??""}:{type:"recover-historical-execution",executionId:row.id,localDate:row.date,performedOn,
      expectedStatus:row.status as "Missed"|"Pending"|"Planned"|"InProgress"});
    if(ok)setRecoverySave(null);else setRecoverError("تعذر حفظ الاستدراك. أعد المحاولة بعد تحديث البيانات.");
  };
  const prayerDate=historyDate??achievementDate;
  const prayerRecords=confirmedPrayers.find(r=>r.date===prayerDate)?.records??[];
  const openPrayerEditor=(key:PrayerKeyR331,label:string,habitExecutionId?:string)=>{
    const record=prayerRecords.find(row=>row.key===key);
    setPrayerSaveError("");
    setPrayerEditor({key,label,mode:record?.mode??"group",timing:record?.timing??"ontime",...(record?.lateGroupExcuse?{lateGroupExcuse:record.lateGroupExcuse}:{}),...(habitExecutionId?{habitExecutionId}:{})});
  };
  const prayerHabitCompletion=(item:ExecutionItem)=>{
    if(item.kind!=="Habit")return undefined;
    const title=definitionsById.get(item.definitionId)?.title??item.title;
    const key=workspace?.prayerScorePolicyR334?.legacyHabitKeys?.[item.definitionId]??prayerHabitCandidateR334(title);
    if(!key)return undefined;
    const prayer=providedView.prayerTimes.find(row=>row.key===key);
    const available=historyDate?historyDate<achievementDate:!!prayer&&Date.parse(prayer.at)<=nowMs;
    return {
      checked:prayerRecords.some(row=>row.key===key),
      disabled:pendingIds.includes(item.id)||!available,
      open:()=>{setShowRemaining(false);openPrayerEditor(key,prayer?.label??title,item.id);},
    };
  };
  const savePrayer=async(clear=false)=>{
    if(!prayerEditor||busy)return;
    if(!clear&&prayerEditor.mode==="group"&&prayerEditor.timing==="late"&&!prayerEditor.lateGroupExcuse){setPrayerSaveError("حدد هل التأخير بعذر أم بغير عذر.");return;}
    const prior=prayerRecords.find(r=>r.key===prayerEditor.key);
    const ok=await onCommand({type:"record-prayer-r331",localDate:displayedDate,key:prayerEditor.key,mode:clear?null:prayerEditor.mode,timing:clear?null:prayerEditor.timing,expectedRecordedAt:prior?.recordedAt??null,...(!clear&&prayerEditor.mode==="group"&&prayerEditor.timing==="late"&&prayerEditor.lateGroupExcuse?{lateGroupExcuse:prayerEditor.lateGroupExcuse}:{}),...(prayerEditor.habitExecutionId?{habitExecutionId:prayerEditor.habitExecutionId}:{})});
    if(ok)setPrayerEditor(null);else setPrayerSaveError("تعذر حفظ تسجيل الصلاة. حاول مرة أخرى.");
  };
  const recoveryCount=recoverable.length+recoverableSessions.length;
  const recoverySheetDates=[...new Set([...recoverable.map(row=>row.date),...recoverableSessions.map(({row})=>row.date)])].sort().reverse();
  const selectedRecoveryDate=recoveryDate&&recoverySheetDates.includes(recoveryDate)?recoveryDate:recoverySheetDates[0];
  const recoveryDayRows=recoverable.filter(r=>r.date===selectedRecoveryDate);
  const recoveryDaySessions=recoverableSessions.filter(r=>r.row.date===selectedRecoveryDate);
  const taskCategories=new Map<string,ExecutionItem[]>();
  for(const task of [...view.tasks].sort((a,b)=>(definitionsById.get(a.definitionId)?.displayOrder??Number.MAX_SAFE_INTEGER)-(definitionsById.get(b.definitionId)?.displayOrder??Number.MAX_SAFE_INTEGER))){const category=definitionsById.get(task.definitionId)?.category?.trim()||"عام";const list=taskCategories.get(category)??[];list.push(task);taskCategories.set(category,list);}

  const liveTasks=providedView.tasks.filter(t=>{const definition=definitionsById.get(t.definitionId);return t.status!=="Suppressed"&&!["Archived","Paused","Stopped"].includes(definition?.state??"")&&!["event","appointment"].includes(definition?.countdownPlan?.kind??"task")&&sessionDueOnDate(t,achievementDate);});
  const nextTask=liveTasks.filter(t=>["Planned","Pending","InProgress","Deferred"].includes(t.status)).sort((a,b)=>Number(b.status==="InProgress")-Number(a.status==="InProgress")||b.weight-a.weight)[0];
  const taskProgress=(item:ExecutionItem)=>{
    if(item.status==="Completed")return 100;
    const definition=definitionsById.get(item.definitionId);
    const log=definition?.activityLog??[];
    const target=definition?.measurement?.target;
    if(target)return Math.min(100,Math.max(0,Math.round(log.reduce((total,entry)=>total+entry.amount,0)/target*100)));
    const sessions=definition?.sessionPlan?.sessions;
    return sessions?.length?Math.round(sessions.filter(session=>sessionFinishedR254(session,log)).length/sessions.length*100):0;
  };
  const currentTaskProgress=nextTask?taskProgress(nextTask):null;
  const openTaskSheet=(item?:ExecutionItem,historical=false)=>{
    setTaskSheetHistory(historical);
    setTaskSheetId(item?.id??null);
    setShowTaskList(true);
  };
  const sheetTask=(taskSheetHistory?view.tasks:providedView.tasks).find(item=>item.id===taskSheetId);
  const renderSheetTask=(item:ExecutionItem,showSessions=false)=><ActivityCard
    key={item.id} item={item} definition={definitionsById.get(item.definitionId)}
    busy={busy||lockedIds.includes(item.id)} pending={pendingIds.includes(item.id)}
    onCommand={taskSheetHistory?historicalCommand:onCommand} historicalDate={taskSheetHistory?historyDate:null} todayDate={providedView.localDate??undefined} showSessions={showSessions}/>;
  const weekRows=[...weightedHistory.filter(r=>r.date!==achievementDate),...weightedToday].filter(r=>visibleWeek.some(d=>!d.future&&d.date===r.date));
  const weekTotals=summarizeProgress(weekRows);
  const countScheduledSessions=(dates:ReadonlySet<string>)=>{
    let scheduled=0,completed=0;
    const seen=new Set<string>();
    for(const row of [...weightedHistory.filter(row=>row.date!==achievementDate),...weightedToday]){
      if(row.kind!=="Task"||row.recoveryBonus||!dates.has(row.date)||!statisticEligible(row))continue;
      const definition=definitionsById.get(row.definitionId);
      if(!definition?.sessionPlan)continue;
      for(const session of definition.sessionPlan.sessions){
        if(session.scheduledDate!==row.date)continue;
        const occurrence=`${definition.id}:${session.id}:${row.date}`;
        if(seen.has(occurrence))continue;
        seen.add(occurrence);
        scheduled++;
        const activity=definition.activityLog.filter(entry=>entry.taskSessionId===session.id&&entry.localDate<=row.date);
        if((session.completedAt&&activity.some(entry=>entry.at===session.completedAt))||
           (session.target!==null&&sessionProgressR254(activity,session.id)>=session.target))completed++;
      }
    }
    return {scheduled,completed};
  };
  const daySessions=countScheduledSessions(new Set([displayedDate]));
  const weekSessions=countScheduledSessions(new Set(visibleWeek.filter(day=>!day.future).map(day=>day.date)));
  const weekPrayerScore=summarizeProgress(weekRows.filter(row=>row.kind==="Prayer"));
  const prayerHabitMappings=workspace?.prayerScorePolicyR334?.legacyHabitKeys;
  const completedPrayerHabits=[
    ...(workspace?.statistics.rows??[]).filter(row=>row.date<achievementDate),
    ...todayRows,
  ].flatMap(row=>{
    if(row.kind!=="Habit"||row.status!=="Completed"||!statisticEligible(row))return [];
    const key=prayerHabitMappings?.[row.definitionId]??prayerHabitCandidateR334(row.title);
    return key?[{date:row.date,key}]:[];
  });
  const todayPrayerSchedule=R331_PRAYERS.map(key=>({
    key,at:Date.parse(providedView.prayerTimes.find(prayer=>prayer.key===key)?.at??""),
  }));
  const trustedPrayerKeys=prayerDays.find(day=>day.date===achievementDate)?.score.rows.map(row=>row.key);
  const elapsedPrayerKeys=todayPrayerSchedule.every(prayer=>Number.isFinite(prayer.at)&&civilLocalDate(prayer.at,view.timeZone)===achievementDate)
    ?todayPrayerSchedule.filter(prayer=>prayer.at<=nowMs).map(prayer=>prayer.key):trustedPrayerKeys;
  const weeklyCard=weeklyCardSummaryR332(weekRows,visibleWeek,workspace?.prayerHistoryR331??[],prayerDays,completedPrayerHabits,
    elapsedPrayerKeys?{date:achievementDate,keys:elapsedPrayerKeys}:undefined);
  const weekFormats=useMemo(()=>({date:new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn",{day:"numeric",month:"numeric",timeZone:"UTC"}),weekday:new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn",{weekday:"long",timeZone:"UTC"})}),[]);
  const weekDateLabel=(date:string,weekday=false)=>(weekday?weekFormats.weekday:weekFormats.date).format(new Date(date+"T00:00:00Z"));

  const beverageRows=useMemo<readonly BeverageRowR294[]>(()=>view.habits.flatMap(execution=>{
    const definition=definitionsById.get(execution.definitionId);
    if(!definition?.beveragePlan||(definition.state==="Archived"&&historyDate===null))return [];
    return [{id:definition.id,executionId:execution.id,title:definition.title,category:definition.category,
      ...(definition.description!==undefined?{description:definition.description}:{}),
      revisionId:definition.revisionId,startDate:definition.startDate,endDate:definition.endDate,
      weight:definition.weight,importance:definition.importance as BeverageRowR294["importance"],status:execution.status,
      plan:definition.beveragePlan,log:definition.activityLog}];
  }),[view.habits,workspace]);
  const grouped = useMemo(() => {
    const map=new Map<string,{definition?:DefinitionItem;execution:ExecutionItem}[]>();
    for(const execution of view.habits){const definition=definitionsById.get(execution.definitionId);if(definition?.beveragePlan)continue;const category=(definition?.category??'عام').trim().replace(/\s+/g,' ');const rows=map.get(category)??[];rows.push({...(definition?{definition}:{}),execution});map.set(category,rows);}
    for(const rows of map.values())rows.sort((a,b)=>(a.definition?.displayOrder??Number.MAX_SAFE_INTEGER)-(b.definition?.displayOrder??Number.MAX_SAFE_INTEGER)||(a.definition?.timeOfDay??'99:99').localeCompare(b.definition?.timeOfDay??'99:99')||(a.definition?.title??a.execution?.title??'').localeCompare(b.definition?.title??b.execution?.title??'','ar'));
    const categories=(workspace?.categories??[]).map(c=>c.trim().replace(/\s+/g,' '));const rank=(c:string)=>{const i=categories.indexOf(c);return i<0?Number.MAX_SAFE_INTEGER:i;};
    return [...map.entries()].sort(([a],[b])=>rank(a)-rank(b)||a.localeCompare(b,'ar'));
  }, [view.habits, workspace]);
  // NOOR_INPAGE_HISTORY_R110: a historical status correction can NEVER use today's command.
  const historicalCommand=async(cmd:NoorPersonalCommandInput):Promise<boolean>=>{
    const todayDate=providedView.localDate??workspace?.statistics.currentDate??"";
    if(!historyDate||!validStatisticDate(historyDate)||!validStatisticDate(todayDate)||historyDate>=todayDate||busy)return false;
    if(cmd.type!=="set-execution-completed"&&cmd.type!=="record-activity"&&cmd.type!=="edit-activity-note")return false;
    const row=workspace?.statistics.rows.find(row=>row.date===historyDate && row.id===cmd.executionId);
    if(!row || !["Completed","Pending","Planned","InProgress","Missed"].includes(row.status))return false;
    if(cmd.type==="set-execution-completed"){
      if(cmd.completed){
        if(recoverable.some(item=>item.id===row.id)){recovery(row);return true;}
        if(recoverableSessions.some(item=>item.row.id===row.id)){
          setShowTaskList(false);
          setRecoveryDate(row.date);
          setShowRecovery(true);
        }
        return false;
      }
      return onHistoryCommand({type:"correct-historical-execution",executionId:row.id,localDate:historyDate,expectedStatus:row.status as "Completed"|"Pending"|"Planned"|"InProgress"|"Missed",completed:cmd.completed});
    }
    if(cmd.type==="record-activity"){
      if(cmd.endReason!==null)return false; // Historical task completion is a status correction, never a global finish.
      return onHistoryCommand({type:"record-historical-progress",executionId:row.id,localDate:historyDate,entryId:cmd.entryId,note:cmd.note,amount:cmd.amount});
    }
    const def=workspace?.definitions.find(d=>d.id===row.definitionId);
    if(!def?.activityLog.some(entry=>entry.id===cmd.entryId&&entry.executionId===row.id))return false;
    return onHistoryCommand(cmd);
  };
  const nextPrayer=liveNextPrayer(view.prayerTimes,view.nextPrayer,nowMs);
  const countdown = nextPrayer ? remainingPrayerSeconds(nextPrayer.at, nowMs) : 0;
  const gregorianParts = new Intl.DateTimeFormat(
    "ar-SA-u-ca-gregory-nu-latn",
    { weekday:"long", day:"numeric", month:"long", year:"numeric", timeZone:view.timeZone },
  ).formatToParts(new Date(nowMs));
  const weekday = datePart(gregorianParts,"weekday");

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    setWeather(null);
    setWeatherUnavailable(false);
    const refreshWeather = async () => {
      const value = await loadCurrentWeather(location);
      if (cancelled) return;
      setWeatherUnavailable(!value);
      if (value) setWeather(value);
      timer = window.setTimeout(() => { void refreshWeather(); }, value ? 15 * 60 * 1000 : 60 * 1000);
    };
    void refreshWeather();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [location.city,location.country,location.latitude,location.longitude]);

  const nextKey = nextPrayer?.key ?? null;

  const night = nightCountdownState(view.prayerTimes,nowMs,view.nextFajrAt,view.precedingNight);
  // The owner requested Jumu'ah to use the very same trusted Dhuhr instant.
  const isFriday=r232LocalWeekday(nowMs,view.timeZone)===5;
  const eventTimes = [
    ...view.prayerTimes.map(p=>({
      ...p,
      label:isFriday&&p.key==="dhuhr"?"الجمعة":p.label,
      at:p.key===nextPrayer?.key?nextPrayer.at:p.at,
    })),
    ...(night ? [
      { key:"midnight", label:"منتصف الليل", at:night.midnight },
      { key:"last-third", label:"الثلث الأخير", at:night.lastThird },
    ] : []),
  ];
  const notificationRows:StatisticRow[]=[...(workspace?.statistics.rows??[]).filter(row=>row.date<achievementDate&&!row.recoveryBonus),...todayRows];
  const notificationAlerts=noorDueRemindersR314(notificationRows,workspace?.definitions??[],achievementDate,nowMs,view.timeZone);
  const appointmentNotifications:NoorNotificationAppointmentR338[]=(workspace?.definitions??[])
    .flatMap(definition=>{
      const plan=definition.countdownPlan;
      if(definition.state!=="Active"||!plan||plan.kind==="task")return [];
      const atMs=appointmentInstantR324(plan.date,plan.time,view.timeZone);
      if(atMs===null||atMs<=nowMs)return [];
      return [{id:definition.id,title:definition.title,atMs,scheduledFor:new Date(atMs).toISOString(),when:new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn",{
        timeZone:view.timeZone,weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true,
      }).format(new Date(atMs)),remaining:remainingAppointment(atMs,nowMs)}];
    })
    .sort((a,b)=>a.atMs-b.atMs)
    .slice(0,5)
    .map(({id,title,when,remaining,scheduledFor})=>({id,title,when,remaining,scheduledFor}));
  const navigateToReminder=(definitionId:string)=>{
    setHistoryDate(null);
    setWeekShift(0);
    window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>{
      const card=Array.from(document.querySelectorAll<HTMLElement>(".np-activity-item[data-definition-id]"))
        .find(element=>element.dataset.definitionId===definitionId);
      const section=card??document.getElementById(definitionsById.get(definitionId)?.kind==="Habit"?"noor-r323-habits":"noor-r323-tasks");
      section?.scrollIntoView({behavior:"smooth",block:"center"});
    }));
  };
  const openUpcomingAppointments=()=>{
    setHistoryDate(null);
    setWeekShift(0);
    window.requestAnimationFrame(()=>{
      const trigger=document.querySelector<HTMLButtonElement>('[data-testid="r322-open-appointments"]');
      trigger?.scrollIntoView({behavior:"smooth",block:"center"});
      trigger?.click();
    });
  };

  const dateOnlyParts = new Intl.DateTimeFormat(
    "ar-SA-u-ca-gregory-nu-latn",
    { day:"numeric", month:"long", year:"numeric", timeZone:view.timeZone },
  ).formatToParts(new Date(nowMs));
  const gregorianDate = `${datePart(dateOnlyParts,"day")} ${datePart(dateOnlyParts,"month")} ${datePart(dateOnlyParts,"year")}`;
  const hijriDateParts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn",{day:"numeric",month:"long",year:"numeric",timeZone:view.timeZone}).formatToParts(new Date(nowMs));
  const compactCalendarDate = (calendar: "gregory" | "islamic-umalqura"): string => {
    const parts = new Intl.DateTimeFormat("en-GB-u-nu-latn",{calendar,day:"2-digit",month:"2-digit",year:"numeric",timeZone:view.timeZone}).formatToParts(new Date(nowMs));
    return `${datePart(parts,"day")}/${datePart(parts,"month")}/${datePart(parts,"year")}`;
  };


  const prayerSymbol = (key: string): ReactElement => {
    if (key === "isha" || key === "midnight" || key === "last-third") {
      return <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><path d="M17.7 15.8A7.7 7.7 0 0 1 8.2 6.3a8 8 0 1 0 9.5 9.5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"/></svg>;
    }
    if (key === "sunrise" || key === "maghrib") {
      return <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><path d="M4 18h16M7 15a5 5 0 0 1 10 0M12 3v3M4.9 7.9 7 10M19.1 7.9 17 10" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5"/></svg>;
    }
    return <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.5"/><path d="M12 2.8v2.3M12 18.9v2.3M2.8 12h2.3M18.9 12h2.3M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5"/></svg>;
  };

  // R381: public historical anniversaries, never the owner's editable personal records.
  const eventCivilToday=civilLocalDate(nowMs,view.timeZone);
  const publicHistory=usePublicHistory(eventCivilToday,showHistoryEvents&&historyEventPeriod==="week");
  const historicalPreview=publicHistory.matches.find(row=>row.offset===0&&row.event.scope==="islamic")??publicHistory.matches.find(row=>row.offset===0);
  const filteredHistoricalEvents=publicHistory.matches.filter(row=>(historyEventPeriod==="week"||row.offset===0)&&(historyEventCalendar==="all"||row.event.calendar===historyEventCalendar));
  const {hours:fridayHoursForPrayer}=noorFridayDisplay({nowMs,timeZone:view.timeZone,prayers:view.prayerTimes,upcomingFriday:view.upcomingFriday,sunriseOffsetMinutes:timePreferences.afterSunrise});
  const weatherState=weather?.weatherCode;
  const sunAt=Date.parse(view.prayerTimes.find(p=>p.key==="sunrise")?.at??"");
  const sunsetAt=Date.parse(view.prayerTimes.find(p=>p.key==="maghrib")?.at??"");
  const isDaylight=Number.isFinite(sunAt)&&Number.isFinite(sunsetAt)?nowMs>=sunAt&&nowMs<sunsetAt:weather?.isDay??undefined;
  const sky=weatherState==null?"unknown":weatherState===0?"clear":weatherState<=2?"partly":weatherState===3?"cloudy":weatherState<50?"fog":"precipitation";
  const weatherIcon=sky==="clear"?(isDaylight===false?"stars":"sun")
    :sky==="partly"?(isDaylight===false?"cloudMoon":"cloudSun")
    :sky==="cloudy"?"cloud":sky==="fog"?"fog":sky==="precipitation"?"rain":null;
  const weatherLabel={clear:"صحو",partly:"غائم جزئيًا",cloudy:"غائم",fog:"ضباب",precipitation:"هطول",unknown:""}[sky];
  return <>
    <div className="np-topbar np-r323-header np-r339-header" data-testid="platform-topbar" data-daylight={isDaylight===undefined?"unknown":isDaylight?"day":"night"} data-sky={sky}>
      <div className="np-r323-greeting"><span className="np-greeting-text">{personalGreeting(nowMs,view.timeZone,view.prayerTimes,timePreferences.afterSunrise,timePreferences.beforeDhuhr)}{workspace?.profile?.displayName?<>{"، "}<bdi>{workspace.profile.displayName}</bdi></>:null}</span>{isDaylight===false?<span aria-hidden="true">☾</span>:null}</div>
<div className="np-header-clock" data-testid="live-clock">{formatLiveClock(nowMs,view.timeZone)}</div>
      <div className="np-header-calendar" data-testid="header-information">
        <div className="np-header-day">{weekday}</div>
        <div className="np-header-date-pair">
          <div className="np-header-date-block">
            <span className="np-header-date-main"><span className="np-header-date-accessible">{gregorianDate}</span><span aria-hidden="true" className="np-date-full"><span className="np-date-month">{datePart(dateOnlyParts,"day")} {datePart(dateOnlyParts,"month")}</span><span className="np-date-year"> {datePart(dateOnlyParts,"year")}</span></span><span aria-hidden="true" className="np-date-compact">{compactCalendarDate("gregory")}</span></span>
            <span className="np-header-date-caption">التاريخ الميلادي</span>
          </div>
          <span className="np-header-date-divider" />
          <div className="np-header-date-block">
            <span className="np-header-date-main hijri"><span className="np-header-date-accessible">{dates.hijri}</span><span aria-hidden="true" className="np-date-full"><span className="np-date-month">{datePart(hijriDateParts,"day")} {datePart(hijriDateParts,"month")}</span><span className="np-date-year"> {datePart(hijriDateParts,"year")} هـ</span></span><span aria-hidden="true" className="np-date-compact">{compactCalendarDate("islamic-umalqura")}</span></span>
            <span className="np-header-date-caption">التاريخ الهجري</span>
          </div>
        </div>
      </div>

      <div className="np-header-status">
        <div className="np-header-location" data-testid="header-location">
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><path d="M12 21s6-5.3 6-11a6 6 0 1 0-12 0c0 5.7 6 11 6 11Z" stroke="currentColor" strokeWidth="1.5"/><circle cx="12" cy="10" r="2" stroke="currentColor" strokeWidth="1.5"/></svg>
          <span>{location.city}{location.country ? `، ${location.country}` : ""}</span>
        </div>
        {weather&&Object.values(weather).some(value=>value!==null)?<div className="np-header-weather" data-testid="header-weather" role="group" aria-label="حالة الطقس الحالية">
          <span className="np-weather-primary">
            {weatherIcon?<NoorR323Icon name={weatherIcon}/>:null}
            {weather.temperatureC!==null?<bdi className="np-header-temperature" data-testid="header-temperature" aria-label="درجة الحرارة">{arabicNumber(Math.round(weather.temperatureC))}°</bdi>:null}
            {weatherLabel?<span className="np-weather-condition">{weatherLabel}</span>:null}
          </span>
          <span className="np-weather-details" data-testid="header-weather-details">
            {weather.windSpeedKmh!==null?<WeatherMetric icon="wind" label="سرعة الرياح" value={`${arabicNumber(Math.round(weather.windSpeedKmh))} كم/س`}/>:null}
            {weather.windDirectionDeg!==null?<WeatherMetric icon="direction" label="اتجاه قدوم الرياح" value={`${arabicNumber(Math.round(weather.windDirectionDeg)%360)}°`} rotation={weather.windDirectionDeg}/>:null}
            {weather.uvIndex!==null?<WeatherMetric icon="uv" label="مؤشر الأشعة فوق البنفسجية" value={arabicNumber(Math.round(weather.uvIndex*10)/10)}/>:null}
            {weather.rainMm!==null||weather.precipitationMm!==null?<WeatherMetric icon="drop" label="كمية الهطول" value={`${arabicNumber(Math.round((weather.rainMm??weather.precipitationMm??0)*10)/10)} مم`}/>:null}
          </span>
        </div>:<small className="np-header-weather-status" role="status">{weatherUnavailable?"الطقس غير متاح حاليًا":"جارٍ تحديث الطقس…"}</small>}
      </div>

      <div className="np-brand np-r339-brand">
        <span className="np-r339-wordmark" dir="ltr">
          <span><NoorWordmark /> Personal</span>
        </span>
      </div>
      <button type="button" className="np-r339-profile np-r340-settings" aria-label="الضبط" onClick={onOpenSettings}><NoorR323Icon name="settings"/></button>
      <div className="np-top-actions"><button type="button" className="np-r339-profile" aria-label="الملف الشخصي" onClick={onOpenAccount}>{workspace?.profile?.avatarUrl?<img className="np-header-avatar" alt="" src={workspace.profile.avatarUrl}/>:<NoorR323Icon name="user"/>}</button><NoorNotificationCenterR338 achievementNotices={[
        ...(yesterdayReminder?[yesterdayReminder]:[]),
        ...(previousWeekStart&&previousWeekTotals.rate!==null?[{id:`achievement-week:${previousWeekStart}`,targetId:previousWeekStart,scheduledFor:`${previousWeekStart}T00:00:00.000Z`,title:"ملخص الأسبوع الماضي",detail:`${previousWeekTotals.rate}% إنجاز موزون · ${previousWeekTotals.completed} مكتمل · ${previousWeekTotals.scheduled-previousWeekTotals.completed} غير مكتمل`,open:()=>{setHistoryDate(null);setWeekShift(-1);requestAnimationFrame(()=>document.querySelector('[data-testid="r332-weekly-card"]')?.scrollIntoView({block:"start"}));}}]:[]),
      ]} alerts={notificationAlerts} appointments={appointmentNotifications} history={workspace?.notificationHistory?.map(entry=>({id:entry.id,kind:entry.kind,title:entry.title,targetId:entry.targetId,scheduledFor:entry.scheduledFor,occurredAt:entry.occurredAt,readAt:entry.readAt}))??[]} todayDate={achievementDate} nowMs={nowMs} onObserve={onCommand} onMarkRead={(notificationId,expectedReadAt)=>onCommand({type:"mark-notification-read",notificationId,expectedReadAt})} onOpenReminder={navigateToReminder} onOpenAppointment={openUpcomingAppointments} onOpenSettings={onOpenReminders}/></div>
    </div>

    <div className="np-r323-home-grid np-r331-home-grid" data-testid="r323-approved-dashboard">
    <section className="np-r331-board np-card" data-testid="r331-announcement-board" data-board-date={achievementDate} aria-label="لوحة نور لليوم الحالي">
      <header><NoorR323Icon name="grid"/><h2>لوحة نور</h2>{historyDate?<small>اليوم الحالي · {weekDateLabel(achievementDate)}</small>:null}</header>
      <div className="np-r331-board-grid">
      <button type="button" className="np-r331-tile np-r331-small np-r369-prayer-tile" onClick={openPrayerTimes}><NoorR323Icon name="mosque"/><span>الصلاة القادمة</span><strong>{nextPrayer?eventTimes.find(p=>p.key===nextPrayer.key)?.label??"الفجر":"—"}</strong><small className="np-r369-prayer-countdown" dir="ltr">{nextPrayer?formatCountdown(countdown):"—"}</small></button>
      <div className="np-r331-tile np-r331-tile-next"><UpcomingCountdownR301 definitions={workspace?.definitions??[]} nowMs={nowMs} timeZone={view.timeZone} onAdd={onAddCountdown} personalDefault religiousEvents={religiousEventsR324({prayers:view.prayerTimes,nowMs,timeZone:view.timeZone,nextFajrAt:view.nextFajrAt,precedingNight:view.precedingNight,preferences:timePreferences,night})}/></div>
      <div className="np-r331-tile np-r331-tile-time"><NoorR232TimeWindows prayers={view.prayerTimes} nowMs={nowMs} timeZone={view.timeZone} preferences={timePreferences} onPreferencesChange={onTimePreferencesChange} nextFajrAt={view.nextFajrAt??undefined} precedingNight={view.precedingNight} upcomingFriday={view.upcomingFriday} fridayCity={location.city}
      selectedFridayHour={workspace?.fridayMosqueVisits.find(v=>v.localDate===civilLocalDate(nowMs,view.timeZone))?.hour??null}
      fridaySelectionBusy={busy}
      onSelectFridayHour={(hour)=>{
        const selected=workspace?.fridayMosqueVisits.find(v=>v.localDate===civilLocalDate(nowMs,view.timeZone))?.hour??null;
        if(busy)return;
        void onCommand({type:"set-friday-mosque-hour",hour:selected===hour?null:hour,expectedHour:selected});
      }}/></div>
      <button type="button" className="np-r331-tile np-r331-small np-r339-recovery"
        aria-haspopup="dialog" aria-expanded={showRecovery}
        onClick={()=>{setRecoveryDate(null);setSessionRecovery(null);setRecoverError("");setShowRecovery(true);}}>
        <span>تدارك ما فاتك</span>
        <strong aria-label={`${recoveryCount} عنصر قابل للتدارك`}>
          {arabicNumber(recoveryCount)}
        </strong>
      </button>
      <button type="button" className="np-r331-tile np-r331-small np-compact-task" aria-label="المهمة الحالية" aria-haspopup="dialog" onClick={()=>openTaskSheet(nextTask)}><strong>{nextTask?.title??"لا مهام متبقية"}</strong>{currentTaskProgress!==null?<span dir="ltr">{currentTaskProgress}%</span>:null}</button>
      <button type="button" className="np-r331-tile np-r331-small" onClick={()=>{setHistoryEventPeriod(historicalPreview?.offset===0?"today":"week");setHistoryEventCalendar("all");setShowHistoryEvents(true);}}><NoorR323Icon name="calendar"/><span>الأحداث التاريخية</span><strong>{historicalPreview?.event.title??(publicHistory.loading?"جارٍ الجلب":publicHistory.unavailable?"غير متاح حاليًا":"لا أحداث اليوم")}</strong>{historicalPreview?<small>{Math.abs(historicalPreview.event.year)} {historicalPreview.event.calendar==="hijri"?"هـ":historicalPreview.event.year<0?"ق.م":"م"}</small>:null}</button>
      </div>
    </section>
    {showHistoryEvents?createPortal(<div className="np-r331-overlay np-r339-overlay np-r381-history-overlay" style={dashboardDialog} onMouseDown={e=>{if(e.target===e.currentTarget)setShowHistoryEvents(false);}}><section className="np-r331-sheet np-r381-history-sheet" role="dialog" aria-modal="true" aria-label="الأحداث التاريخية" onKeyDown={e=>{if(e.key==="Escape")setShowHistoryEvents(false);}}><header><div className="np-r381-history-heading"><NoorR323Icon name="calendar"/><div><h2>حدث في مثل هذا اليوم</h2><small>{weekDateLabel(eventCivilToday)}</small></div></div><button type="button" aria-label="إغلاق الأحداث التاريخية" onClick={()=>setShowHistoryEvents(false)}>×</button></header><div className="np-r331-options" aria-label="الفترة">{([["today","اليوم"],["week","الأيام السبعة القادمة"]] as const).map(([id,label])=><button type="button" key={id} aria-pressed={historyEventPeriod===id} onClick={()=>setHistoryEventPeriod(id)}>{label}</button>)}</div><div className="np-r331-options" aria-label="التقويم">{([["all","الكل"],["gregorian","ميلادي"],["hijri","هجري"]] as const).map(([id,label])=><button type="button" key={id} aria-pressed={historyEventCalendar===id} onClick={()=>setHistoryEventCalendar(id)}>{label}</button>)}</div><div className="np-r381-history-content">{filteredHistoricalEvents.map(({event,date,offset})=><article className="np-r339-history-event np-r381-history-event" key={event.id+"-"+date}><details className="np-r382-history-detail"><summary className="np-r381-history-event-head">{event.image?<span className="np-r381-history-image"><img src={event.image.url} alt={event.title} loading="lazy" referrerPolicy="no-referrer"/></span>:<span className="np-r381-history-icon"><NoorR323Icon name={event.category.includes("حروب")||event.category.includes("غزوات")?"shield":event.category.includes("العلم")?"stars":"calendar"}/></span>}<div>{offset>0?<small>{weekDateLabel(date,true)} · {weekDateLabel(date)}</small>:null}<small className="np-r381-history-date">{historyDateLabel(event)}</small><h3>{event.title}</h3></div></summary><p>{event.details}</p><div className="np-r381-history-links"><a href={event.sourceUrl} target="_blank" rel="noopener noreferrer">المصدر: {event.source}</a>{event.articleUrl?<a href={event.articleUrl} target="_blank" rel="noopener noreferrer">{event.scope==="islamic"?"المرجع التاريخي":"النص الأصلي"}</a>:null}{event.wikidataUrl?<a href={event.wikidataUrl} target="_blank" rel="noopener noreferrer">Wikidata</a>:null}{event.image?<a href={event.image.sourceUrl} target="_blank" rel="noopener noreferrer">الصورة: {event.image.artist} · {event.image.license}</a>:null}{event.scope==="world"?<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>:null}</div></details></article>)}{publicHistory.loading?<p role="status">جارٍ جلب الأحداث التاريخية…</p>:!filteredHistoricalEvents.length?<p role="status">{publicHistory.unavailable?"تعذر جلب بعض المصادر حاليًا.":"لا توجد أحداث مطابقة في المصادر المتاحة."}</p>:null}{publicHistory.unavailable&&filteredHistoricalEvents.length?<small role="status">بعض المصادر غير متاحة حاليًا.</small>:null}</div></section></div>,document.body):null}
    {showTaskList?createPortal(<div className="np-r331-overlay np-r339-overlay np-current-task-overlay" style={dashboardDialog} onMouseDown={e=>{if(e.target===e.currentTarget)setShowTaskList(false);}}><section className="np-r331-sheet" role="dialog" aria-modal="true" aria-label="المهام" onKeyDown={e=>{if(e.key==="Escape"&&!e.defaultPrevented)setShowTaskList(false);}}><header><h2>{sheetTask?.title??"المهام"}</h2><button type="button" aria-label="إغلاق المهام" onClick={()=>setShowTaskList(false)}>×</button></header><div className="np-page np-r339-task-sheet" dir="rtl">{sheetTask?<>{!definitionsById.get(sheetTask.definitionId)?.measurement?<div className="np-r340-task-progress np-current-task-sheet-progress"><progress max={100} value={taskProgress(sheetTask)} aria-label="تقدم المهمة الحالية"/><strong>{taskProgress(sheetTask)}%</strong></div>:null}{renderSheetTask(sheetTask,true)}</>:null}
    {taskSheetHistory?null:sheetTask?<details><summary>المهام الأخرى</summary>{[...liveTasks].filter(item=>item.id!==sheetTask.id).sort((a,b)=>b.weight-a.weight).map(item=>renderSheetTask(item))}</details>:[...liveTasks].sort((a,b)=>b.weight-a.weight).map(item=>renderSheetTask(item))}</div>{!taskSheetHistory&&!liveTasks.length?<p>لا توجد مهام اليوم.</p>:null}{!taskSheetHistory&&(workspace?.definitions??[]).filter(d=>d.kind==="Task"&&d.state==="Active"&&!providedView.tasks.some(t=>t.definitionId===d.id)&&!["appointment","event"].includes(d.countdownPlan?.kind??"task")).map(d=><div key={d.id} className="np-r331-recovery-row"><div><strong>{d.title}</strong><small>{d.category} · {d.startDate}</small></div>{(recoverableSessions.some(x=>x.def.id===d.id)||recoverable.some(x=>x.definitionId===d.id))?<button type="button" onClick={()=>{const match=recoverableSessions.find(x=>x.def.id===d.id);setShowTaskList(false);setRecoveryDate(match?.row.date??recoverable.find(x=>x.definitionId===d.id)?.date??null);setSessionRecovery(null);setRecoverError("");setShowRecovery(true);}}>تدارك الفائت</button>:null}</div>)}</section></div>,document.body):null}
    {recoverySave||sessionRecovery?createPortal(<div className="np-r331-overlay np-recovery-date-overlay" style={recoveryViewport}
      onMouseDown={event=>{if(event.target===event.currentTarget&&!busy){setRecoverySave(null);setSessionRecovery(null);}}}>
      <section className="np-r331-sheet np-recovery-date-sheet" role="dialog" aria-modal="true" aria-label="تسجيل إتمام فائت"
        onKeyDown={event=>{if(event.key==="Escape"&&!busy){setRecoverySave(null);setSessionRecovery(null);}keepFocusInDialog(event);}}>
        <header><h2>تسجيل إتمام فائت</h2><button type="button" aria-label="إغلاق تسجيل الإتمام" disabled={busy}
          onClick={()=>{setRecoverySave(null);setSessionRecovery(null);}}><NoorCloseGlyph/></button></header>
        <form onSubmit={event=>{event.preventDefault();void (sessionRecovery?saveRecoveredSession():saveRecovery());}}>
          {(()=>{
            const row=(recoverySave??sessionRecovery)!.row;
            const performedOn=(recoverySave??sessionRecovery)!.performedOn;
            const session=sessionRecovery?.session;
            const weight=session?(row.sessionWeight??row.weight):row.weight;
            const measure=definitionsById.get(row.definitionId);
            const fraction=session?sessionAchievementShare(session,Number(sessionRecovery?.amount)||0):recoverySave?.entryId&&measure?.measurement?Math.min(1,Math.max(0,Number(recoverySave.amount)||0)/measuredRecoveryTargetR288(measure.activityLog,row.id,measure.measurement.target)):1;
            const points=(weight:number)=>Number(weight.toFixed(3));
            const dates=Array.from({length:RECOVERY_LOOKBACK_DAYS+1},(_,index)=>shiftStatisticDate(achievementDate,index-RECOVERY_LOOKBACK_DAYS)).filter(date=>date>=row.date);
            return <>
              <h3>{session?.title??row.title}</h3><p>الاستحقاق {weekDateLabel(row.date,true)} ، وزن {points(weight)} نقطة</p>
              <fieldset><legend>متى تم الإتمام فعليًا؟</legend>{dates.map(date=><label key={date}>
                <input type="radio" name="recovery-date" value={date} checked={date===performedOn}
                  onChange={()=>{if(sessionRecovery)setSessionRecovery({...sessionRecovery,performedOn:date});else if(recoverySave)setRecoverySave({...recoverySave,performedOn:date});}}/>
                <span>{date===achievementDate?"اليوم":date===yesterdayDate?"أمس":weekDateLabel(date,true)} · {weekDateLabel(date)}{date===row.date?" · يوم الاستحقاق":""}</span>
              </label>)}</fieldset>
              {sessionRecovery&&session?.target!==null?<label className="np-recovery-input">المقدار المنجز<input type="number" inputMode="decimal"
                value={sessionRecovery.amount} min="0.000001" step="any" required onChange={event=>setSessionRecovery({...sessionRecovery,amount:event.currentTarget.value})}/></label>:null}
              {recoverySave?.entryId?<><label className="np-recovery-input">المقدار المنجز<input data-testid="r288-measured-recovery-amount" type="number" inputMode="decimal" min="0.000001" step="any" required value={recoverySave.amount??""} onChange={e=>setRecoverySave({...recoverySave,amount:e.currentTarget.value})}/></label><label className="np-recovery-input">ملاحظة اختيارية<textarea dir="rtl" rows={2} maxLength={2000} value={recoverySave.note??""} onChange={e=>setRecoverySave({...recoverySave,note:e.currentTarget.value})}/></label></>:null}
              {sessionRecovery?<label className="np-recovery-input">ملاحظة اختيارية<textarea dir="rtl" rows={2} maxLength={2000}
                value={sessionRecovery.note} onChange={event=>setSessionRecovery({...sessionRecovery,note:event.currentTarget.value})}/></label>:null}
              <div className="np-recovery-points"><span>الوزن المحتسب ليوم الاستحقاق</span><strong>{performedOn?`${points(weight*fraction*recoveryCreditR367(row.date,performedOn))} نقطة (${points(100*recoveryCreditR367(row.date,performedOn))}%)`:"اختر يوم الإتمام"}</strong></div>
              {recoverError?<p role="alert">{recoverError}</p>:null}
              <footer><button type="submit" disabled={busy||!(recoverySave??sessionRecovery)?.performedOn}>حفظ الإتمام</button><button type="button" disabled={busy}
                onClick={()=>{setRecoverySave(null);setSessionRecovery(null);}}>إلغاء</button></footer>
            </>;
          })()}
        </form>
      </section>
    </div>,document.body):null}
    {showRecovery?createPortal(<div className="np-r331-overlay" style={dashboardDialog} onMouseDown={event=>{if(event.target===event.currentTarget)setShowRecovery(false);}}><section className="np-r331-sheet" role="dialog" aria-modal="true" aria-label="تدارك الفائت" onKeyDown={e=>{if(e.key==="Escape")setShowRecovery(false);}}><header><h2>تدارك الفائت</h2><button type="button" onClick={()=>{setSessionRecovery(null);setShowRecovery(false);}} aria-label="إغلاق التدارك">×</button></header><div className="np-r339-recovery-days">{recoverySheetDates.map(date=><button type="button" key={date} aria-pressed={date===selectedRecoveryDate} onClick={()=>{setRecoveryDate(date);setSessionRecovery(null);setRecoverError("");}}>{weekDateLabel(date,true)}<br/>{weekDateLabel(date)}</button>)}</div>{recoveryDaySessions.length?<h3>جلسات مجدولة فائتة</h3>:null}{recoveryDaySessions.map(({row,session,def,progress})=><article key={row.id+"-"+session.id} className="np-r331-recovery-row"><div><strong>{session.title}</strong><small>{def.title} · {row.date} · وزن الجلسة {row.sessionWeight??row.weight}</small>{session.target!==null?<small>{progress} / {session.target} {def.measurement?.unit??""}</small>:null}</div><button type="button" disabled={busy} onClick={()=>{setRecoverError("");setSessionRecovery({row,session,entryId:globalThis.crypto.randomUUID(),amount:session.target===null?"0":String(Math.round((session.target-progress)*1e6)/1e6),note:"",performedOn:""});}}>تسجيل التقدم</button></article>)}{!recoveryCount?<p role="status">لا يوجد فائت قابل للتدارك في آخر {RECOVERY_LOOKBACK_DAYS} أيام.</p>:recoveryDayRows.map(row=><article key={row.id} className="np-r331-recovery-row"><div><strong>{row.title}</strong><small>الاستحقاق {row.date} · الوزن الأصلي {row.weight} نقطة</small></div><button type="button" disabled={busy} onClick={()=>{void recovery(row)}}>{definitionsById.get(row.definitionId)?.measurement?"تسجيل التقدم / الإتمام":"تسجيل الإتمام"}</button></article>)}{recoverError?<p role="alert">{recoverError}</p>:null}</section></div>,document.body):null}

    <div className="np-r331-overlay np-r339-overlay" style={dashboardDialog} hidden={!showPrayerTimes} onMouseDown={e=>{if(e.target===e.currentTarget)setShowPrayerTimes(false);}}><div className="np-r331-sheet" role="dialog" aria-modal={showPrayerTimes} aria-label="مواقيت الصلوات" onKeyDown={e=>{if(e.key==="Escape")setShowPrayerTimes(false);}}><header><h2>مواقيت الصلوات</h2><button type="button" aria-label="إغلاق مواقيت الصلوات" onClick={()=>setShowPrayerTimes(false)}>×</button></header><section id="noor-r331-prayers" aria-label="الصلوات" className="np-card np-prayer-card" data-header-layout="padding-only-132" data-prayer-layout="compact-five-obligatory-r331" data-testid="prayer-card">
      <div className="np-prayer-card-head">
        <span className="np-prayer-card-icon" aria-hidden="true">
          <svg fill="none" viewBox="0 0 32 32"><path d="M7 25h18M10 25V14h12v11M12 14c0-3.1 1.5-5.4 4-7 2.5 1.6 4 3.9 4 7M16 7V4M14.5 4h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"/></svg>
        </span>
        <h2 className="np-prayer-card-title">الصلوات الخمس</h2>
        <button className="np-cc-button" type="button" disabled={busy} onClick={onOpenPrayerWeights}>أوزان الصلاة</button>
      </div>
      {nextPrayer&&!historyDate?<div className="np-r324-prayer-next"><strong>{eventTimes.find(p=>p.key===nextPrayer.key)?.label??"الصلاة القادمة"} · {formatTime(nextPrayer.at,view.timeZone)}</strong><span role="timer" dir="ltr">{formatCountdown(countdown)}</span></div>:null}
      {!nextPrayer && view.nextPrayer ? <p className="np-action-error" role="status">جارٍ تحديث مواقيت الصلاة…</p> : null}
      <div data-countdown-version="NOOR_COUNTDOWN_ROLLOVER_R81" aria-label="الصلوات الخمس" className="np-prayer-times" data-testid="prayer-times-strip" role="region" tabIndex={0}>
        {eventTimes.filter(p=>R331_PRAYERS.includes(p.key as PrayerKeyR331)).map(prayer => {
          const [prayerClock,prayerPeriod] = formatTime(prayer.at,view.timeZone).split(/\s+/);
          const isNext = prayer.key === nextKey;
          const record=prayerRecords.find(r=>r.key===prayer.key);
          const prayerPending=pendingPrayers.some(item=>item.localDate===prayerDate&&item.key===prayer.key);
          const prayerStarted=Date.parse(view.prayerTimes.find(p=>p.key===prayer.key)?.at??"")<=nowMs;

          return <div className={`np-prayer ${isNext ? "is-next" : ""}`} data-prayer-key={prayer.key} data-event-at={prayer.at} key={prayer.key}>
            <span className="np-prayer-symbol">{prayerSymbol(prayer.key)}</span>
            <span className="np-prayer-label">{prayer.label}</span>
            {!historyDate?<span className="np-prayer-time"><span>{prayerClock}</span>{" "}<span className="np-prayer-period">{prayerPeriod}</span></span>:null}
            <button type="button" role="checkbox" aria-checked={!!record} aria-busy={prayerPending} aria-haspopup="dialog" className="np-r331-prayer-record" data-prayer-mode={record?.mode??"pending"} aria-label={`تسجيل أداء ${prayer.label}`} disabled={busy||prayerPending||!!historyDate||!prayerStarted} onClick={()=>openPrayerEditor(prayer.key as PrayerKeyR331,prayer.label)}><span aria-hidden="true" className="np-prayer-check-mark">{record?"✓":"□"}</span>{prayerPending?"قيد الحفظ":record?record.mode==="group"?"جماعة":record.mode==="excused"?"بعذر":"دون عذر":"تسجيل"}{record?.timing==="late"?" · فات الوقت":""}{record?.mode==="group"&&record.timing==="late"&&record.lateGroupExcuse?record.lateGroupExcuse==="excused"?" · بعذر":" · بغير عذر":""}</button>
            {isNext && nextPrayer ? <span className="np-countdown" data-testid="prayer-countdown">
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.3" stroke="currentColor" strokeWidth="1.5"/><path d="M12 7.8v4.6l3 1.7" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5"/></svg>
              <span className="np-countdown-digits">{formatCountdown(countdown)}</span>
            </span> : null}
          </div>;
        })}
      </div>
    </section>

    <div className="np-r339-night-times">{night && ([
      ["midnight", "منتصف الليل", night.midnight],
      ["last-third", "الثلث الأخير", night.lastThird],
    ] as const).map(([key,label,at])=>{
      const started=nowMs>=Date.parse(at);
      const countsToFajr=key==="last-third"&&started&&nowMs<Date.parse(night.endsAt);
      const seconds=remainingPrayerSeconds(countsToFajr?night.endsAt:at,nowMs);
      return <div key={key}>
        <strong>{label}</strong><span>{formatTime(at,view.timeZone)}</span>
        {seconds>0?<><small>{countsToFajr?"المتبقي حتى الفجر":key==="last-third"?"المتبقي حتى بدايته":"المتبقي حتى منتصف الليل"}</small>
          <b role="timer" dir="ltr" data-testid={`night-countdown-${key}`}>{formatCountdown(seconds)}</b></>:<small>{key==="midnight"?"مضى منتصف الليل":"انتهى الثلث الأخير"}</small>}
      </div>;
    })}</div><section className="np-r339-friday-times"><h3>ساعات الجمعة الخمس</h3><div className="np-r339-friday-grid">{([1,2,3,4,5] as const).map(n=>{const hour=fridayHoursForPrayer?.find(h=>h.number===n),virtue=fridayVirtueR284(n);return <div key={n}><span aria-hidden="true">{virtue.icon}</span><strong>{["الأولى","الثانية","الثالثة","الرابعة","الخامسة"][n-1]}</strong>{hour?<small className="np-friday-prayer-range" dir="rtl"><span>من {formatTime(new Date(hour.startMs).toISOString(),view.timeZone)}</span><span>إلى {formatTime(new Date(hour.endMs).toISOString(),view.timeZone)}</span></small>:<small>—</small>}</div>})}</div></section></div></div>
    {prayerEditor?createPortal(<div className="np-r331-overlay" style={prayerDialog} onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setPrayerEditor(null);}}><section className="np-r331-sheet np-prayer-record-dialog" role="dialog" aria-modal="true" aria-label={"تسجيل صلاة "+prayerEditor.label} onKeyDown={e=>{if(e.key==="Escape"&&!busy)setPrayerEditor(null);}}><header><h2>صلاة {prayerEditor.label}{historyDate?<small> · {weekDateLabel(historyDate)}</small>:null}</h2><button type="button" disabled={busy} onClick={()=>setPrayerEditor(null)} aria-label="إغلاق تسجيل الصلاة">×</button></header><h3>الأداء ووقته</h3><div className="np-r331-options">{([["group","ontime",null,"جماعة في وقتها"],["group","late","excused","جماعة بعد وقتها بعذر"],["group","late","unexcused","جماعة بعد وقتها بغير عذر"],["excused","ontime",null,"فردي في وقتها بعذر"],["unexcused","ontime",null,"فردي في وقتها بغير عذر"],["excused","late",null,"فردي بعد وقتها بعذر"],["unexcused","late",null,"فردي بعد وقتها بغير عذر"]] as const).map(([mode,timing,excuse,label])=><button type="button" key={label} aria-pressed={prayerEditor.mode===mode&&prayerEditor.timing===timing&&(prayerEditor.lateGroupExcuse??null)===excuse} onClick={()=>{const {lateGroupExcuse:_,...current}=prayerEditor;setPrayerEditor({...current,mode,timing,...(excuse?{lateGroupExcuse:excuse}:{})});}}>{label}</button>)}</div>{prayerEditor.mode==="group"&&prayerEditor.timing==="late"&&!prayerEditor.lateGroupExcuse?<p>السجل السابق لا يحدد العذر. اختر الحالة عند التصحيح.</p>:null}<p>{prayerDays.some(p=>p.date===displayedDate)?"يُحتسب الأداء وفق السياسة المعتمدة كمؤشر تنظيمي، وليس حكمًا شرعيًا.":"سجل مستقل عن أوزان المهام والعادات حتى اعتماد سياسة الصلوات."}</p>{prayerSaveError?<p role="alert">{prayerSaveError}</p>:null}<div className="np-r331-options"><button type="button" disabled={busy} onClick={()=>{void savePrayer()}}>حفظ الأداء</button>{prayerRecords.some(r=>r.key===prayerEditor.key)?<button type="button" disabled={busy} onClick={()=>{void savePrayer(true)}}>حذف التسجيل</button>:null}</div></section></div>,document.body):null}


    </div>


    {actionError ? <p className="np-action-error" role="alert">{actionError}</p> : null}
    {connectionWarning||boundaryStale ? <p className="np-reconnect-notice-r296" role="status">{boundaryStale?<span data-testid="boundary-data-stale">قد تكون بيانات اليوم أو مواعيد الصلاة قديمة. </span>:null}{connectionWarning?"تعذر تحديث البيانات. ":null}<button type="button" disabled={reconnecting||busy} onClick={onReconnect}>{reconnecting?"جارٍ الاتصال…":"إعادة الاتصال ↻"}</button></p> : null}

    {!historyDate?<NoorReminderRibbonR314 rows={[...(workspace?.statistics.rows??[]).filter(r=>r.date<achievementDate&&!r.recoveryBonus),...todayRows]}
      definitions={workspace?.definitions??[]} todayDate={achievementDate} nowMs={nowMs} timeZone={providedView.timeZone}/>:null}
    <section className={`np-card np-day-achievement${totalToday>0&&completedToday===totalToday&&(!displayedPrayer||completionRate===100)?" is-complete":""}`} id="noor-r323-progress" data-testid="today-summary" data-today-design="whole-day-r93" data-week-achievement="r94" data-achievement-style="classic-r95" data-weighted-progress="r91" aria-label="إنجاز اليوم كاملًا">
      <div className="np-day-ring" role="progressbar" aria-label="الإنجاز الموزون لليوم كاملًا" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completionRate} aria-valuetext={displayedPrayer?`${completionRate}%، إنجاز موزون يشمل الصلوات`:totalToday?`${completionRate}%، ${completedToday} من ${totalToday} عناصر`:"لا توجد عناصر مستحقة اليوم"}>
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="np-day-ring-track" cx="50" cy="50" r="42"/>{completionRate>0?<circle className="np-day-ring-fill" cx="50" cy="50" r="42" strokeDasharray={263.894} strokeDashoffset={263.894*(1-completionRate/100)}/>:null}</svg><strong data-testid="today-completion-rate">{completionRate}%</strong>
      </div>
      <div className="np-day-achievement-copy"><div className="np-day-achievement-text"><h2>{historyDate?`إنجاز يوم ${weekDateLabel(historyDate)}`:"إنجاز اليوم"} <small>موزون</small></h2><p>{!totalToday?"لا توجد عادات أو مهام مستحقة اليوم.":completedToday===totalToday?"اكتملت كل عادات ومهام اليوم. أحسنت الاستمرار.":`${arabicNumber(completedToday)} من ${arabicNumber(totalToday)} عادات ومهام مكتملة اليوم`}</p>{recoveryPoints>0?<p data-testid="daily-recovery-points">تدارك الفائت: {Number(recoveryPoints.toFixed(3))} نقطة</p>:null}{daySessions.scheduled>0||sessionPoints>0?<p data-testid="daily-session-achievement">جلسات المهام: <bdi>{daySessions.completed} / {daySessions.scheduled}</bdi>{sessionPoints>0?<> · {Number(sessionPoints.toFixed(3))} نقطة</>:null}</p>:null}{displayedPrayer?<p data-testid="r334-daily-prayer-score">الصلوات المسجلة: {displayedPrayer.score.rows.filter(r=>r.recorded).length} / {displayedPrayer.score.rows.length} · نقاط {arabicNumber(displayedPrayer.score.earnedWeight)} / {arabicNumber(displayedPrayer.score.weight)}</p>:null}</div>{!historyDate?<><NoorThreeSpacesR171 personalDate={view.localDate??undefined} /><NoorWellbeingLabR165 separateSleep sleepRequest={sleepRequest} onSleepSaved={async(request,saveSignals)=>{if(request.date!==achievementDate)return false;const item=sleepHabits.find(habit=>habit.id===request.executionId);return !!item&&await onCommand({type:"set-execution-completed",executionId:item.id,completed:true},saveSignals);}} timeZone={view.timeZone} personalDate={view.localDate??undefined} /></>:null}</div>
      <div className="np-day-achievement-actions">
      {totalToday?<button type="button" className="np-day-remaining" data-testid="r286-remaining-trigger" ref={remainingTriggerRef} aria-haspopup="dialog" aria-expanded={showRemaining} onClick={()=>setShowRemaining(true)}><strong>{arabicNumber(Math.max(0,totalToday-completedToday))}</strong><span>{completedToday===totalToday?(displayedPrayer&&completionRate<100?"اكتملت المهام والعادات":"يوم مكتمل"):historyDate?"متبقية في اليوم":"متبقية اليوم"}</span></button>:null}
        <button type="button" className="np-yesterday-trigger" aria-haspopup="dialog" aria-expanded={showYesterday}
          aria-label={`فائت أمس، ${arabicNumber(yesterday?.missed.length??0)} غير مكتملة`} onClick={()=>setShowYesterday(true)}>
          <strong>{arabicNumber(yesterday?.missed.length??0)}</strong><span>فائت أمس</span>
        </button>
      </div>
      {showRemaining?createPortal(<div className="np-r286-remaining-backdrop np-r331-actionable-remaining" onMouseDown={event=>{if(event.target===event.currentTarget)setShowRemaining(false);}}><section role="dialog" aria-modal="true" aria-labelledby="r286-remaining-heading" className="np-r286-remaining-dialog" onKeyDown={event=>{if(!event.currentTarget.contains(event.target as Node))return;if(event.key==="Escape")setShowRemaining(false);}}><header><div><h2 id="r286-remaining-heading">{historyDate?"المتبقي في اليوم المحدد":"المتبقي اليوم"}</h2><small aria-live="polite">{Math.max(0,totalToday-completedToday)} متبقية · {completionRate}% إنجاز موزون</small></div><button type="button" className="np-cc-button" aria-label="إغلاق نافذة المتبقي" ref={remainingCloseRef} onClick={()=>setShowRemaining(false)}>×</button></header>
      {actionError?<p role="alert" className="np-r331-remaining-error">{actionError}</p>:null}
      {remainingAchievementItems.length>0?<div className="np-page np-r331-remaining-content" dir="rtl">
        {historyDate?<NoorContextHelp label="مساعدة: سجّل الاستدراك بوزن التأخير الفعلي">يُحتسب الوزن المخفّض في يوم الاستحقاق الأصلي.</NoorContextHelp>:<NoorContextHelp label="مساعدة: أتمّ العادات والمهام مباشرة">أتمّ العادات والمهام مباشرة، أو سجّل الكمية والجلسة. تبقى المهام المتكررة فعّالة للأيام التالية.</NoorContextHelp>}
        {remainingAchievementItems.map(x=>{
          const d=definitionsById.get(x.definitionId);
          if(historyDate){
            const row=recoverable.find(r=>r.id===x.id&&r.date===historyDate);
            return <div key={x.id} className="np-r331-recovery-row" data-testid={`remaining-activity-${x.id}`}><div><strong>{x.title}</strong><small>{x.kind==="Habit"?"عادة":"مهمة"} · وزن {x.weight}</small></div>{row?<button type="button" disabled={busy} onClick={()=>{void recovery(row);}}>تسجيل الإتمام</button>:<button type="button" onClick={()=>{setShowRemaining(false);setRecoveryDate(historyDate);setSessionRecovery(null);setShowRecovery(true);}}>عرض التدارك</button>}</div>;
          }
          return <ActivityCard key={x.id} item={x} definition={d} busy={busy||lockedIds.includes(x.id)} pending={pendingIds.includes(x.id)} onCommand={onCommand} onOpenSleep={sleepAction(x)} prayerCompletion={prayerHabitCompletion(x)} todayDate={view.localDate??undefined} remainingMode/>;
        })}
        {recoverError&&historyDate?<p role="alert">{recoverError}</p>:null}
      </div>:<p role="status">اكتملت جميع المهام والعادات المستحقة لهذا اليوم.</p>}</section></div>,document.body):null}
    </section>
      <div className="np-r331-overlay np-r339-overlay" style={dashboardDialog} hidden={!showYesterday}
        onMouseDown={event=>{if(event.target===event.currentTarget)setShowYesterday(false);}}>
        <section className="np-r331-sheet" role="dialog" aria-modal={showYesterday} aria-label="فائت أمس"
          onKeyDown={event=>{if(event.key==="Escape")setShowYesterday(false);}}>
          <header><h2>فائت أمس</h2><button type="button" aria-label="إغلاق فائت أمس" onClick={()=>setShowYesterday(false)}>×</button></header>
          <section className={`np-yesterday${yesterday?.missed.length?" has-missed":""}`} aria-label="فائت أمس" data-testid="yesterday-achievement">{yesterday?<div className="np-yesterday-heading"><time dateTime={yesterday.date}>{weekDateLabel(yesterday.date)}</time></div>:null}<div className="np-yesterday-score"><strong>{arabicNumber(yesterday?.missed.length??0)}</strong><span>{prayerDays.some(p=>p.date===yesterday?.date)?"صلوات وعادات ومهام غير مكتملة":"عادات ومهام غير مكتملة"}</span></div>{yesterday?.scheduled?<p>{yesterday.missed.length?"عناصر غير مكتملة" :"اكتملت كل استحقاقات أمس"} · إنجاز أمس {arabicNumber(yesterday.rate??0)}%</p>:<p>لا توجد استحقاقات مسجلة لأمس.</p>}{yesterday?.missed.length?<div className="np-yesterday-details"><ul>{yesterday.missed.map(row=><li key={row.id}><span>{row.title}<small>{row.kind==="Prayer"?"صلاة":row.kind==="Habit"?"عادة":"مهمة"} · {STATUS_LABELS[row.status]??row.status}{row.amount>0?` · ${arabicNumber(row.amount)} ${row.unit}`:""}</small></span><strong>{arabicNumber(row.weight)}<small> وزن</small></strong></li>)}</ul><button type="button" className="np-cc-button" onClick={()=>{setShowYesterday(false);setHistoryDate(yesterday.date);requestAnimationFrame(()=>document.getElementById("noor-r323-habits")?.scrollIntoView({block:"start"}));}}>فتح سجل اليوم لتصحيح التسجيل</button></div>:null}</section>
        </section>
      </div>
    <section className="np-card np-week-achievement np-r332-week" aria-label="إنجاز أيام الأسبوع كاملًا" data-week-navigation="r109" data-testid="r332-weekly-card">
          <div className="np-week-heading"><h3><NoorR323Icon name="bars"/>إنجاز الأسبوع</h3>
            <div className="np-week-navigation" aria-label="التنقل بين الأسابيع">
              <button type="button" data-testid="week-history-previous" disabled={!canGoOlder} aria-label="الأسبوع السابق" onClick={()=>setWeekShift(value=>value-1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>
              {visibleWeek[0]&&visibleWeek[6]?<span className="np-r332-week-range"><b>الأسبوع {weeklyCard.weekNumber}</b><small>{weekDateLabel(visibleWeek[0].date)} — {weekDateLabel(visibleWeek[6].date)}</small></span>:null}
              <button type="button" data-testid="week-history-next" disabled={weekShift===0} aria-label="الأسبوع التالي" onClick={()=>setWeekShift(value=>Math.min(0,value+1))}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5"/></svg></button>
            </div>
          </div>
          <div className="np-r332-week-overview">
            <div className="np-r332-week-counts" aria-label="تفاصيل إنجاز الأسبوع">
              <div data-testid="r332-week-tasks"><NoorR323Icon name="check"/><span>المهام</span><strong dir="ltr">{weeklyCard.tasks.completed} / {weeklyCard.tasks.scheduled}</strong></div>
              {weekSessions.scheduled>0?<div data-testid="weekly-session-achievement"><NoorR323Icon name="check"/><span>جلسات المهام</span><strong dir="ltr">{weekSessions.completed} / {weekSessions.scheduled}</strong></div>:null}
              <div data-testid="r332-week-habits"><NoorR323Icon name="layers"/><span>العادات</span><strong dir="ltr">{weeklyCard.habits.completed} / {weeklyCard.habits.scheduled}</strong></div>
              <div data-testid="r332-week-prayers"><button type="button" className="np-week-prayer-link" aria-label="فتح مواقيت الصلوات وتسجيل اليوم" onClick={openPrayerTimes}><NoorR323Icon name="mosque"/><span>الصلوات <small>{weekPrayerScore.rate===null?"المسجلة":`${weekPrayerScore.rate}% موزون`}</small></span><strong dir="ltr">{weeklyCard.prayers.recorded} / {weeklyCard.prayers.due===null?"—":weeklyCard.prayers.due}</strong></button></div>
            </div>
            <div className="np-r332-week-ring" role="img" aria-label={weekTotals.rate===null?"لا توجد استحقاقات موزونة":`الإنجاز الموزون للأسبوع ${weekTotals.rate}%`} data-testid="r332-week-weighted-ring">
              <svg viewBox="0 0 132 132" aria-hidden="true"><circle className="np-r332-ring-track" cx="66" cy="66" r="54" fill="none" strokeWidth="13"/>{(weekTotals.rate??0)>0?<circle className="np-r332-ring-fill" cx="66" cy="66" r="54" fill="none" strokeWidth="13" pathLength="100" strokeDasharray={`${weekTotals.rate??0} 100`} strokeLinecap="round" transform="rotate(-90 66 66)" />:null}</svg>
              <div><strong>{weekTotals.rate===null?"—":`${weekTotals.rate}%`}</strong><small>موزون</small></div>
            </div>
          </div>
          <div className="np-week-days" dir="rtl" role="list">{visibleWeek.map(day=><div role="listitem" key={day.date} className="np-week-cell">
            <button type="button" className={`np-week-day${day.current?" is-today":""}${day.future?" is-future":""}${historyDate===day.date?" is-selected":""}`} data-week-selected={historyDate===day.date?"true":"false"} data-week-date={day.date} data-week-state={day.future?"future":day.current?"today":"past"} data-week-rate={day.rate??undefined}
              disabled={day.future} aria-label={`${weekDateLabel(day.date,true)} ${day.date}: ${day.future?"لم يأت بعد":day.rate===null?"لا استحقاقات مسجلة":`إنجاز ${day.rate}%`}. ${day.current?"عرض اليوم الحالي":"عرض عادات ومهام هذا اليوم في نفس الصفحة"}`}
              onClick={()=>{if(day.current){setHistoryDate(null);}else if(!day.future){setHistoryDate(day.date);}/* Preserve scroll position when changing personal days. */}}>
              <span className="np-week-value np-week-day-circle" aria-hidden="true"><svg viewBox="0 0 40 40"><circle className="np-week-circle-track" cx="20" cy="20" r="17"/>{!day.future&&day.rate?<circle className="np-week-circle-fill" cx="20" cy="20" r="17" pathLength="100" strokeDasharray={`${day.rate} 100`} transform="rotate(-90 20 20)"/>:null}</svg><strong className="np-r332-day-rate">{day.future?null:day.rate===null?"—":`${arabicNumber(day.rate)}%`}</strong></span><span className="np-week-name">{weekDateLabel(day.date,true)}</span><time dateTime={day.date}>{weekDateLabel(day.date)}</time><small>{day.current?"اليوم":""}</small>
            </button>
          </div>)}</div>
        </section>
    <NoorBeverageTrackerR294 rows={beverageRows} allNames={(workspace?.definitions??[]).filter(d=>d.kind==="Habit"&&!!d.beveragePlan&&d.state!=="Archived").map(d=>d.title)}
      localDate={view.localDate??""} timeZone={view.timeZone} busy={busy} onCommand={onCommand} historical={historyDate!==null}/>
    {/* NOOR_MINIMAL_DAY_STRIP_R111: date only; navigation stays in the weekly strip. */}
    


    <div className="np-main-grid np-daily-only" data-history-page={historyDate?"historical":"current"}>
      <div className="np-execution-stack">
        <section id="noor-r323-habits" aria-label="عادات اليوم" className="np-habits-section np-history-page">
          <div className="np-section-heading"><h2>{historyDate?`عادات يوم ${weekDateLabel(historyDate)}`:"عادات اليوم"}</h2></div>
          
          {!historyDate&&!sleepHabits.length?<div className="np-sleep-habit-slot" data-testid="sleep-habit-slot"/>:null}
          <div className="np-category-grid" data-testid="habit-category-grid">
            {grouped.length === 0
              ? <section className="np-card np-category np-habits-empty"><div className="np-empty"><strong>مساحة لعاداتك</strong><span>{historyDate?"لا توجد عادات مسجلة لهذا اليوم.":"لا توجد عادات مجدولة اليوم. ستظهر أقسامها هنا حسب تصنيفاتك الحالية."}</span></div></section>
              : grouped.map(([category,items]) => {
                const due=items.flatMap(row=>row.execution&&row.execution.status!=='Suppressed'?[row.execution]:[]);
                const displayCategory=habitCardDisplayTitle(category);
                const done = completedCount(due);
                const totalWeight=due.reduce((n,e)=>n+e.weight,0),completedWeight=due.reduce((n,e)=>n+e.weight*(e.credit??(e.status==="Completed"?1:0)),0);
                const rate=totalWeight?Math.round(completedWeight/totalWeight*100):0;
                const circumference = 2 * Math.PI * 24;
                return <details aria-label={`عادات ${displayCategory}`} className="np-card np-category np-habit-category" data-habit-layout="tracker-r76" data-testid="habit-category-card" key={category}>
                  <summary className="np-category-head" aria-label={`عرض أو إخفاء عادات ${displayCategory}، المنجز ${done} من ${due.length}`}>
                    <div className="np-category-heading"><NoorCategoryIcon category={category}/><h3 className="np-category-title">{displayCategory}</h3><span className="np-category-count">{arabicNumber(done)} من {arabicNumber(due.length)} مستحقة اليوم · {arabicNumber(items.length)} عادات</span></div>
                    <div aria-label={`إنجاز قسم ${displayCategory}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={rate} aria-valuetext={`${arabicNumber(done)} من ${arabicNumber(due.length)} مستحقة اليوم، ${arabicNumber(rate)}%`} className={`np-category-progress${rate === 100 ? " is-complete" : ""}`} role="progressbar">
                      <svg aria-hidden="true" viewBox="0 0 60 60"><circle className="np-ring-track" cx="30" cy="30" r="24"/>{rate>0?<circle className="np-ring-value" cx="30" cy="30" r="24" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - rate / 100)}/>:null}</svg>
                      <span aria-hidden="true">{arabicNumber(rate)}<small>%</small></span>
                    </div>
                  </summary>
                  <div className="np-list">{items.map(({execution:item,definition})=><ActivityCard key={item.id} item={item} definition={definition} busy={busy||lockedIds.includes(item.id)} pending={pendingIds.includes(item.id)} onOpenSleep={sleepAction(item)} prayerCompletion={prayerHabitCompletion(item)} onCommand={historyDate?historicalCommand:onCommand} historicalDate={historyDate} todayDate={view.localDate??undefined}/>)}</div>
                </details>;
              })}
          </div>
        </section>
        <section id="noor-r323-tasks" aria-label="مهام اليوم"><div className="np-section-heading"><h2>{historyDate?`مهام يوم ${weekDateLabel(historyDate)}`:"مهام اليوم"}</h2></div>{view.tasks.length===0?<p className="np-card np-empty">لا توجد مهام مجدولة لهذا اليوم.</p>:null}{[...taskCategories].map(([category,items])=><section key={category} className="np-card np-category np-tasks-card"><div className="np-category-head"><h3 className="np-category-title">{category}</h3><span className="np-category-count">{arabicNumber(completedCount(items))} من {arabicNumber(items.length)} مهام</span></div><div className="np-list">{items.map(item=><button key={item.id} type="button" className="np-compact-task np-today-task-button" disabled={item.id.startsWith("pending:")} aria-haspopup="dialog" onClick={()=>openTaskSheet(item,!!historyDate)}><strong>{item.title}</strong><span dir="ltr">{taskProgress(item)}%</span></button>)}</div></section>)}</section>
      </div>


    </div>


  </>;
}

function PersonalEntryLoading(): ReactElement {
  return (
    <section
      className="np-entry-loading"
      data-testid="noor-personal-initial-loading-r100"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="np-entry-loading-content">
        <img className="np-entry-loading-logo noor-personal-entry-mark" src={NOOR_BRAND.personal.entryLogo} alt="شعار نور" decoding="sync" loading="eager" />
        <h1 className="np-entry-loading-title">مرحبا بك في منصة نور</h1>
        <p className="np-entry-loading-copy">جارٍ تجهيز مساحتك الشخصية…</p>
        <span className="np-entry-loading-spinner" aria-hidden="true" />
      </div>
    </section>
  );
}

function StatePage({ title, copy, onRetry, retrying=false }: { title: string; copy: string; onRetry?:()=>void; retrying?:boolean }): ReactElement {
  return <section className="np-card np-date-card"><NoorBrandHeader scope="personal" /><img alt="شعار نور" className="np-state-logo" src={NOOR_BRAND.personal.pickerLogo} /><h1 className="np-control-title">{title}</h1><p className="np-control-subtitle">{copy}</p>{onRetry?<button type="button" className="np-cc-button np-reconnect-state-r296" data-testid="r296-reconnect-state" disabled={retrying} onClick={onRetry}>{retrying?"جارٍ الاتصال…":"إعادة الاتصال ↻"}</button>:null}</section>;
}

function NoorSaveRecoveryNotice({count,onDismiss}:{count:number;onDismiss:()=>void}):ReactElement{
  const dialog=useRef<HTMLDialogElement|null>(null);
  const title=useId(),description=useId();
  useEffect(()=>{
    const panel=dialog.current;if(!panel)return;
    const focused=document.activeElement instanceof HTMLElement?document.activeElement:null;
    try{
      if(typeof panel.showModal==="function"&&!panel.open)panel.showModal();
      else if(!panel.open)panel.setAttribute("open","");
    }catch{panel.setAttribute("open","");}
    return ()=>{
      if(typeof panel.close==="function"&&panel.open)panel.close();
      else panel.removeAttribute("open");
      if(focused?.isConnected)focused.focus();
    };
  },[]);
  return <dialog ref={dialog} className="np-n2-save-recovery-dialog" dir="rtl" aria-labelledby={title} aria-describedby={description} data-testid="n2-save-recovery-dialog" onCancel={event=>{event.preventDefault();onDismiss();}}>
    <button type="button" className="np-n2-save-recovery-close" aria-label="إغلاق نافذة مراجعة الحفظ" onClick={onDismiss}>×</button>
    <div className="np-n2-save-recovery-symbol" aria-hidden="true">!</div>
    <h2 id={title}>تعذر تأكيد بعض التغييرات</h2>
    <p id={description}>بقيت {count} تغييرات محفوظة بصورة مشفرة على هذا الجهاز. انتهت محاولات الاستعادة المتاحة، ولم نرسل الطلبات غير المؤكدة مرة أخرى.</p>
    <p>يمكنك متابعة استخدام نور ومراجعة الحفظ لاحقًا. إغلاق النافذة لا يحذف أي تغيير.</p>
    <button type="button" className="np-btn" onClick={onDismiss}>حسنًا، متابعة</button>
  </dialog>;
}

type DirectReceipt={command:NoorPersonalCommandInput;intent:R386CommandIntent;owner:string};
type SessionHandoff = {
  direct: DirectReceipt|null;
  held: readonly NoorPersonalCommandInput[];
  drafts: Map<string,DefinitionTextDraft>;
};
const personalHandoff=createNoorSessionHandoff<SessionHandoff>();

const BOUNDARY_REFRESH_SLOTS=[0,30_000,120_000] as const;
type BoundaryRefreshEpisode={
  generation:number;
  locationRevisionId:string|null;
  prayerAt:number|null;
  dayEnd:number|null;
  civilDay:string|null;
  startedAt:number|null;
  nextSlot:number;
};

export function NoorPersonalApplicationView({ initialResult, initialWorkspace, onInitialSessionExpired }: NoorPersonalApplicationViewProps): ReactElement {
  const [result,setResult] = useState<NoorPersonalTodayResult | null>(initialResult ?? null);
  const [workspaceResult,setWorkspaceResult] = useState<NoorPersonalWorkspaceResult | null>(initialWorkspace ?? null);
  // Only authenticated, canonical Today snapshots can back a new conditional intent.
  // Old R386/outbox intents are never rederived or modified under their requestId.
  const trustedTodayRef=useRef<unknown>(initialResult?.kind==="success"?initialResult.today:null);
  useEffect(()=>{
    trustedTodayRef.current=result?.kind==="success"?result.today:null;
  },[result]);
  const [busy,setBusy] = useState(false);
  type OrderCommand=Extract<NoorPersonalCommandInput,{type:"reorder-display"}>;
  const orderQueue=useRef<OrderCommand[]>([]),orderRunning=useRef(false);
  const [orderChanges,setOrderChanges]=useState<OrderCommand[]>([]),[orderError,setOrderError]=useState("");
  const fastQueue=useRef<FastChange[]>([]),fastRunning=useRef(false),alive=useRef(true);
  const [fastChanges,setFastChanges]=useState<FastChange[]>([]),[failedChanges,setFailedChanges]=useState<FastChange[]>([]);
  const [loadedDurableEntries,setDurableEntries]=useState<readonly NoorDurableOutboxEntry[]>([]);
  const failedChangesRef=useRef(failedChanges);failedChangesRef.current=failedChanges;
  const receiptInspectingRef=useRef<string|null>(null);
  const localCompletionOutcomes=useRef(new Map<string,"conflict"|"rejected"|"acknowledged"|"unknown">());
  const [receiptInspecting,setReceiptInspecting]=useState<string|null>(null);
  const receiptOwnerGeneration=useRef(0);
  const durableEntriesRef=useRef(loadedDurableEntries);
  const receiptBatchRequested=useRef(false);
  const autoReceiptGeneration=useRef<number|null>(null);
  const hydration=useRef<{generation:number;phase:"loading"|"ready"|"failed"}|null>(null);
  const [hydrationFailure,setHydrationFailure]=useState<number|null>(null);
  const receiptBatchTargets=useRef(new Set<string>());
  const queuedDurableGenerations=useRef(new WeakMap<FastChange,number>());
  const receiptBatchCursor=useRef<string|null>(null);
  const completionController=useRef<{generation:number;controller:ReturnType<typeof createNoorCompletionQueueController>}|null>(null);
  const completionProjection=useRef<CanonicalProjection|undefined>(undefined);
  const completionRequested=useRef(false),completionAccepting=useRef(0);
  const completionAcceptingTargets=useRef(new Map<string,number>());
  const completionWaitingLegacy=useRef(0);
  const completionBarrier=useRef<Promise<void>|null>(null);
  const durableWriteInFlight=useRef(false);
  const completionKick=useRef<()=>void>(()=>{});
  const recoveryPolicy=useRef(createNoorRecoveryPolicy());
  const recoveryWake=useRef<()=>void>(()=>{});
  const recoverySuspended=useRef(false);
  const [recoveryPulse,setRecoveryPulse]=useState(0);
  const [recoveryDisplay,setRecoveryDisplay]=useState<{owner:string|null;ids:readonly string[];open:boolean}>({owner:null,ids:[],open:false});
  const durableRevision=useRef(0);
  const [completionDrainActive,setCompletionDrainActive]=useState(false);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  useEffect(()=>{
    // Already accepted durable completions may survive closure. Warn only for
    // pre-commit acceptance or the existing non-durable/legacy work.
    const pending=()=>!!(completionAccepting.current||completionWaitingLegacy.current||commandInFlight.current||(durableWriteInFlight.current&&!completionBarrier.current)||fastQueue.current.length||orderQueue.current.length||failedChanges.length||directReceiptRef.current);
    const warn=(e:BeforeUnloadEvent)=>{if(pending()){e.preventDefault();e.returnValue='';}};
    const warnRoute=(e:Event)=>{if(pending())e.preventDefault();};
    window.addEventListener('beforeunload',warn);
    window.addEventListener('noor:before-route-leave',warnRoute);
    return()=>{window.removeEventListener('beforeunload',warn);window.removeEventListener('noor:before-route-leave',warnRoute);};
  },[failedChanges.length]);
  const activeDirect=useRef<DirectReceipt|null>(null);
  const activeLegacy=useRef<NoorPersonalCommandInput|null>(null);
  const definitionDrafts=useRef(new Map<string,DefinitionTextDraft>());
  const [handoffReview,setHandoffReview]=useState<{owner:string;held:readonly NoorPersonalCommandInput[];draftCount:number}|null>(null);
  const directReceiptRef=useRef<DirectReceipt|null>(null);
  const [directReceipt,setDirectReceipt]=useState<DirectReceipt|null>(null);
  const directRetryRunning=useRef(false);
  const [directRetrying,setDirectRetrying]=useState(false);
  const rememberDirectReceipt=(receipt:DirectReceipt|null)=>{directReceiptRef.current=receipt;setDirectReceipt(receipt);};
  const [actionError,setActionError] = useState<string | null>(null);
  const [connectionWarning,setConnectionWarning]=useState(false);
  const [reconnecting,setReconnecting]=useState(false);
  const [logoutPending,setLogoutPending]=useState(false);
  type AccessBlockKind="session-required"|"forbidden"|"owner-mismatch"|"setup-required";
  const [resumeAccessBlocked,setResumeAccessBlocked]=useState<{kind:AccessBlockKind;owner:string|null;copy:string}|null>(null);
  const hadProtectedContent=useRef(initialResult?.kind==="success"||initialResult?.kind==="setup-required"||initialWorkspace?.kind==="success");
  const accessBlocked=useRef(false),logoutInFlight=useRef(false);
  const resumeKick=useRef<(force?:boolean)=>void>(()=>{});
  const resumeDeferred=useRef(false);
  const ownerRef=useRef<string|null>(null);
  // A completed four-read 503 recovery exhausts this owner's automatic outage episode.
  // Only an explicit retry, a genuine offline/online transition, or a new owner resets it.
  const resumeOutage=useRef<{owner:string|null;exhausted:boolean}>({owner:null,exhausted:false});
  const durableOwnerId=result?.kind==="success"&&isRecord(result.today)&&isRecord(result.today.personalDay)&&typeof result.today.personalDay.userId==="string"?result.today.personalDay.userId:null;
  if(ownerRef.current!==durableOwnerId){
    resumeOutage.current={owner:durableOwnerId,exhausted:false};
    receiptOwnerGeneration.current++;
    receiptBatchCursor.current=null;
    completionController.current=null;completionProjection.current=undefined;completionRequested.current=false;
    recoveryPolicy.current=createNoorRecoveryPolicy();recoverySuspended.current=false;
    receiptBatchRequested.current=false;
    hydration.current=null;localCompletionOutcomes.current.clear();
    if(ownerRef.current && durableOwnerId){definitionDrafts.current=new Map();directReceiptRef.current=null;}
    durableEntriesRef.current=[];
  }
  ownerRef.current=durableOwnerId;
  useEffect(()=>{
    if(!durableOwnerId || accessBlocked.current)return;
    const saved=personalHandoff.take(durableOwnerId);
    if(!saved)return;
    definitionDrafts.current=saved.drafts;
    rememberDirectReceipt(saved.direct);
    setHandoffReview({owner:durableOwnerId,held:saved.held,draftCount:saved.drafts.size});
  },[durableOwnerId]);
  const isDurableOwnerCurrent=(owner:string,generation:number)=>
    alive.current&&!accessBlocked.current&&!logoutInFlight.current&&ownerRef.current===owner&&receiptOwnerGeneration.current===generation;
  const publishDurableEntries=(entries:readonly NoorDurableOutboxEntry[])=>{
    durableRevision.current++;
    durableEntriesRef.current=entries;
    setDurableEntries(entries);
  };
  const removeDurableEntry=(entryId:string)=>publishDurableEntries(durableEntriesRef.current.filter(entry=>entry.entryId!==entryId));
  const hydrateDurableEntries=(owner:string)=>{
    const generation=receiptOwnerGeneration.current;
    if(!isDurableOwnerCurrent(owner,generation)||hydration.current?.phase==="loading")return;
    const read={generation,phase:"loading"} as const;
    hydration.current=read;
    setHydrationFailure(null);
    const current=()=>hydration.current===read&&isDurableOwnerCurrent(owner,generation);
    void listNoorDurableOutboxEntries(owner).then(entries=>{
      if(!current())return;
      publishDurableEntries(entries);
      recoverySuspended.current=false;
      hydration.current={generation,phase:"ready"};
      autoReceiptGeneration.current=generation;
    }).catch(()=>{
      if(!current())return;
      hydration.current={generation,phase:"failed"};
      setHydrationFailure(generation);
    });
  };
  useEffect(()=>{
    if(durableOwnerId)hydrateDurableEntries(durableOwnerId);
    return()=>{hydration.current=null;};
  },[durableOwnerId]);
  const durableReady=()=>hydration.current?.generation===receiptOwnerGeneration.current&&hydration.current.phase==="ready";
  const durableEntries=durableReady()?loadedDurableEntries:[];
  const reviewEntries=durableEntries.filter(entry=>recoveryDisplay.owner===durableOwnerId&&recoveryDisplay.ids.includes(entry.entryId));
  const settleDurableReceipt=async(owner:string,entryId:string,body:string,current:()=>boolean)=>{
    const entry=durableEntriesRef.current.find(e=>e.ownerId===owner&&e.entryId===entryId&&e.body===body);
    if(!entry||!current())return false;
    if(entry.queue)return settleNoorClaimedCompletion(entry,current);
    await deleteNoorDurableOutboxEntry(owner,entryId);return true;
  };
  const canQueueDurable=(command:NoorPersonalCommandInput)=>{
    if(!supportsR386AtomicSave()||!isNoorDurableOutboxCommand(command)||durableReady())return true;
    setActionError("انتظر قراءة سجل الحفظ المحلي قبل إعادة محاولة الحفظ.");
    return false;
  };
  const isUnattachedReceipt=(candidate:ReceiptBatchCandidate)=>{
    const owner=candidate.owner;
    const direct=directReceiptRef.current;
    if(direct?.owner===owner&&(direct.intent.requestId===candidate.intent.requestId||
      isFastCompletion(direct.command)&&direct.command.executionId===candidate.command.executionId))return false;
    if(fastQueue.current.some(change=>change.atomicAttempt?.intent.requestId===candidate.intent.requestId))return false;
    return !failedChangesRef.current.some(change=>{
      const predecessor=change.completionPredecessor??change;
      return predecessor.atomicOwner===owner&&(change.executionId===candidate.command.executionId||
        predecessor.atomicAttempt?.intent.requestId===candidate.intent.requestId);
    });
  };
  const recoveryItems=(owner:string):RecoveryItem[]=>{
    if(!durableReady()||owner!==ownerRef.current)return [];
    return durableEntriesRef.current.filter(entry=>entry.ownerId===owner).map(entry=>{
      if(entry.queue?.state==="queued")return {id:entry.entryId,phase:"queued",predecessorId:entry.queue.predecessorId};
      const candidate=persistedCompletionCandidate(entry,owner);
      if(candidate){
        if(isUnattachedReceipt(candidate))return {id:entry.entryId,phase:"receipt"};
        // Same conditions as the mounted receipt mapper, not a speculative check.
        const mounted=failedChangesRef.current.some(change=>{
          const previous=change.completionPredecessor??change,attempt=previous.atomicAttempt;
          return !!attempt&&isFastCompletion(change.command)&&isFastCompletion(attempt.command)&&sameCompletionTarget(change.command,attempt.command)&&
            previous.atomicOwner===owner&&attempt.intent.requestId===entry.requestId&&attempt.intent.body===entry.body&&change.executionId===attempt.command.executionId&&
            (!change.completionPredecessor||change.completionOwner===owner)&&eligibleReceipt({owner,command:attempt.command,intent:attempt.intent,entry,...(change.completionPredecessor?{latest:change.command,latestHasBeforeSave:!!change.beforeSave}:{})},owner);
        });
        if(mounted)return {id:entry.entryId,phase:"receipt"};
      }
      // No approved read-only proof for this command. Retain it for review;
      // never call an unsupported receipt endpoint or replay the write.
      return {id:entry.entryId,phase:"unsupported"};
    });
  };
  const hasPersistedReceipt=(owner:string)=>durableEntries.some(entry=>{
    const candidate=persistedCompletionCandidate(entry,owner);
    return candidate!==null&&isUnattachedReceipt(candidate);
  });
  const signOut=async()=>{
    if(logoutPending||logoutInFlight.current)return;
    const owner=ownerRef.current;
    if(owner&&!durableReady()){
      setActionError("لم تكتمل قراءة سجل الحفظ المحلي المشفر. أعد المحاولة بعد اكتمال القراءة.");
      return;
    }
    const unresolvedPrayer=!!owner&&durableEntriesRef.current.some(entry=>
      entry.ownerId===owner&&prayerFromOutbox(entry));
    if(unresolvedPrayer||completionAccepting.current||busy||commandInFlight.current||durableWriteInFlight.current||receiptInspectingRef.current||fastQueue.current.length||orderQueue.current.length||failedChangesRef.current.length||directReceiptRef.current){
      setActionError("توجد تغييرات قيد الحفظ. أكمل حفظها قبل تسجيل الخروج.");
      return;
    }
    logoutInFlight.current=true;
    setLogoutPending(true);
    setActionError(null);
    try{
      if(!(await revokeNoorBrowserSessionR269()))throw Error("LOGOUT_NOT_CONFIRMED");
      // Reload resets the browser authentication controller and access evidence.
      window.location.replace("/");
    }catch{
      logoutInFlight.current=false;
      setLogoutPending(false);
      setActionError("تعذر تسجيل الخروج بأمان. لم ننهِ الجلسة؛ أعد المحاولة.");
    }
  };
  const [controlOpen,setControlOpen] = useState(false);
  const [controlCountdownCreate,setControlCountdownCreate] = useState(false);
  const [controlInitialSection,setControlInitialSection] = useState<ControlSection>("tools");
  const [quickAddOpen,setQuickAddOpen]=useState(false);
  const [navSection,setNavSection]=useState<"home"|"grid"|"plus"|"bell"|"user"|"habits"|"tasks"|"settings">("home");
  const [controlNavRevision,setControlNavRevision]=useState(0);
  const navigateR324=(target:typeof navSection)=>{
    if(busy||logoutPending)return;
    if(target==="plus"){setQuickAddOpen(true);return;}
    setQuickAddOpen(false);setNavSection(target);
    if(target==="home"||target==="habits"||target==="tasks"){
      setControlOpen(false);setControlCountdownCreate(false);
      if(target!=="home"){
        requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(`noor-r323-${target}`)?.scrollIntoView({block:"start"})));
        return;
      }
    }
    else {setControlInitialSection(target==="settings"?"settings":target==="user"?"account":target==="bell"?"reminders":"tools");setControlCountdownCreate(false);setControlNavRevision(r=>r+1);setControlOpen(true);}
    if(typeof window!=="undefined")window.scrollTo({top:0,behavior:"auto"});
  };
  const [appearance,setAppearance] = useState<NoorAppearance>(readAppearance);
  const [timePreferences,setTimePreferences] = useState<NoorR232Preferences>(readNoorR232Preferences);
  const timePreferencesRef=useRef(timePreferences);
  const chooseTimePreferences=(p:NoorR232Preferences)=>{
    timePreferencesRef.current=p;
    setTimePreferences(p);
    saveNoorR232Preferences(p);
  };
  const chooseAppearance = (value: NoorAppearance) => { setAppearance(value); saveAppearance(value); };

  const [nowMs,setNowMs] = useState(() => Date.now());
  const prayerRefreshRef = useRef<{pending:boolean;episode:BoundaryRefreshEpisode|null}>({pending:false,episode:null});
  const [staleBoundaryEpisode,setStaleBoundaryEpisode]=useState<BoundaryRefreshEpisode|null>(null);

  const materializedBeverages=useRef<{view:TodayViewModel;workspace:WorkspaceViewModel}|null>(null);
  const refreshEpoch=useRef(0);
  const commandInFlight=useRef(false);
  const commandTail=useRef<Promise<void>|null>(null);
  const [syncing,setSyncing]=useState(false);
  const syncSequence=useRef(0);
  const resumeRefreshRef=useRef({lastAttemptAt:Date.now(),pending:false});
  const blockAccess=(kind:AccessBlockKind)=>{
    if(!alive.current||accessBlocked.current)return;
    const owner=ownerRef.current;
    // Only first-entry failure can safely unmount without editor handoff.
    const safeInitial=kind==="session-required"&&!owner&&!hadProtectedContent.current&&!commandInFlight.current&&!durableWriteInFlight.current&&!completionAccepting.current&&!completionWaitingLegacy.current&&!completionBarrier.current&&!fastQueue.current.length&&!orderQueue.current.length&&!failedChangesRef.current.length&&!directReceiptRef.current;
    accessBlocked.current=true;++refreshEpoch.current;resumeDeferred.current=false;
    completionRequested.current=false;receiptBatchRequested.current=false;
    invalidateNoorPersonalReads();materializedBeverages.current=null;completionProjection.current=undefined;
    if(owner&&kind==="session-required"){
      const held=new Set<NoorPersonalCommandInput>([
        ...fastQueue.current.map(change=>change.command),
        ...failedChangesRef.current.map(change=>change.command),
        ...orderQueue.current,...(activeLegacy.current?[activeLegacy.current]:[]),
        ...(handoffReview?.owner===owner?handoffReview.held:[]),
      ]);
      const direct=activeDirect.current??directReceiptRef.current;
      personalHandoff.hold(owner,{direct:direct?.owner===owner?direct:null,
        held:[...held],drafts:new Map(definitionDrafts.current)});
    }
    setResult(null);setWorkspaceResult(null);
    setResumeAccessBlocked({kind,owner,copy:kind==="session-required"?"انتهت صلاحية الجلسة. سجّل الدخول من جديد.":"تعذر التحقق من صلاحية الوصول. سجّل الدخول من جديد."});
    if(safeInitial)onInitialSessionExpired?.();
  };
  const refresh = async (afterLocationChange?:NoorR232City) => {
    if(accessBlocked.current||logoutInFlight.current||completionBarrier.current)return false;
    const epoch=++refreshEpoch.current;
    const today=await fetchNoorPersonalToday();
    if(epoch!==refreshEpoch.current||accessBlocked.current||!alive.current)return;
    if(today.kind==="unavailable"&&today.rejectionStatus){blockAccess(today.rejectionStatus===401?"session-required":"forbidden");return false;}
    if(today.kind==="success"&&ownerRef.current&&(!isRecord(today.today)||!isRecord(today.today.personalDay)||today.today.personalDay.userId!==ownerRef.current)){
      blockAccess("owner-mismatch");return false;
    }
    if(today.kind==="success"||today.kind==="setup-required")hadProtectedContent.current=true;
    const refreshedView=today.kind==="success"?buildViewModel(today.today):null;
    if(today.kind==="success"&&isRecord(today.today)&&isRecord(today.today.personalDay)&&
      typeof today.today.personalDay.userId==="string"&&
      (!ownerRef.current||today.today.personalDay.userId===ownerRef.current)){
      trustedTodayRef.current=today.today;
    }
    if(afterLocationChange&&(!refreshedView?.locationRevisionId||
      refreshedView.timeZone!==afterLocationChange.timeZone||
      refreshedView.location?.city!==`${afterLocationChange.name}، ${afterLocationChange.country}`)){
      setConnectionWarning(true);
      return false;
    }
    setResult(previous=>today.kind==="unavailable" && previous?.kind==="success"?previous:today);
    if(today.kind==="success" && isRecord(today.today)){
      const refreshedWorkspace=buildWorkspaceViewModel(today.today.workspace);
      if(refreshedView&&refreshedWorkspace)materializedBeverages.current={view:refreshedView,workspace:refreshedWorkspace};
      if(refreshedWorkspace){
        setWorkspaceResult({kind:"success",workspace:today.today.workspace});
        setConnectionWarning(false);return true;
      }
    }
    const workspace=await fetchNoorPersonalWorkspace();
    if(epoch!==refreshEpoch.current||accessBlocked.current||!alive.current)return false;
    if(workspace.kind==="unavailable"&&workspace.rejectionStatus){blockAccess(workspace.rejectionStatus===401?"session-required":"forbidden");return false;}
    if(workspace.kind==="success")hadProtectedContent.current=true;
    setWorkspaceResult(previous=>workspace.kind==="unavailable" && previous?.kind==="success"?previous:workspace);
    setConnectionWarning(today.kind==="unavailable"||workspace.kind==="unavailable");
    return today.kind==="success"&&workspace.kind==="success";
  };
  // Read the authenticated server state again without replacing the mounted PWA or dirty editors.
  const reconnect=async()=>{
    if(reconnecting||accessBlocked.current)return;
    if(ownerRef.current){
      // User-initiated recovery is a new episode, unlike automatic online/focus noise.
      resumeOutage.current.exhausted=false;
      completionRequested.current=true;if(!resumeRefreshRef.current.pending)receiptBatchRequested.current=true;resumeKick.current(true);return;
    }
    if(commandInFlight.current||durableWriteInFlight.current||fastQueue.current.length||orderQueue.current.length||fastRunning.current||orderRunning.current){
      setActionError("هناك حفظ جارٍ. جرّب التحديث بعد اكتماله.");return;
    }
    setReconnecting(true);setActionError(null);
    invalidateNoorPersonalReads();
    try{const ok=await refresh();if(!ok)setConnectionWarning(true);}
    catch{setConnectionWarning(true);}
    finally{if(alive.current)setReconnecting(false);}
  };
  const refreshInBackground=()=>{const sequence=++syncSequence.current;setSyncing(true);void refresh().finally(()=>{if(sequence===syncSequence.current)setSyncing(false);});};

  useEffect(() => {
    const initialRejection=initialResult?.kind==="unavailable"?initialResult.rejectionStatus:undefined;
    const initialWorkspaceRejection=initialWorkspace?.kind==="unavailable"?initialWorkspace.rejectionStatus:undefined;
    const rejection=initialRejection??initialWorkspaceRejection;
    if(rejection){blockAccess(rejection===401?"session-required":"forbidden");return;}
    if (initialResult === undefined || initialWorkspace === undefined) {
      void refresh();
    }
  }, []);

  useEffect(() => {
    const tick=()=>setNowMs(Date.now());
    let disposed=false,lastOnline=-Infinity,wasOffline=false;
    const hasWrites=()=>commandInFlight.current||durableWriteInFlight.current||fastQueue.current.length>0||orderQueue.current.length>0||fastRunning.current||orderRunning.current;
    const eligible=()=>!disposed&&alive.current&&!accessBlocked.current&&!logoutInFlight.current&&navigator.onLine!==false&&document.visibilityState==="visible"&&!hasWrites()&&!prayerRefreshRef.current.pending&&!receiptInspectingRef.current;
    const recovery=createResumeRecovery({
      eligible,
      wait:(ms,signal)=>new Promise<void>((resolve,reject)=>{
        const abort=()=>{clearTimeout(timer);reject(new Error("cancelled"));};
        const timer=setTimeout(()=>{signal.removeEventListener("abort",abort);resolve();},ms);
        if(signal.aborted)abort();else signal.addEventListener("abort",abort,{once:true});
      }),
      read:async signal=>{
        const owner=ownerRef.current;
        if(!owner)return "terminal";
        const epoch=++refreshEpoch.current;
        invalidateNoorPersonalReads();
        const generation=receiptOwnerGeneration.current;
        const checkCurrent=()=>!signal.aborted&&eligible()&&ownerRef.current===owner&&receiptOwnerGeneration.current===generation&&refreshEpoch.current===epoch;
        const mapping=new Map<ReceiptBatchCandidate,FastChange|undefined>();
        const shouldInspect=receiptBatchRequested.current;receiptBatchRequested.current=false;
        const dueReceipts=new Set(shouldInspect?recoveryPolicy.current.plan(recoveryItems(owner),Date.now(),true).receipts:[]);
        const attemptedReceipts:string[]=[];
        try{
        if(shouldInspect&&durableReady()&&supportsR386AtomicSave()){
          for(const change of failedChangesRef.current){
            const previous=change.completionPredecessor??change,attempt=previous.atomicAttempt;
            if(!isFastCompletion(change.command)||!attempt||!isFastCompletion(attempt.command)||!sameCompletionTarget(change.command,attempt.command)||previous.atomicOwner!==owner||!attempt.intent.requestId||change.executionId!==attempt.command.executionId||
              (change.completionPredecessor&&change.completionOwner!==owner))continue;
            const entry=durableEntriesRef.current.find(item=>item.ownerId===owner&&item.entryId===attempt.intent.requestId&&item.requestId===attempt.intent.requestId&&item.body===attempt.intent.body);
            if(!entry)continue;
            const candidate:ReceiptBatchCandidate={owner,intent:attempt.intent,command:attempt.command,entry,...(change.completionPredecessor?{latest:change.command,latestHasBeforeSave:!!change.beforeSave}:{})};
            if(dueReceipts.has(entry.entryId)&&eligibleReceipt(candidate,owner))mapping.set(candidate,change);
          }
          // Hydrated entries may have no mounted failure object. Keep mounted
          // predecessors authoritative and never synthesize a successor.
          for(const entry of durableEntriesRef.current){
            const candidate=persistedCompletionCandidate(entry,owner);
            if(candidate&&dueReceipts.has(entry.entryId)&&isUnattachedReceipt(candidate))mapping.set(candidate,undefined);
          }
        }
        const checked=mapping.size?await createReceiptCycle(owner,checkCurrent,async intent=>{
          const outcome=await inspectR386CommandReceipt(intent,fetch,2500);
          // The batch helper deliberately discards results on access rejection.
          // Fence here, before a further receipt or projection read can start.
          if((outcome==="session-required"||outcome==="forbidden")&&checkCurrent())blockAccess(outcome);
          return outcome;
        },{afterRequestId:receiptBatchCursor.current,onAttempt:c=>{attemptedReceipts.push(c.entry.entryId);receiptBatchCursor.current=c.intent.requestId;receiptBatchTargets.current.add(c.command.executionId);}})([...mapping.keys()]):[];
        if(!checkCurrent()){if(!signal.aborted&&!disposed&&isDurableOwnerCurrent(owner,generation))resumeDeferred.current=true;return "terminal";}
        const read=await (supportsR386AtomicSave()?fetchNoorPersonalResumeToday(owner,signal):fetchNoorPersonalResumeLegacy(owner,signal));
        if(signal.aborted||disposed||!alive.current||accessBlocked.current)return "terminal";
        if(!checkCurrent()){if(isDurableOwnerCurrent(owner,generation))resumeDeferred.current=true;return "terminal";}
        if(read.kind==="ready"){
          if(mapping.size&&(!isRecord(read.snapshot.workspace)||!isRecord(read.snapshot.workspace.finance)||read.snapshot.workspace.finance.userId!==owner)){setActionError("تعذر التحقق من صاحب بيانات الحفظ. بقي الطلب محفوظًا.");return "terminal";}
          const current=buildViewModel(read.snapshot),workspace=buildWorkspaceViewModel(read.snapshot.workspace);
          if(!current||!workspace)return "terminal";
          materializedBeverages.current={view:current,workspace};
          setResult({kind:"success",today:read.snapshot});setWorkspaceResult({kind:"success",workspace:read.snapshot.workspace});
          const settledReceipts=new Set<FastChange>();
          if(isRecord(read.snapshot.workspace)&&isRecord(read.snapshot.workspace.finance)&&read.snapshot.workspace.finance.userId===owner){
            for(const result of checked){
              const change=mapping.get(result.candidate),previous=change?.completionPredecessor??change;
              const historical=result.candidate.command.type==="correct-historical-execution"?historicalCompletionProjection(result.candidate.command,current.localDate,[...current.tasks,...current.habits],workspace.statistics.rows):undefined;
              const execution=result.candidate.command.type==="correct-historical-execution"?historical:change?[...current.tasks,...current.habits].find(item=>item.id===result.candidate.command.executionId):persistedCompletionProjection(result.candidate.command.executionId,current.localDate,[...current.tasks,...current.habits],workspace.statistics.rows);
              const matchingEntry=durableEntriesRef.current.some(entry=>entry.ownerId===owner&&entry.entryId===result.candidate.entry.entryId&&entry.requestId===result.candidate.entry.requestId&&entry.body===result.candidate.entry.body);
              const sameCandidate=change?failedChangesRef.current.includes(change)&&previous?.atomicAttempt?.intent===result.candidate.intent:isUnattachedReceipt(result.candidate);
              const disposition=receiptDisposition(result,execution?.status,checkCurrent()&&matchingEntry&&sameCandidate,execution?.kind,historical?.localDate);
              if(disposition==="retain")continue;
              try{if(!await settleDurableReceipt(owner,result.candidate.entry.entryId,result.candidate.intent.body,checkCurrent))continue;}catch{continue;}
              completionRequested.current=true;
              const sameMount=()=>!disposed&&alive.current&&!accessBlocked.current&&!logoutInFlight.current&&ownerRef.current===owner&&receiptOwnerGeneration.current===generation;
              if(!sameMount())continue;
              if(change&&disposition==="clear-confirmed")settledReceipts.add(change);
              removeDurableEntry(result.candidate.entry.entryId);
              if(change)setFailedChanges(entries=>sameMount()?entries.flatMap(item=>{
                if(item!==change)return [item];
                if(disposition==="clear-confirmed")return [];
                const {completionPredecessor:_,atomicAttempt:__,atomicOwner:___,...latest}=item;
                return [{...latest,completionOwner:owner,receiptPredecessorConfirmed:true}];
              }):entries);
            }
          }
          if(settledReceipts.size&&checkCurrent()&&!directReceiptRef.current&&failedChangesRef.current.every(change=>settledReceipts.has(change))){
            setActionError(message=>message==="لم يتأكد الحفظ. تحقق من طلب الحفظ السابق قبل إعادة المحاولة."||message==="رفض الخادم محاولة الحفظ الحالية. لا يؤكد ذلك مصير أي محاولة سابقة."?null:message);
          }
          return "ready";
        }
        if(read.kind==="session-required"||read.kind==="forbidden"||read.kind==="owner-mismatch"||read.kind==="setup-required"){
          blockAccess(read.kind);
          return read.kind==="session-required"?"session-required":"forbidden";
        }
        // Do not multiply a due receipt batch by the ordinary read-retry budget.
        // An online event with no receipts must still retry transient API 503s.
        return read.kind==="retryable"&&dueReceipts.size===0&&attemptedReceipts.length===0?"retryable":"terminal";
        }finally{
          // A stale old-owner completion must never touch the new generation's budget.
          if(checkCurrent()){
            recoveryPolicy.current.record(recoveryItems(owner),"receipt",attemptedReceipts,Date.now(),true);
            // A conflicting/malformed candidate group can be skipped before any
            // actual lookup. Stop rather than spin or count a nonexistent read.
            if(dueReceipts.size&&!attemptedReceipts.length)recoverySuspended.current=true;
          }
          receiptBatchTargets.current.clear();
        }
      },
    });
    const resumeAtomic=(force=false)=>{
      const state=resumeRefreshRef.current;
      if(disposed||accessBlocked.current||logoutInFlight.current||state.pending||resumeOutage.current.exhausted)return;
      if(!eligible()){resumeDeferred.current=true;return;}
      const at=Date.now();
      if(!force&&!resumeDeferred.current&&at-state.lastAttemptAt<15_000)return;
      resumeDeferred.current=false;state.lastAttemptAt=at;state.pending=true;
      const cycleOwner=ownerRef.current,cycleGeneration=receiptOwnerGeneration.current;
      const sequence=++syncSequence.current;setSyncing(true);setReconnecting(true);
      void recovery.resume().then(outcome=>{
        if(disposed||!alive.current||accessBlocked.current||ownerRef.current!==cycleOwner||receiptOwnerGeneration.current!==cycleGeneration)return;
        if(outcome==="retryable"){
          // Exhaustion applies across automatic foreground events, not just one cycle.
          resumeOutage.current.exhausted=true;
          resumeDeferred.current=false;
        }else if(outcome==="ready"){
          resumeOutage.current.exhausted=false;
          setConnectionWarning(false);
        }
        if(outcome==="deferred")resumeDeferred.current=true;
        else if(!resumeDeferred.current&&(outcome==="retryable"||outcome==="terminal"))setConnectionWarning(true);
      }).finally(()=>{
        state.pending=false;
        if(!disposed&&alive.current){setReconnecting(false);if(sequence===syncSequence.current)setSyncing(false);if(resumeDeferred.current&&eligible())queueMicrotask(()=>resumeAtomic(true));completionKick.current();recoveryWake.current();}
      });
    };
    resumeKick.current=resumeAtomic;
    const resume=()=>{
      tick();recoveryWake.current();
      if(ownerRef.current){resumeAtomic();return;}
      if(accessBlocked.current)return;
      const at=Date.now(),state=resumeRefreshRef.current;
      if(!shouldRefreshNoorOnResume({
        nowMs:at,
        lastAttemptAt:state.lastAttemptAt,
        visible:document.visibilityState==="visible",
        writesPending:commandInFlight.current||durableWriteInFlight.current||fastQueue.current.length>0||orderQueue.current.length>0,
        refreshPending:state.pending||prayerRefreshRef.current.pending,
      }))return;
      state.lastAttemptAt=at;
      state.pending=true;
      // A pre-resume read may predate the other device's commit: never reuse it.
      invalidateNoorPersonalReads();
      const sequence=++syncSequence.current;
      setSyncing(true);
      // Preserve dirty editors by refreshing state, never navigating/reloading.
      void refresh().catch(()=>{}).finally(()=>{
        state.pending=false;
        if(alive.current&&sequence===syncSequence.current)setSyncing(false);
      });
    };
    const visible=()=>{recoveryWake.current();if(document.visibilityState==="visible")resume();};
    const online=()=>{
      recoveryWake.current();
      if(wasOffline&&navigator.onLine!==false){
        wasOffline=false;
        resumeOutage.current.exhausted=false;
      }
      const at=Date.now();if(at-lastOnline<1000)return;lastOnline=at;
      if(ownerRef.current){completionRequested.current=true;receiptBatchRequested.current=true;if(resumeRefreshRef.current.pending){resumeDeferred.current=true;return;}resumeAtomic(true);}
    };
    const offline=()=>{if(navigator.onLine===false)wasOffline=true;recoveryWake.current();};
    window.addEventListener("offline",offline);
    window.addEventListener("online",online);
    const timer=window.setInterval(tick,1000);
    window.addEventListener("focus",resume);
    window.addEventListener("pageshow",resume);
    document.addEventListener("visibilitychange",visible);
    return ()=>{
      disposed=true;recovery.cancel();resumeKick.current=()=>{};resumeDeferred.current=false;
      window.removeEventListener("offline",offline);
      window.removeEventListener("online",online);
      window.clearInterval(timer);
      window.removeEventListener("focus",resume);
      window.removeEventListener("pageshow",resume);
      document.removeEventListener("visibilitychange",visible);
    };
  }, []);

  // One bounded recovery on authenticated hydration, not on each focus/render.
  useEffect(()=>{
    const owner=durableOwnerId;
    if(!owner||!durableReady()||autoReceiptGeneration.current!==receiptOwnerGeneration.current||!supportsR386AtomicSave())return;
    autoReceiptGeneration.current=null;
    completionRequested.current=true;
    if(!hasPersistedReceipt(owner)){completionKick.current();return;}
    receiptBatchRequested.current=true;
    if(resumeRefreshRef.current.pending){resumeDeferred.current=true;return;}
    resumeKick.current(true);
  },[durableOwnerId,loadedDurableEntries,result]);

  const baseView = useMemo(()=>result?.kind === "success" ? buildViewModel(result.today) : null,[result]);
  const baseWorkspace = useMemo(()=>workspaceResult?.kind === "success" ? buildWorkspaceViewModel(workspaceResult.workspace) : null,[workspaceResult]);
  if(!completionBarrier.current)completionProjection.current=durableOwnerId?makeCompletionProjection(durableOwnerId,baseView,baseWorkspace):undefined;
  const queuedCompletionChanges=useMemo(()=>{
    if(!baseView?.localDate||!baseWorkspace||!durableOwnerId)return [] as FastChange[];
    const parents=new Set(durableEntries.map(e=>e.queue?.predecessorId).filter(Boolean));
    return durableEntries.flatMap(entry=>{
      if(entry.ownerId!==durableOwnerId||entry.queue?.state!=="queued"||parents.has(entry.entryId))return [];
      try{
        const command=JSON.parse(entry.body) as FastCommand;
        if(!isFastCompletion(command))return [];
        const row=command.type==="correct-historical-execution"?baseWorkspace.statistics.rows.find(r=>r.id===command.executionId&&r.date===command.localDate&&!r.nonAchievement&&!r.recoveryBonus):entry.queue.date===baseView.localDate?[...baseView.tasks,...baseView.habits].find(r=>r.id===command.executionId):undefined;
        return row&&row.kind===entry.queue.kind?[{command,executionId:row.id,definitionId:row.definitionId,title:row.title} satisfies FastChange]:[];
      }catch{return [];}
    });
  },[baseView,baseWorkspace,durableOwnerId,durableEntries]);
  const optimisticChanges=useMemo<FastChange[]>(()=>[...fastChanges,...queuedCompletionChanges],[fastChanges,queuedCompletionChanges]);
  const view=useMemo(()=>{
    if(!baseView)return null;
    const update=(item:ExecutionItem)=>{
      let status=item.status;
      let weight=item.weight;
      for(const change of optimisticChanges){
        const command=change.command;
        if(change.definition?.id===item.definitionId)weight=change.definition.weight;
        if(change.executionId!==item.id)continue;
        if(command.type==="set-execution-completed")status=command.completed?"Completed":"Pending";
        else if(command.type==="record-prayer-r331")status=command.mode!==null?"Completed":command.expectedRecordedAt?"Pending":status;
        else if(command.type==="record-activity"&&command.endReason)status=command.endReason==="achieved"?"Completed":"Cancelled";
        else if(command.type==="record-activity"&&command.amount>0&&status!=="Completed")status="InProgress";
      }
      return status===item.status&&weight===item.weight?item:{...item,status,weight};
    };
    const tasks=baseView.tasks.map(update),habits=baseView.habits.map(update);
    const date=baseView.localDate;
    if(date)for(const {command,definition,executionId} of optimisticChanges){
      if(command.type!=="create-definition"||!definition||baseWorkspace?.definitions.some(item=>command.requestId&&item.id.startsWith("definition-request:")&&item.id.endsWith(`:${command.requestId}`))||definition.startDate>date||
        definition.endDate&&definition.endDate<date||definition.scheduleKind==="OneTime"&&definition.startDate!==date||
        definition.scheduleKind==="Weekdays"&&!definition.weekdays.includes(new Date(date+"T00:00:00Z").getUTCDay()))continue;
      const items=definition.kind==="Habit"?habits:tasks;
      items.push({id:executionId,definitionId:definition.id,title:definition.title,kind:definition.kind,
        status:definition.kind==="Habit"?"Pending":"Planned",weight:definition.weight});
    }
    return {...baseView,tasks,habits};
  },[baseView,baseWorkspace,optimisticChanges]);
  const activityWorkspace=useMemo(()=>{
    if(!baseWorkspace)return null;
    let definitions=baseWorkspace.definitions;
    let finance=baseWorkspace.finance;
    let profile=baseWorkspace.profile;
    let prayerHistoryR331=baseWorkspace.prayerHistoryR331;
    let prayerAchievementR334=baseWorkspace.prayerAchievementR334;
    for(const change of optimisticChanges){
      const {command,entry,definition,prayerAt}=change;
      if(command.type==="finance"&&finance&&change.submittedAt&&baseView){
        try{finance=applyFinanceOperation(finance,finance.userId,command.operation,change.submittedAt,baseView.timeZone);}
        catch{/* The trusted state may have changed; the pending command is still guarded at commit. */}
      }else if(command.type==="set-personal-profile"&&change.submittedAt){
        const {displayName,avatarUrl,birthDate}=command;
        if((profile?.updatedAt??null)===command.expectedUpdatedAt){
          profile={displayName,avatarUrl,birthDate,updatedAt:profile?.updatedAt??change.submittedAt};
        }
      }else if(command.type==="edit-task-general-note"||command.type==="edit-task-session-note"){
        definitions=definitions.map(item=>{
          if(item.id!==command.definitionId)return item;
          if(command.type==="edit-task-general-note")return item.revisionId===command.expectedRevisionId?{...item,taskGeneralNote:command.note.trim()}:item;
          if(!item.sessionPlan)return item;
          return {...item,sessionPlan:{...item.sessionPlan,sessions:item.sessionPlan.sessions.map(session=>session.id===command.taskSessionId&&session.revision===command.expectedRevision?{...session,note:command.note.trim()}:session)}};
        });
      }else if(command.type==="configure-reminder"){
        definitions=definitions.map(item=>{
          if(item.id!==command.definitionId||item.revisionId!==command.expectedRevisionId)return item;
          const {reminderPlan:_previous,...rest}=item;
          return command.plan?{...rest,reminderPlan:command.plan}:rest;
        });
      }else if(definition){
        if(command.type==="create-definition"){
          if(!definitions.some(item=>item.id===definition.id||command.requestId&&item.id.endsWith(`:${command.requestId}`)&&item.id.startsWith("definition-request:")))definitions=[...definitions,definition];
        }else definitions=definitions.map(item=>item.id===definition.id?{...definition,activityLog:item.activityLog}:item);
      }else if(command.type==="record-prayer-r331"&&prayerAt){
        const current=prayerHistoryR331.find(day=>day.date===command.localDate);
        const records=(current?.records??[]).filter(row=>row.key!==command.key);
        if(command.mode!==null&&command.timing!==null)records.push({key:command.key,mode:command.mode,timing:command.timing,recordedAt:prayerAt,...(command.lateGroupExcuse?{lateGroupExcuse:command.lateGroupExcuse}:{})});
        prayerHistoryR331=[...prayerHistoryR331.filter(day=>day.date!==command.localDate),{date:command.localDate,records}];
        prayerAchievementR334=prayerAchievementR334?.map(day=>{
          if(day.date!==command.localDate||day.date!==baseView?.localDate)return day;
          const snapshot=baseWorkspace.prayerScorePolicyR334;
          if(!snapshot||day.score.rows.some(row=>row.weight!==snapshot.weights[row.key]))return day;
          const score=prayerDayScoreR334({date:day.date,currentDate:day.date,
            dueKeys:day.score.rows.map(row=>row.key),records,snapshot});
          return score?{...day,score}:day;
        });
      }else if(command.type==="adjust-beverage-serving"&&entry){
        definitions=definitions.map(item=>{
          if(!matchesBeverageDefinition(item.id,change.definitionId)||item.activityLog.some(event=>event.id===entry.id))return item;
          const executionId=baseView?.localDate===entry.localDate
            ?baseView?.habits.find(execution=>execution.definitionId===item.id)?.id
            :undefined;
          if(!executionId&&item.id!==change.definitionId)return item;
          return {...item,activityLog:[...item.activityLog,{...entry,executionId:executionId??entry.executionId}]};
        });
      }else if(entry||command.type==="edit-activity-note"){
        definitions=definitions.map(item=>{
          if(item.id!==change.definitionId)return item;
          if(command.type==="edit-activity-note")return {...item,activityLog:item.activityLog.map(e=>e.id===command.entryId&&e.executionId===command.executionId?{...e,note:command.note??""}:e)};
          if(!entry||item.activityLog.some(e=>e.id===entry.id))return item;
          const completesSession=command.type==="complete-task-session"||command.type==="recover-task-session-r331";
          const log=[...item.activityLog,entry];
          const sessionPlan=item.sessionPlan&&completesSession
            ?{...item.sessionPlan,sessions:item.sessionPlan.sessions.map(session=>
              session.id===entry.taskSessionId&&(session.target===null||sessionFinishedR254(session,log))
                ?{...session,completedAt:entry.at}:session)}
            :item.sessionPlan;
          return {...item,state:entry.endReason?"Stopped":item.state,activityLog:log,...(sessionPlan?{sessionPlan}:{})};
        });
      }
    }
    return {...baseWorkspace,finance,...(profile===undefined?{}:{profile}),definitions,prayerHistoryR331,...(prayerAchievementR334?{prayerAchievementR334}:{})};
  },[baseWorkspace,baseView,optimisticChanges]);
  const workspace=useMemo(()=>{
    if(!activityWorkspace)return null;
    let result=activityWorkspace;
    for(const command of orderChanges){if(command.scope==='categories')result={...result,categories:command.order};else{const ranks=new Map(command.order.map((id,index)=>[id,index]));result={...result,definitions:result.definitions.map(d=>d.kind===command.scope&&ranks.has(d.id)?{...d,displayOrder:ranks.get(d.id)!}:d).sort((a,b)=>(a.displayOrder??Number.MAX_SAFE_INTEGER)-(b.displayOrder??Number.MAX_SAFE_INTEGER))};}}
    // R129: R83 optimistic projection of only persisted historical occurrences.
    const corrections=optimisticChanges.filter(({command})=>command.type==="correct-historical-execution"||
      command.type==="record-prayer-r331"&&command.localDate!==view?.localDate&&!!command.habitExecutionId);
    if(corrections.length)result={...result,statistics:{...result.statistics,rows:result.statistics.rows.map(row=>{
      let status=row.status;
      for(const change of corrections){
        const cmd=change.command;
        if(row.id!==change.executionId)continue;
        if(cmd.type==="correct-historical-execution"&&row.date===cmd.localDate)status=cmd.completed?'Completed':'Missed';
        if(cmd.type==="record-prayer-r331"&&row.date===cmd.localDate)
          status=cmd.mode!==null?"Completed":cmd.expectedRecordedAt?"Missed":status;
      }
      return status===row.status?row:{...row,status,credit:status==="Completed"?1:0};
    })}};
    const pendingRecovery=optimisticChanges.filter(({command})=>isRecoveryCommand(command));
    if(pendingRecovery.length){
      const rows=new Map(result.statistics.rows.map(row=>[row.id,row]));
      for(const {command,entry,definitionId} of pendingRecovery){
        if(!isRecoveryCommand(command)||!command.performedOn)continue;
        const row=rows.get(command.executionId);
        if(!row||row.date!==command.localDate)continue;
        const performed=command.performedOn;
        if(command.type==="recover-historical-execution"){
          if(row.status==="Completed")continue;
          const share=recoveryCreditR367(row.date,performed);
          const updated={...row,status:"Completed",completionDate:performed,recoveredWeight:row.weight*share,credit:share};
          rows.set(row.id,updated);
          continue;
        }
        const definition=result.definitions.find(item=>item.id===definitionId);
        const plan=definition?.sessionPlan;
        const session=plan?.sessions.find(item=>item.id===command.taskSessionId);
        if(!entry||!definition||!plan||!session)continue;
        const log=definition.activityLog;
        const weight=row.sessionWeight??row.weight;
        const scored=sessionAchievementOnDate(plan,log,row.date);
        const matching=log.filter(item=>item.executionId===row.id);
        const newest=matching.filter(item=>item.achievementDateR367).at(-1);
        const recoveryShare=matching.reduce((total,item)=>{const session=plan.sessions.find(s=>s.id===item.taskSessionId);return total+(item.achievementDateR367&&session?recordedSessionAchievement(session,item):0);},0);
        rows.set(row.id,{...row,amount:matching.reduce((sum,item)=>sum+item.amount,0),credit:scored.scheduled?scored.earned/scored.scheduled:0,
          ...(newest?{completionDate:newest.achievementDateR367!,recoveredWeight:Math.min(row.weight,weight*recoveryShare)}:{})});

      }
      result={...result,statistics:{...result.statistics,rows:[...rows.values()]}};
    }
    const measuredIds=new Set(optimisticChanges.filter(({command})=>command.type==="record-historical-progress"&&command.performedOn).map(c=>c.executionId));
    if(measuredIds.size)result={...result,statistics:{...result.statistics,rows:result.statistics.rows.map(row=>{
      if(!measuredIds.has(row.id))return row;
      const d=result.definitions.find(x=>x.id===row.definitionId),score=d&&measuredRecoveryScoreR288(d.activityLog,row.id);
      const performed=d?.activityLog.filter(e=>e.executionId===row.id&&e.taskRecoveryTargetR288!==undefined).at(-1)?.achievementDateR367;
      return score&&performed?{...row,status:score.finished?"Completed":row.status,amount:score.amount,credit:score.credit,completionDate:performed,recoveredWeight:row.weight*score.recoveredShare}:row;
    })}};
    const date=view?.localDate;
    if(view&&date&&optimisticChanges.length){
      const affectedExecutions=new Set(optimisticChanges.filter(change=>!["correct-historical-execution","record-historical-progress"].includes(change.command.type)).map(change=>change.executionId));
      const changedDefinitions=new Set(optimisticChanges.filter(change=>change.definition).map(change=>change.definitionId));
      const currentRows=new Map(result.statistics.rows.filter(row=>row.date===date).map(row=>[row.id,row]));
      const definitions=new Map(result.definitions.map(item=>[item.id,item]));
      for(const item of [...view.tasks,...view.habits]){
        if(!affectedExecutions.has(item.id)&&!changedDefinitions.has(item.definitionId))continue;
        const definition=definitions.get(item.definitionId);
        if(definition?.beveragePlan||["appointment","event"].includes(definition?.countdownPlan?.kind??"")||
          item.status==="Suppressed"||definition?.sessionPlan&&item.status!=="Completed"&&
          !definition.sessionPlan.sessions.some(session=>!session.scheduledDate||session.scheduledDate===date)){
          currentRows.delete(item.id);
          continue;
        }
        const prior=currentRows.get(item.id);
        const log=definition?.activityLog.filter(entry=>entry.localDate===date)??[];
        const scored=definition?.sessionPlan?sessionAchievementOnDate(definition.sessionPlan,definition.activityLog,date):null;
        const credit=scored?scored.scheduled?scored.earned/scored.scheduled:0:item.status==="Completed"?1:0;
        currentRows.set(item.id,{...item,date,credit,weight:item.weight*(scored?.scheduled||1),
          ...(scored?{sessionWeight:item.weight}:{}),...(scored?.scheduled===0?{nonAchievement:true}:{}),
          amount:log.reduce((total,entry)=>total+entry.amount,0),
          unit:prior?.unit??definition?.measurement?.unit??""});
      }
      result={...result,statistics:{...result.statistics,rows:[
        ...result.statistics.rows.filter(row=>row.date!==date),...currentRows.values(),
      ]}};
    }
    return result;
  },[activityWorkspace,orderChanges,optimisticChanges,view]);


  // A Personal Day may end independently of the next-prayer refresh.
  // Use the persisted UTC boundary rather than a browser-local calendar date.
  const dayBoundaryEndAt = (() => {
    if(result?.kind!=="success"||!isRecord(result.today))return null;
    const personalDay=result.today.personalDay;
    if(!isRecord(personalDay)||!isRecord(personalDay.boundary))return null;
    return stringValue(personalDay.boundary.endAt);
  })();
  useEffect(() => {
    const owner=ownerRef.current,generation=receiptOwnerGeneration.current;
    const state=prayerRefreshRef.current;
    if(state.episode&&state.episode.generation!==generation){
      state.episode=null;
      setStaleBoundaryEpisode(null);
    }
    if(!owner||!view||!isDurableOwnerCurrent(owner,generation))return;
    const prayerAt=Date.parse(view.nextPrayer?.at??"");
    const dayEnd=Date.parse(dayBoundaryEndAt??"");
    const civilDate=civilLocalDate(nowMs,view.timeZone);
    const prayerDue=Number.isFinite(prayerAt)&&nowMs>=prayerAt;
    const dayDue=Number.isFinite(dayEnd)&&nowMs>=dayEnd;
    // R98: midnight may precede the end of the persisted Personal Day.
    const civilDue=Number.isFinite(dayEnd)&&!!view.localDate&&civilDate>view.localDate;
    let episode=state.episode;
    if(episode){
      // Only accepted Today fields resolve an obligation. Workspace, an
      // unrelated revision and the local clock cannot replenish the budget.
      const locationChanged=!!episode.locationRevisionId&&!!view.locationRevisionId&&episode.locationRevisionId!==view.locationRevisionId;
      if(locationChanged||(episode.prayerAt!==null&&prayerAt>episode.prayerAt))episode.prayerAt=null;
      if(locationChanged||(episode.dayEnd!==null&&dayEnd>episode.dayEnd))episode.dayEnd=null;
      if(locationChanged||(episode.civilDay!==null&&view.localDate&&view.localDate>episode.civilDay))episode.civilDay=null;
      episode.locationRevisionId=view.locationRevisionId??episode.locationRevisionId;
      if(episode.prayerAt===null&&episode.dayEnd===null&&episode.civilDay===null){
        state.episode=episode=null;
        setStaleBoundaryEpisode(null);
      }
    }
    if(episode){
      if(prayerDue)episode.prayerAt=Math.max(episode.prayerAt??prayerAt,prayerAt);
      if(dayDue)episode.dayEnd=Math.max(episode.dayEnd??dayEnd,dayEnd);
      if(civilDue&&view.localDate)episode.civilDay=episode.civilDay??view.localDate;
    }else if(prayerDue||dayDue||civilDue){
      state.episode=episode={generation,locationRevisionId:view.locationRevisionId,prayerAt:prayerDue?prayerAt:null,
        dayEnd:dayDue?dayEnd:null,civilDay:civilDue?view.localDate:null,startedAt:null,nextSlot:0};
    }
    if(!episode||state.pending||
      navigator.onLine===false||document.visibilityState!=="visible"||resumeRefreshRef.current.pending||
      receiptInspectingRef.current||commandInFlight.current||durableWriteInFlight.current||completionBarrier.current||syncing)return;
    const due=(episode.prayerAt!==null&&nowMs>=episode.prayerAt)
      ||(episode.dayEnd!==null&&nowMs>=episode.dayEnd)
      ||(episode.civilDay!==null&&civilDate>episode.civilDay);
    if(!due)return;
    const offset=BOUNDARY_REFRESH_SLOTS[episode.nextSlot];
    if(offset===undefined)return;
    const now=performance.now();
    if(episode.startedAt===null)episode.startedAt=now;
    const elapsed=now-episode.startedAt;
    if(elapsed<offset)return;
    // Reserve before I/O, skipping slots which elapsed while the lane was busy.
    while(episode.nextSlot+1<BOUNDARY_REFRESH_SLOTS.length&&elapsed>=BOUNDARY_REFRESH_SLOTS[episode.nextSlot+1]!)episode.nextSlot++;
    episode.nextSlot++;
    state.pending=true;
    const attempt=episode;
    void refresh().finally(()=>{
      state.pending=false;
      if(state.episode===attempt&&attempt.nextSlot===BOUNDARY_REFRESH_SLOTS.length&&isDurableOwnerCurrent(owner,generation)){
        setStaleBoundaryEpisode(attempt);
      }
      if(resumeDeferred.current)resumeKick.current(true);
      completionKick.current();recoveryWake.current();
    });
  }, [nowMs,result,durableOwnerId,receiptInspecting,syncing]);

  const runCommand = async (command: NoorPersonalCommandInput, background=false, intent?:R386CommandIntent, onReply?:(reply:NoorPersonalCommandReply)=>void, retryDirect?:DirectReceipt): Promise<boolean> => {
    if(accessBlocked.current||logoutInFlight.current)return false;
    const submittedOwner=ownerRef.current;
    const submittedGeneration=receiptOwnerGeneration.current;
    if(completionBarrier.current){
      completionWaitingLegacy.current++;
      try{while(completionBarrier.current)await completionBarrier.current;}
      finally{completionWaitingLegacy.current--;}
    }
    if(!alive.current||accessBlocked.current||logoutInFlight.current||submittedOwner!==ownerRef.current||submittedGeneration!==receiptOwnerGeneration.current)return false;
    const previous=commandTail.current;
    let release!:()=>void;
    const turn=new Promise<void>(resolve=>{release=resolve;});
    commandTail.current=turn;
    commandInFlight.current=true;
    if(previous)await previous;
    ++refreshEpoch.current;
    if(!background)setBusy(true);
    setActionError(null);
    try {
      if(!alive.current||accessBlocked.current||logoutInFlight.current||submittedOwner!==ownerRef.current||submittedGeneration!==receiptOwnerGeneration.current)return false;
      let direct=retryDirect;
      if(!intent&&directReceiptRef.current&&directReceiptRef.current!==retryDirect){
        setActionError("يوجد طلب حفظ سابق لم يتأكد. أعد محاولة الطلب أولًا.");return false;
      }
      if(!intent&&supportsR386AtomicSave()){
        if(!submittedOwner)return false;
        if(!direct)direct={command,intent:createR386CommandIntent(command),owner:submittedOwner};
        if(direct.owner!==submittedOwner||!direct.intent.requestId||!direct.intent.requiresAtomic)return false;
      }else if(retryDirect){setActionError("تعذر التحقق من إيصال الحفظ. لم يُرسل الطلب.");return false;}
      const wireIntent=intent??direct?.intent;
      activeDirect.current=direct??null;
      activeLegacy.current=wireIntent?null:command;
      let reply:NoorPersonalCommandReply;
      try {
        reply=await (wireIntent?sendR386CommandIntent(wireIntent,fetch,75000):sendNoorPersonalCommandDetailed(command));
      } finally {
        activeDirect.current=null;activeLegacy.current=null;
      }
      if(!alive.current||accessBlocked.current||logoutInFlight.current||submittedOwner!==ownerRef.current||submittedGeneration!==receiptOwnerGeneration.current)return false;
      if(direct){
        if(reply.kind==="unavailable")rememberDirectReceipt(direct);
        else if(directReceiptRef.current===direct)rememberDirectReceipt(null);
      }
      // Rejection is not proof of an earlier uncertain commit. Preserve the
      // direct receipt and skip legacy settlement/deletion callbacks on expiry.
      if(reply.rejectionStatus===401||reply.rejectionStatus===403){blockAccess(reply.rejectionStatus===401?"session-required":"forbidden");return false;}
      onReply?.(reply);
      if (reply.kind !== "success") {
        if(reply.kind==="conflict"&&command.type==="set-execution-completed"){
          // New user intent must not reuse a snapshot that lost a CAS race.
          trustedTodayRef.current=null; // retry will read a fresh snapshot explicitly
        }
        if(reply.kind==="conflict" &&
          (command.type==="edit-task-general-note"||command.type==="edit-task-session-note")){
          // Keep mounted dirty editors intact. Fetch only the newer workspace:
          // a full-page reload could discard unsaved private notes.
          const epoch=++refreshEpoch.current;
          const newer=await fetchLatestNoorPersonalWorkspaceAfterConflict();
          if(epoch!==refreshEpoch.current||accessBlocked.current||!alive.current)return false;
          if(newer.kind==="unavailable"&&newer.rejectionStatus){blockAccess(newer.rejectionStatus===401?"session-required":"forbidden");return false;}
          if(newer.kind==="success")setWorkspaceResult(newer);
        }
        setActionError(reply.kind === "conflict" ? "تعذر تنفيذ التغيير بسبب تعارض في الحالة الحالية."
          : wireIntent && reply.rejectionStatus!==undefined ? "رفض الخادم محاولة الحفظ الحالية. لا يؤكد ذلك مصير أي محاولة سابقة."
          : wireIntent ? "لم يتأكد الحفظ. تحقق من طلب الحفظ السابق قبل إعادة المحاولة."
          : "تعذر تنفيذ التغيير الآن. حاول مرة أخرى.");
        return false;
      }
      ++refreshEpoch.current;
      if(command.type==="set-execution-completed")trustedTodayRef.current=null;
      if(command.type==="set-account-location"){
        const current=await refresh(command.city);
        if(!current)setActionError("تم حفظ الموقع، وتعذّر تحديث المواقيت. أعد الاتصال لاسترجاعها.");
        return current===true;
      }
      const returnedWorkspace=buildWorkspaceViewModel(reply.workspace);
      const returnedExecution=executionItems(reply.executions);
      if(returnedWorkspace && returnedExecution){
        if(isDefinitionSave(command)&&reply.materializationRequired){
          const refreshed=await refresh();
          // The command ACK remains valid, but do not resurrect protected data.
          if(refreshed||accessBlocked.current||!alive.current||submittedOwner!==ownerRef.current||submittedGeneration!==receiptOwnerGeneration.current)return true;
        }
        setWorkspaceResult({kind:"success",workspace:reply.workspace});
        const matchingDay=result?.kind==="success" && isRecord(result.today) && isRecord(result.today.personalDay) && result.today.personalDay.id===reply.personalDayId;
        if(matchingDay&&Array.isArray(reply.executions)&&result?.kind==="success"&&isRecord(result.today)){
          // Keep full authorized DailyExecutionInstance metadata. The display
          // conversion strips version/day and is unsuitable for the next CAS.
          const tasks=reply.executions.filter(e=>isRecord(e)&&e.kind==="Task");
          const habits=reply.executions.filter(e=>isRecord(e)&&e.kind==="Habit");
          trustedTodayRef.current={...result.today,tasks,habits};
          setResult(previous=>previous?.kind==="success"&&isRecord(previous.today)
            ?{kind:"success",today:{...previous.today,tasks,habits}}:previous);
        }
        if(reply.materializationRequired || !matchingDay){
          if(!isDefinitionSave(command)||!reply.materializationRequired)refreshInBackground();
        }
      }else{
        // Compatibility with old 204 servers; new servers return the committed projection.
        await refresh();
      }
      return true;
    } finally {
      if(!background)setBusy(false);
      if(commandTail.current===turn){
        commandTail.current=null;
        commandInFlight.current=false;
        queueMicrotask(()=>{if(alive.current){void drainFast();void drainOrder();completionKick.current();}});
      }
      release();
      if(resumeDeferred.current)queueMicrotask(()=>resumeKick.current(true));
      recoveryWake.current();
    }
  };

  const retryDirectSave=async()=>{
    const receipt=directReceiptRef.current;
    if(!receipt||directRetryRunning.current||commandInFlight.current||durableWriteInFlight.current||accessBlocked.current||logoutInFlight.current)return;
    if(receipt.owner!==ownerRef.current||!supportsR386AtomicSave()){
      setActionError("تعذر التحقق من صاحب طلب الحفظ. لم يُرسل الطلب.");return;
    }
    directRetryRunning.current=true;setDirectRetrying(true);
    try{
      const ok=await runCommand(receipt.command,true,undefined,undefined,receipt);
      if(ok&&receipt.command.type==="set-account-location"){
        const latest=timePreferencesRef.current;
        if(latest.selectedCity===receipt.command.city)chooseTimePreferences({...latest,selectedCity:null,displayZone:null});
      }
    }finally{directRetryRunning.current=false;if(alive.current)setDirectRetrying(false);}
  };
  const drainOrder=async()=>{
    if(accessBlocked.current||logoutInFlight.current||orderRunning.current||commandInFlight.current||durableWriteInFlight.current||!alive.current)return;orderRunning.current=true;
    try{while(orderQueue.current.length&&alive.current&&!accessBlocked.current&&!logoutInFlight.current){const command=orderQueue.current[0]!;let ok=false;try{ok=await runCommand(command,true);}catch{ok=false;}
      // Preserve the exact remaining queue on access loss; never resume it blindly.
      if(accessBlocked.current||logoutInFlight.current||!alive.current)break;
      orderQueue.current.shift();
      if(!ok){orderQueue.current=orderQueue.current.filter(c=>c.scope!==command.scope);setOrderError("تعذر حفظ الترتيب. أُعيد هذا القسم لآخر ترتيب مؤكد؛ يمكنك المحاولة مجددًا.");}
      setOrderChanges([...orderQueue.current]);
    }}finally{orderRunning.current=false;if(resumeDeferred.current)resumeKick.current(true);completionKick.current();recoveryWake.current();}
  };
  const controlCommand=async(command:NoorPersonalCommandInput):Promise<boolean>=>{
    if(accessBlocked.current||logoutInFlight.current)return false;
    if(command.type!=='reorder-display')return fastCommand(command);
    const active=orderRunning.current?orderQueue.current[0]:undefined;
    const unsent=orderQueue.current.find(c=>c!==active&&c.scope===command.scope);
    if(unsent){orderQueue.current=orderQueue.current.map(c=>c===unsent?{...command,expected:unsent.expected}:c);}else orderQueue.current.push(command);
    setOrderError("");flushSync(()=>setOrderChanges([...orderQueue.current]));void drainOrder();return true;
  };

  const commitAccountLocation=async(city:NoorR232City):Promise<boolean>=>{
    const token=view?.locationRevisionId;
    if(!token || !globalThis.crypto?.randomUUID){
      setActionError("تعذر التحقق من نسخة موقع الحساب. حدّث بيانات نور ثم أعد المحاولة.");
      return false;
    }
    if(fastQueue.current.length||orderQueue.current.length||commandInFlight.current||durableWriteInFlight.current){
      setActionError("انتظر اكتمال حفظ المهام والعادات قبل تغيير المنطقة الزمنية.");
      return false;
    }
    const ok=await runCommand({
      type:"set-account-location",requestId:globalThis.crypto.randomUUID(),
      expectedRevisionId:token,city,
    },true);
    const latest=timePreferencesRef.current;
    if(ok&&latest.selectedCity===city){
      chooseTimePreferences({...latest,selectedCity:null,displayZone:null});
    }
    return ok;
  };

  const confirmedBeverageCommand=(change:FastChange,command:BeverageAdjustment):BeverageAdjustment|null=>{
    // The create command ahead of this cup refreshed Today and materialized the habit.
    const snapshot=materializedBeverages.current;
    if(!snapshot||snapshot.view.localDate!==change.entry?.localDate)return null;
    const definition=snapshot.workspace.definitions.find(item=>item.beveragePlan&&matchesBeverageDefinition(item.id,change.definitionId));
    const execution=snapshot.view.habits.find(item=>item.definitionId===definition?.id);
    return execution?{...command,executionId:execution.id}:null;
  };

  const dispatchFast=async(change:FastChange,command:NoorPersonalCommandInput):Promise<boolean>=>{
    // Only a confirmed candidate endpoint may replay a previously attempted
    // write without revalidating the current UI projection. Legacy behavior
    // remains unchanged. The immutable serialized intent is the retry unit.
    const wasAttempted=!!change.atomicAttempt;
    // Historical ambiguous commands are receipt-inspection only. Do not replay them.
    if(change.atomicAttempt?.command.type==="correct-historical-execution")return false;
    delete change.receiptRejected;
    if(!change.atomicAttempt&&supportsR386AtomicSave()){
      let firstIntentCommand=command;
      if(command.type==="set-execution-completed"){
        const owner=ownerRef.current;
        const generation=receiptOwnerGeneration.current;
        let guarded=owner?guardCompletionIntent(trustedTodayRef.current,owner,command):null;
        if(!guarded&&owner&&!accessBlocked.current&&!logoutInFlight.current){
          // Only a new, explicitly queued intent may re-read stale metadata.
          // Never alter an existing requestId/body, and don't add reads on 409.
          const fresh=await refresh();
          if(fresh&&isDurableOwnerCurrent(owner,generation))guarded=guardCompletionIntent(trustedTodayRef.current,owner,command);
        }
        if(!guarded){
          setActionError("تعذر إثبات حالة ونسخة اليوم الحالية. أعد الاتصال قبل حفظ اختيار جديد؛ لم نرسل طلبًا.");
          return false;
        }
        firstIntentCommand=guarded;
      }
      change.atomicAttempt={intent:createR386CommandIntent(firstIntentCommand),command:firstIntentCommand};
      change.atomicOwner=ownerRef.current;
      if(isFastCompletion(command))change.completionOwner=ownerRef.current;
    }
    const attempt=change.atomicAttempt;
    if(attempt&&(!change.atomicOwner||change.atomicOwner!==ownerRef.current||!attempt.intent.requestId||!attempt.intent.requiresAtomic||!supportsR386AtomicSave())){
      setActionError("تعذر التحقق من صاحب إيصال الحفظ. لم يُرسل الطلب.");return false;
    }
    if(!isNoorDurableOutboxCommand(attempt?.command)){
      // Sensitive and non-allow-listed commands deliberately stay on their
      // existing R386 path; they are never copied into the generic outbox.
      return runCommand(attempt?.command??command,true,attempt?.intent,reply=>{
        if(reply.kind!=="unavailable")delete change.atomicAttempt;
      });
    }
    const durableOwner=ownerRef.current;
    if(!attempt||!durableOwner){
      setActionError("تعذر حفظ التغيير بأمان: لم تتوفر هوية المالك أو نية R386 ثابتة. لم يُرسل الطلب.");
      return false;
    }
    const generation=receiptOwnerGeneration.current;
    const current=()=>isDurableOwnerCurrent(durableOwner,generation);
    if(!durableReady()||!current())return false;
    const entryId=attempt.intent.requestId!;
    durableWriteInFlight.current=true;
    try{
      try{
        // Write-ahead durability: persist the exact immutable request before
        // network dispatch. The request ID and body are never regenerated.
        const durableEntry=validateNoorDurableOutboxEntry(durableOwner,attempt.intent,attempt.command,entryId);
        await putNoorDurableOutboxEntry(durableEntry);
        if(!current())return false;
        publishDurableEntries([...durableEntriesRef.current.filter(item=>item.entryId!==entryId),durableEntry].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)));
      }catch{
        if(current())setActionError("تعذر حفظ التغيير محليًا بشكل آمن. لم نرسله إلى الخادم؛ تحقق من مساحة التخزين ثم أعد المحاولة.");
        return false;
      }
      let rejectedFirstCompletion=false;
      const ok=await runCommand(attempt.command,true,attempt.intent,reply=>{
        if(isFastCompletion(attempt.command)){
          // These statuses reject this attempt only. A prior ambiguous request
          // must retain the original ID/body, even after a later rejection.
          rejectedFirstCompletion=!wasAttempted&&(reply.kind==="conflict"||reply.rejectionStatus!==undefined);
          if(reply.kind==="success")delete change.atomicAttempt;
        }else if(attempt.command.type==="record-prayer-r331"){
          rejectedFirstCompletion=!wasAttempted&&reply.kind==="conflict";
          if(reply.kind==="success")delete change.atomicAttempt;
        }else if(reply.kind!=="unavailable")delete change.atomicAttempt;
      });
      if(rejectedFirstCompletion){
        // A definitive first-attempt rejection is not an uncertain commit.
        // Do not allow a replacement ID until the exact old local entry is gone.
        try{
          await deleteNoorDurableOutboxEntry(durableOwner,entryId);
          if(current())removeDurableEntry(entryId);
          delete change.atomicAttempt;change.receiptRejected=true;
          if(current())setActionError("رفض الخادم الحفظ. لم يُعَد إرسال الطلب؛ يمكنك المحاولة صراحةً.");
        }catch{if(current())setActionError("رفض الخادم الحفظ، لكن تعذر تنظيف السجل المحلي. بقي الطلب للمراجعة.");}
      }
      if(ok){
        try{
          await deleteNoorDurableOutboxEntry(durableOwner,entryId);
          if(current())removeDurableEntry(entryId);
        }
        catch{if(current())setActionError("تم تأكيد الحفظ على الخادم، لكن تعذر تنظيف سجل الحفظ المحلي. لا تنشئ تغييرًا جديدًا بدلًا منه.");}
      }
      return ok;
    }finally{
      durableWriteInFlight.current=false;
      if(resumeDeferred.current)queueMicrotask(()=>resumeKick.current(true));
    }
  };
  const drainFast=async()=>{
    if(accessBlocked.current||logoutInFlight.current||fastRunning.current||commandInFlight.current||durableWriteInFlight.current||!alive.current)return;fastRunning.current=true;
    try{while(fastQueue.current.length&&alive.current&&!accessBlocked.current&&!logoutInFlight.current){
      const change=fastQueue.current[0]!;let ok=false;
      const durableGeneration=queuedDurableGenerations.current.get(change);
      const sameQueuedOwner=()=>durableGeneration===undefined||durableGeneration===receiptOwnerGeneration.current;
      try{
        if(!sameQueuedOwner())throw Error("OUTBOX_OWNER_CHANGED");
        if(change.beforeSave){
          await change.beforeSave();
          // Completed callback must not be repeated during later review.
          delete change.beforeSave;
          if(accessBlocked.current||logoutInFlight.current)break;
          if(!sameQueuedOwner())throw Error("OUTBOX_OWNER_CHANGED");
        }
        if(change.atomicAttempt){
          ok=await dispatchFast(change,change.atomicAttempt.command);
        }else if(change.command.type==="adjust-beverage-serving"&&change.command.executionId.startsWith("pending:")){
          const command=confirmedBeverageCommand(change,change.command);
          if(command)ok=supportsR386AtomicSave()?await dispatchFast(change,command):await runCommand(command,true);
        }else if(supportsR386AtomicSave())ok=await dispatchFast(change,change.command);
        else ok=await runCommand(change.command,true);
      }catch{ok=false;}
      // Keep remaining commands and uncertain IDs for owner-bound review.
      if(accessBlocked.current||logoutInFlight.current||!alive.current)break;
      fastQueue.current.shift();
      if(!sameQueuedOwner()){
        setFastChanges([...fastQueue.current]);
        continue;
      }
      if(!ok&&change.command.type==='edit-activity-note'){const failed=change.command;fastQueue.current=fastQueue.current.filter(c=>c.command.type!=='edit-activity-note'||c.command.entryId!==failed.entryId);}
      let latestFailedCompletion:FastChange|undefined;
      if(!ok&&isFastCompletion(change.command)){
        const next=fastQueue.current.filter(c=>c.executionId===change.executionId&&isFastCompletion(c.command)).at(-1);
        if(next&&isFastCompletion(next.command)&&sameCompletionTarget(change.command,next.command)){
          latestFailedCompletion=change.command.type==="correct-historical-execution"&&!change.atomicAttempt?next:{...next,completionPredecessor:change,completionOwner:change.completionOwner??ownerRef.current};
        }
        // Do not dispatch dependent mutations against an uncertain predecessor.
        fastQueue.current=fastQueue.current.filter(c=>c.executionId!==change.executionId||!isFastCompletion(c.command));
      }
      const dependent=!ok&&change.command.type==="adjust-beverage-serving"
        ?fastQueue.current.filter(item=>item.command.type==="adjust-beverage-serving"&&
          (matchesBeverageDefinition(item.definitionId,change.definitionId)||matchesBeverageDefinition(change.definitionId,item.definitionId)))
        :!ok&&change.command.type==="finance"
          ?fastQueue.current.filter(item=>item.command.type==="finance")
          :[];
      // Re-evaluate dependent debits or corrections after an earlier failure.
      // A correction after a failed cup could remove a different serving.
      if(dependent.length)fastQueue.current=fastQueue.current.filter(item=>!dependent.includes(item));
      setFastChanges([...fastQueue.current]);
      const newerChoice=isFastCompletion(change.command)&&fastQueue.current.some(c=>c.executionId===change.executionId&&isFastCompletion(c.command));
      if(ok)setFailedChanges(previous=>previous.filter(c=>fastFailureKey(c)!==fastFailureKey(change)));
      if(!ok&&!newerChoice)setFailedChanges(previous=>[...previous.filter(c=>fastFailureKey(c)!==fastFailureKey(change)),latestFailedCompletion??change,...dependent]);
    
    }}
    finally{fastRunning.current=false;if(resumeDeferred.current)resumeKick.current(true);completionKick.current();recoveryWake.current();}
  };
  const hasUnresolvedFastReceipt=(change:FastChange):boolean=>failedChanges.some(item=>item!==change&&fastFailureKey(item)===fastFailureKey(change)&&!!item.atomicAttempt);
  const appendFastChange=(change:FastChange)=>{
    if(isNoorDurableOutboxCommand(change.command))queuedDurableGenerations.current.set(change,receiptOwnerGeneration.current);
    fastQueue.current.push(change);
  };
  const queueChange=(change:FastChange):boolean=>{
    if(accessBlocked.current||logoutInFlight.current)return false;
    if(!canQueueDurable(change.command))return false;
    if(hasUnresolvedFastReceipt(change)){
      setActionError("يوجد طلب سابق لم يتأكد حفظه. أعد محاولة الطلب السابق أولًا.");return false;
    }
    if(fastQueue.current.some(item=>fastFailureKey(item)===fastFailureKey(change)))return false;
    appendFastChange(change);
    setFailedChanges(previous=>previous.filter(c=>fastFailureKey(c)!==fastFailureKey(change)));
    flushSync(()=>setFastChanges([...fastQueue.current]));
    void drainFast();
    return true;
  };

  const verifyPrayerReceipt=async(entry:NoorDurableOutboxEntry)=>{
    const owner=ownerRef.current,generation=receiptOwnerGeneration.current;
    if(!owner||entry.ownerId!==owner||!prayerFromOutbox(entry)||!recoveryIdle())return;
    const current=()=>isDurableOwnerCurrent(owner,generation)&&durableEntriesRef.current.some(item=>
      item.ownerId===owner&&item.entryId===entry.entryId&&item.body===entry.body);
    if(!current())return;
    receiptInspectingRef.current=entry.entryId;
    setReceiptInspecting(entry.entryId);
    try{
      const outcome=await inspectR386CommandReceipt({requestId:entry.requestId,body:entry.body,requiresAtomic:true},fetch,2500);
      if(!current())return;
      if(outcome==="session-required"||outcome==="forbidden"){blockAccess(outcome);return;}
      if(outcome!=="acknowledged"){
        setActionError("لم يتأكد إيصال الصلاة. بقي الاختيار محفوظًا محليًا دون إعادة إرسال.");
        return;
      }
      invalidateNoorPersonalReads();
      if(!await refresh()||!current())return;
      await deleteNoorDurableOutboxEntry(owner,entry.entryId,undefined,{body:entry.body,isCurrent:current});
      if(!current())return;
      removeDurableEntry(entry.entryId);
      setFailedChanges(changes=>changes.filter(change=>change.atomicAttempt?.intent.requestId!==entry.requestId));
      setActionError(null);
    }catch{
      if(current())setActionError("تعذر التحقق من إيصال الصلاة. بقي الاختيار محفوظًا محليًا.");
    }finally{
      receiptInspectingRef.current=null;
      if(alive.current){setReceiptInspecting(null);completionKick.current();recoveryWake.current();}
    }
  };

  const retryFailedCompletion=(change:FastChange):void=>{
    const predecessor=change.completionPredecessor;
    if(!predecessor||change.command.type!=="set-execution-completed"||receiptBatchTargets.current.has(change.executionId))return;
    const execution=[...(baseView?.tasks??[]),...(baseView?.habits??[])].find(e=>e.id===change.executionId);
    if(accessBlocked.current||logoutInFlight.current||change.completionOwner!==ownerRef.current||!execution||execution.status==="Suppressed"||execution.status==="Cancelled"||fastQueue.current.some(c=>fastFailureKey(c)===fastFailureKey(change))){
      setActionError("تعذر التحقق من التغيير السابق. أعد الاتصال قبل المحاولة.");return;
    }
    if(!canQueueDurable(change.command))return;
    const prior=predecessor.atomicAttempt;
    if(prior&&(!prior.intent.requestId||!prior.intent.requiresAtomic||!supportsR386AtomicSave()||!ownerRef.current)){
      setActionError("تعذر التحقق من إيصال الحفظ السابق. لم يُرسل أي تغيير جديد.");return;
    }
    const {completionPredecessor:_,completionOwner:__,...latest}=change;
    // Explicit retry only. Preserve original atomic request ID and body; a
    // legacy absolute retry sends only the latest user choice, never the old one.
    if(prior)appendFastChange(predecessor);
    if(!prior||predecessor.command.type!=="set-execution-completed"||predecessor.command.completed!==change.command.completed||latest.beforeSave)appendFastChange(latest);
    setFailedChanges(previous=>previous.filter(c=>fastFailureKey(c)!==fastFailureKey(change)));
    flushSync(()=>setFastChanges([...fastQueue.current]));void drainFast();
  };
  // Explicit receipt verification never sends a write or an unsubmitted successor.
  const verifyCompletionReceipt=async(change:FastChange, persisted=false)=>{
    const owner=ownerRef.current,previous=change.completionPredecessor??change,attempt=previous.atomicAttempt;
    if((change.completionPredecessor&&change.completionOwner!==owner)||!isFastCompletion(change.command)||!attempt||!isFastCompletion(attempt.command)||!sameCompletionTarget(change.command,attempt.command)||!attempt.intent.requestId||!owner||previous.atomicOwner!==owner||!supportsR386AtomicSave()||receiptInspectingRef.current||accessBlocked.current||logoutInFlight.current||commandInFlight.current||durableWriteInFlight.current||fastRunning.current||orderRunning.current||fastQueue.current.length||orderQueue.current.length||resumeRefreshRef.current.pending||prayerRefreshRef.current.pending)return;
    const requestId=attempt.intent.requestId,entry=durableEntries.find(item=>item.ownerId===owner&&item.entryId===requestId&&item.requestId===requestId&&item.body===attempt.intent.body);
    if(!entry)return;
    const candidate:ReceiptBatchCandidate={owner,intent:attempt.intent,command:attempt.command,entry,...(change.completionPredecessor?{latest:change.command,latestHasBeforeSave:!!change.beforeSave}:{})};
    if(!eligibleReceipt(candidate,owner))return;
    const generation=receiptOwnerGeneration.current,epoch=++refreshEpoch.current;
    receiptInspectingRef.current=change.executionId;setReceiptInspecting(change.executionId);
    const sameMount=()=>alive.current&&!accessBlocked.current&&!logoutInFlight.current&&ownerRef.current===owner&&receiptOwnerGeneration.current===generation;
    const current=()=>sameMount()&&refreshEpoch.current===epoch&&(persisted?durableEntriesRef.current.some(item=>item.ownerId===owner&&item.entryId===entry.entryId&&item.body===entry.body):failedChangesRef.current.includes(change))&&previous.atomicAttempt===attempt;
    // An explicit receipt read must enforce the same session fence as resume.
    // The encrypted entry remains intact; no replay or projection is applied.
    const fenceReceiptAccess=(kind:AccessBlockKind)=>{
      if(current())blockAccess(kind);
    };
    try{
      const checked=await inspectR386CommandReceipt(attempt.intent);
      if(!current())return;
      if(checked==="session-required"||checked==="forbidden"){fenceReceiptAccess(checked);return;}
      if(checked!=="acknowledged"){setActionError("لم يتأكد إيصال الحفظ. بقي الطلب محفوظًا؛ لم تُرسل عملية حفظ جديدة.");return;}
      // Fresh owner-scoped projection AFTER the receipt, not a cached snapshot.
      invalidateNoorPersonalReads();
      const read=await fetchNoorPersonalResumeToday(owner,new AbortController().signal);
      if(!current())return;
      if(read.kind==="session-required"||read.kind==="forbidden"||read.kind==="owner-mismatch"||read.kind==="setup-required"){fenceReceiptAccess(read.kind);return;}
      if(read.kind!=="ready"||!isRecord(read.snapshot.workspace)||!isRecord(read.snapshot.workspace.finance)||read.snapshot.workspace.finance.userId!==owner){setActionError("تأكد إيصال الحفظ، لكن تعذر تحديث العرض بأمان. لم يُحذف الطلب.");return;}
      const confirmedView=buildViewModel(read.snapshot),confirmedWorkspace=buildWorkspaceViewModel(read.snapshot.workspace);
      const historical=confirmedView&&confirmedWorkspace&&candidate.command.type==="correct-historical-execution"?historicalCompletionProjection(candidate.command,confirmedView.localDate,[...confirmedView.tasks,...confirmedView.habits],confirmedWorkspace.statistics.rows):undefined;
      const execution=candidate.command.type==="correct-historical-execution"?historical:confirmedView&&[...confirmedView.tasks,...confirmedView.habits].find(item=>item.id===change.executionId);
      const disposition=receiptDisposition({candidate,outcome:"acknowledged"},execution?.status,current(),execution?.kind,historical?.localDate);
      if(!confirmedView||!confirmedWorkspace||disposition==="retain"){setActionError("تأكد إيصال الحفظ، لكن العرض الحالي لم يتطابق معه. بقي الطلب للمراجعة.");return;}
      materializedBeverages.current={view:confirmedView,workspace:confirmedWorkspace};
      setResult({kind:"success",today:read.snapshot});setWorkspaceResult({kind:"success",workspace:read.snapshot.workspace});
      // Delete only this exact owner/request after receipt and compatible projection.
      if(!await settleDurableReceipt(owner,entry.entryId,entry.body,current))return;
      completionRequested.current=true;
      if(sameMount()){
        // An independent write may advance refreshEpoch during IDB deletion.
        // The verified original entry is already gone: settle only its own notice,
        // never overwrite the newer projection or an unrelated action error.
        removeDurableEntry(entry.entryId);
        setFailedChanges(entries=>sameMount()?entries.flatMap(item=>{
          if(item!==change)return [item];
          if(disposition==="clear-confirmed")return [];
          const {completionPredecessor:_,atomicAttempt:__,atomicOwner:___,...latest}=item;
          return [{...latest,completionOwner:owner,receiptPredecessorConfirmed:true}];
        }):entries);
        if(current())setActionError(disposition==="clear-confirmed"?null:"تأكد الحفظ السابق. آخر اختيار لم يُرسل بعد.");
      }
    }catch{if(current())setActionError("تعذر إكمال التحقق بأمان. لا تُكرر عملية الحفظ.");}
    finally{receiptInspectingRef.current=null;if(alive.current){setReceiptInspecting(null);completionKick.current();recoveryWake.current();}}
  };
  // One controller per authenticated generation; only drain holds the write
  // barrier. Local acceptance remains independent of network latency.
  const queueControllerFor=(owner:string,generation:number)=>{
    if(completionController.current?.generation===generation)return completionController.current.controller;
    const current=()=>isDurableOwnerCurrent(owner,generation);
    let rawSnapshot:UnknownRecord|null=null;
    const install=(snapshot:UnknownRecord):CanonicalProjection|undefined=>{
      if(!current()||!isRecord(snapshot.personalDay)||snapshot.personalDay.userId!==owner)return undefined;
      const v=buildViewModel(snapshot),w=buildWorkspaceViewModel(snapshot.workspace),projection=makeCompletionProjection(owner,v,w);
      if(!projection||!v||!w)return undefined;
      rawSnapshot=snapshot;trustedTodayRef.current=snapshot;completionProjection.current=projection;
      materializedBeverages.current={view:v,workspace:w};
      setResult({kind:"success",today:snapshot});setWorkspaceResult({kind:"success",workspace:snapshot.workspace});setConnectionWarning(false);
      return projection;
    };
    const fence=(kind:AccessBlockKind)=>{
      if(current())blockAccess(kind);
    };
    const read=async():Promise<CanonicalProjection|undefined>=>{
      if(!current()||!completionBarrier.current||navigator.onLine===false)return undefined;
      invalidateNoorPersonalReads();
      const reply=await fetchNoorPersonalResumeToday(owner,new AbortController().signal);
      if(!current())return undefined;
      if(reply.kind==="session-required"||reply.kind==="forbidden"||reply.kind==="owner-mismatch"||reply.kind==="setup-required"){fence(reply.kind);return undefined;}
      return reply.kind==="ready"?install(reply.snapshot):undefined;
    };
    const controller=createNoorCompletionQueueController({
      ownerId:owner,isCurrent:current,isOnline:()=>navigator.onLine!==false,
      currentProjection:()=>completionProjection.current,freshProjection:read,
      makeIntent:command=>createR386CommandIntent(command),
      guardDaily:command=>guardCompletionIntent(rawSnapshot,owner,command),
      dispatch:async intent=>{
        if(!current()||!completionBarrier.current||navigator.onLine===false)return {kind:"unconfirmed"};
        // Exact claimed ID/body, no legacy persistence or regenerated intent.
        const reply=await sendR386CommandIntent(intent,fetch,75000);
        if(!current())return {kind:"unconfirmed"};
        if(reply.rejectionStatus===401||reply.rejectionStatus===403){
          const kind=reply.rejectionStatus===401?"session-required":"forbidden";
          fence(kind);return {kind};
        }
        if(intent.requestId)localCompletionOutcomes.current.set(intent.requestId,reply.kind==="success"?"acknowledged":reply.kind==="conflict"?"conflict":reply.rejectionStatus!==undefined?"rejected":"unknown");
        if(reply.kind!=="success"){
          if(reply.kind==="conflict"){rawSnapshot=null;trustedTodayRef.current=null;}
          return {kind:reply.kind==="conflict"?"conflict":reply.rejectionStatus!==undefined?"rejected":"unconfirmed"};
        }
        const executions=executionItems(reply.executions);
        const rows=reply.executions;
        if(rawSnapshot&&isRecord(rawSnapshot.personalDay)&&reply.personalDayId===rawSnapshot.personalDay.id&&
          executions&&reply.workspace&&!reply.materializationRequired&&Array.isArray(rows)&&
          rows.every(row=>isRecord(row)&&row.userId===owner&&row.personalDayId===reply.personalDayId&&
            Number.isSafeInteger(row.version)&&Number(row.version)>=0)){
          const projection=install({...rawSnapshot,
            tasks:rows.filter(e=>e.kind==="Task"),
            habits:rows.filter(e=>e.kind==="Habit"),workspace:reply.workspace});
          if(projection)return {kind:"acknowledged",projection,preflightNext:true};
        }
        // A 204/incomplete ACK must not delete the local entry without proof.
        const projection=await read();
        return projection?{kind:"acknowledged",projection}:{kind:"acknowledged"};
      },
    });
    completionController.current={generation,controller};return controller;
  };
  const drainCompletionQueue=async()=>{
    const owner=ownerRef.current,generation=receiptOwnerGeneration.current;
    if(recoverySuspended.current||document.visibilityState!=="visible"||!completionRequested.current||!owner||!durableReady()||!supportsR386AtomicSave()||!isDurableOwnerCurrent(owner,generation)||navigator.onLine===false||completionAccepting.current||completionBarrier.current||commandInFlight.current||durableWriteInFlight.current||fastRunning.current||orderRunning.current||fastQueue.current.length||orderQueue.current.length||resumeRefreshRef.current.pending||prayerRefreshRef.current.pending||receiptInspectingRef.current)return;
    completionRequested.current=false;
    const dueQueued=new Set(recoveryPolicy.current.plan(recoveryItems(owner),Date.now(),true).queued);
    if(!dueQueued.size)return;
    let release!:()=>void;
    completionBarrier.current=new Promise<void>(resolve=>{release=resolve;});
    durableWriteInFlight.current=true;++refreshEpoch.current;setCompletionDrainActive(true);
    let inspectAfter=false;
    try{
      const outcome=await queueControllerFor(owner,generation).drain(durableEntriesRef.current,dueQueued);
      if(isDurableOwnerCurrent(owner,generation)){
        const revision=durableRevision.current;
        const entries=await listNoorDurableOutboxEntries(owner);
        if(isDurableOwnerCurrent(owner,generation)){
          if(revision===durableRevision.current)publishDurableEntries(entries);
          else completionRequested.current=true;
          recoveryPolicy.current.record(recoveryItems(owner),"queued",outcome.attemptedQueuedIds,Date.now(),Boolean(navigator.onLine)&&document.visibilityState==="visible"&&outcome.kind!=="stale"&&outcome.kind!=="offline");
          inspectAfter=outcome.claimed>outcome.acknowledged+outcome.conflicts;
          if(outcome.conflicts)setActionError("رفض الخادم الحفظ بسبب تعارض. يمكنك المحاولة مجددًا بعد تحديث حالة التنفيذ.");
          if(outcome.kind==="storage-failed"){
            if(!outcome.attemptedQueuedIds.length)recoverySuspended.current=true;
            setActionError("تعذر إكمال الحفظ المحلي بأمان. بقيت الطلبات الموجودة للمراجعة.");
          }
        }
      }
    }catch{
      if(isDurableOwnerCurrent(owner,generation)){recoverySuspended.current=true;setActionError("تعذر تحديث سجل الحفظ المحلي. لم يُحذف أي طلب غير مؤكد.");}
    }finally{
      completionBarrier.current=null;durableWriteInFlight.current=false;release();
      if(alive.current){
        setCompletionDrainActive(false);
        queueMicrotask(()=>{
          if(!alive.current)return;
          void drainFast();void drainOrder();
          if(inspectAfter&&isDurableOwnerCurrent(owner,generation)){receiptBatchRequested.current=true;resumeKick.current(true);}
          else if(resumeDeferred.current)resumeKick.current(true);
          completionKick.current();recoveryWake.current();
        });
      }
    }
  };
  completionKick.current=()=>{void drainCompletionQueue();};
  const acceptCompletion=async(command:FastCompletion):Promise<boolean>=>{
    const owner=ownerRef.current,generation=receiptOwnerGeneration.current;
    if(!owner||!isDurableOwnerCurrent(owner,generation)||!durableReady())return false;
    if(fastQueue.current.some(c=>c.executionId===command.executionId)||failedChangesRef.current.some(c=>c.executionId===command.executionId)||
      (directReceiptRef.current&&isFastCompletion(directReceiptRef.current.command)&&directReceiptRef.current.command.executionId===command.executionId)){
      setActionError("يوجد طلب سابق لهذا التنفيذ يحتاج إلى التحقق أولًا.");return false;
    }
    const id=command.executionId,targets=completionAcceptingTargets.current;
    targets.set(id,(targets.get(id)??0)+1);completionAccepting.current++;
    try{
      const entry=await queueControllerFor(owner,generation).accept(command);
      if(!isDurableOwnerCurrent(owner,generation))return false;
      publishDurableEntries([...durableEntriesRef.current.filter(e=>e.entryId!==entry.entryId),entry]);
      completionRequested.current=true;
      return true;
    }catch{
      if(isDurableOwnerCurrent(owner,generation))setActionError("لم يتأكد حفظ هذا الاختيار محليًا. لم يُرسل طلب جديد.");
      return false;
    }finally{
      const count=targets.get(id)??0;if(count<=1)targets.delete(id);else targets.set(id,count-1);
      completionAccepting.current--;completionKick.current();recoveryWake.current();
    }
  };
  const fastCommand=async(command:NoorPersonalCommandInput,beforeSave?:()=>Promise<void>):Promise<boolean>=>{
    if(accessBlocked.current||logoutInFlight.current)return false;
    if(!canQueueDurable(command))return false;
    if(isFastCompletion(command)&&supportsR386AtomicSave()&&!beforeSave)return acceptCompletion(command);
    // A legacy callback cannot bypass the new same-execution chain.
    if("executionId" in command&&typeof command.executionId==="string"&&(completionAcceptingTargets.current.has(command.executionId)||durableEntriesRef.current.some(entry=>{
      if(!entry.queue||entry.ownerId!==ownerRef.current)return false;
      try{return JSON.parse(entry.body).executionId===command.executionId;}catch{return true;}
    }))){setActionError("يوجد تغيير منتظر لهذا التنفيذ. سيبقى محفوظًا محليًا حتى يتأكد الحفظ.");return false;}
    if(isFastCompletion(command)){
      if(receiptInspectingRef.current===command.executionId||receiptBatchTargets.current.has(command.executionId)){setActionError("انتظر انتهاء التحقق من إيصال الحفظ.");return false;}
      const unresolved=failedChangesRef.current.find(c=>c.executionId===command.executionId&&isFastCompletion(c.command)&&(c.completionPredecessor||c.atomicAttempt));
      if(unresolved){
        if(!isFastCompletion(unresolved.command)||!sameCompletionTarget(command,unresolved.command)){setActionError("يوجد حفظ سابق غير مؤكد لهذا التنفيذ. تحقق من إيصال الحفظ القديم أولًا.");return false;}
        // A lone uncertain atomic write needs the same receipt fence as a failed predecessor.
        const {atomicAttempt:_,beforeSave:__,completionPredecessor,completionOwner,...rest}=unresolved;
        const latest:FastChange={...rest,command,completionPredecessor:completionPredecessor??unresolved,
          completionOwner:completionOwner??null,...(beforeSave?{beforeSave}:{})};
        setFailedChanges(previous=>previous.map(c=>c===unresolved?latest:c));
        setActionError("تم تحديث آخر اختيار؛ اضغط إعادة المحاولة لتأكيد الحفظ السابق أولًا.");return false;
      }
      if(durableEntriesRef.current.some(entry=>
        persistedCompletionCandidate(entry,ownerRef.current??"")?.command.executionId===command.executionId&&
        !fastQueue.current.some(change=>change.atomicAttempt?.intent.requestId===entry.requestId))){
        setActionError("يوجد حفظ سابق غير مؤكد لهذا التنفيذ. تحقق من إيصال الحفظ القديم أولًا.");return false;
      }
    }
    if(command.type==="observe-notification"||command.type==="mark-notification-read")return runCommand(command,true);
    if(command.type==="edit-task-general-note"||command.type==="edit-task-session-note"){
      const definition=baseWorkspace?.definitions.find(item=>item.id===command.definitionId&&item.kind==="Task");
      if(!definition||command.note.length>10000)return false;
      if(command.type==="edit-task-general-note"){
        if(definition.revisionId!==command.expectedRevisionId||fastQueue.current.some(c=>c.definitionId===definition.id))return false;
      }else{
        const session=definition.sessionPlan?.sessions.find(item=>item.id===command.taskSessionId);
        if(!session||session.revision!==command.expectedRevision||fastQueue.current.some(c=>c.definitionId===definition.id&&(isDefinitionSave(c.command)||c.command.type==="edit-task-general-note"||("taskSessionId" in c.command&&c.command.taskSessionId===command.taskSessionId))))return false;
      }
      return queueChange({command,executionId:"",definitionId:definition.id,title:definition.title});
    }
    if(command.type==="finance"){
      const finance=activityWorkspace?.finance;
      if(!finance||!baseView)return false;
      const submittedAt=new Date().toISOString();
      try{applyFinanceOperation(finance,finance.userId,command.operation,submittedAt,baseView.timeZone);}
      catch{return false;}
      return queueChange({command,definitionId:"",executionId:"",title:"الحركة المالية",submittedAt});
    }
    if(command.type==="set-personal-profile"){
      if(!baseWorkspace||(baseWorkspace.profile?.updatedAt??null)!==command.expectedUpdatedAt||
        !command.displayName.trim())return false;
      return queueChange({command,definitionId:"",executionId:"",title:"الملف الشخصي",submittedAt:new Date().toISOString()});
    }
    if(command.type==="configure-reminder"){
      const definition=baseWorkspace?.definitions.find(item=>item.id===command.definitionId);
      const plan=command.plan===null?null:parseNoorReminderPlanR314(command.plan);
      if(!definition||definition.revisionId!==command.expectedRevisionId||definition.state!=="Active"||
        command.plan!==null&&!plan||fastQueue.current.some(change=>change.definitionId===definition.id))return false;
      return queueChange({command:{...command,plan},definitionId:definition.id,executionId:"",title:`تذكير ${definition.title}`});
    }
    if(isDefinitionSave(command)){
      if(!baseWorkspace)return false;
      const previous=command.type==="update-definition"?baseWorkspace.definitions.find(item=>item.id===command.definitionId):undefined;
      if(command.type==="update-definition"&&(!previous||previous.revisionId!==command.expectedRevisionId||
        fastQueue.current.some(change=>change.definitionId===previous.id)))return false;
      const savedCommand=command.type==="create-definition"&&!command.requestId
        ?{...command,requestId:globalThis.crypto.randomUUID()}:command;
      const definitionId=previous?.id??`pending:${savedCommand.type==="create-definition"?savedCommand.requestId:""}`;
      try{
        const definition=previewDefinition(command,definitionId,previous,new Date().toISOString());
        return queueChange({command:savedCommand,executionId:previous?"":definitionId,definitionId,title:command.title,definition});
      }catch{return false;}
    }
    if(command.type==="adjust-beverage-serving"){
      const localDate=view?.localDate;
      const execution=view?.habits.find(item=>item.id===command.executionId);
      const definition=execution&&activityWorkspace?.definitions.find(item=>item.id===execution.definitionId);
      if(!localDate||!execution||!definition?.beveragePlan)return false;
      const count=definition.activityLog.filter(event=>event.executionId===execution.id).reduce((total,event)=>total+event.amount,0);
      if(count+command.delta<0||count+command.delta>60)return false;
      const entry:ActivityEntry={id:command.entryId,executionId:execution.id,localDate,
        at:new Date().toISOString(),amount:command.delta,note:"",endReason:null,
        ...(command.beverageTime?{beverageTime:command.beverageTime}:{})};
      return queueChange({command,executionId:execution.id,definitionId:definition.id,title:definition.title,entry});
    }
    if(command.type==="record-prayer-r331"){
      if(durableEntriesRef.current.some(entry=>{
        if(entry.ownerId!==ownerRef.current)return false;
        const prayer=prayerFromOutbox(entry);
        return prayer?.localDate===command.localDate&&prayer.key===command.key;
      })){
        setActionError("تحقق من إيصال تسجيل الصلاة السابق قبل إرسال اختيار جديد.");
        return false;
      }
      const currentDate=baseView?.localDate;
      if(!currentDate||!validStatisticDate(command.localDate)||command.localDate>currentDate||
        fastQueue.current.some(({command:c})=>c.type==="record-prayer-r331"&&c.localDate===command.localDate&&c.key===command.key))return false;
      const historical=command.localDate<currentDate;
      const prayer=baseView.prayerTimes.find(row=>row.key===command.key);
      const execution=historical
        ?baseWorkspace?.statistics.rows.find(row=>row.date===command.localDate&&row.kind==="Habit"&&row.id===command.habitExecutionId)
        :baseView.habits.find(item=>item.id===command.habitExecutionId);
      if(historical?!execution:!prayer||!(Date.parse(prayer.at)<=Date.now())||!!command.habitExecutionId&&!execution)return false;
      const previous=baseWorkspace?.prayerHistoryR331.find(day=>day.date===command.localDate)?.records.find(row=>row.key===command.key);
      if((previous?.recordedAt??null)!==command.expectedRecordedAt)return false;
      return queueChange({command,executionId:execution?.id??"",definitionId:execution?.definitionId??"",title:prayer?.label??execution?.title??"",
        prayerAt:previous?.mode===command.mode&&previous.timing===command.timing&&(command.lateGroupExcuse===undefined||previous.lateGroupExcuse===command.lateGroupExcuse)?previous.recordedAt:new Date().toISOString()});
    }
    if(command.type==="recover-historical-execution"||command.type==="recover-task-session-r331"){
      const date=baseView?.localDate,performed=command.performedOn;
      const row=baseWorkspace?.statistics.rows.find(item=>item.id===command.executionId&&item.date===command.localDate);
      if(!date||!performed||!row||performed>date||!canRecoverDueDate(row.date,date)||recoveryCreditR367(row.date,performed)<=0||
        !["Missed","Pending","Planned","InProgress"].includes(row.status))return false;
      const definition=activityWorkspace?.definitions.find(item=>item.id===row.definitionId);
      if(!definition)return false;
      const change={command,executionId:row.id,definitionId:row.definitionId,title:row.title};
      if(command.type==="recover-historical-execution"){
        if(row.status!==command.expectedStatus||definition.sessionPlan)return false;
        return queueChange(change);
      }
      const plan=definition.sessionPlan;
      const session=plan?.sessions.find(item=>item.id===command.taskSessionId);
      if(!plan||!session||!taskSessionRecoveryDueR288(session.scheduledDate,definition.oneTimeDate??null,row.date)||sessionFinishedR254(session,definition.activityLog)||
        fastQueue.current.some(({command:c})=>c.type==="recover-task-session-r331"&&c.executionId===row.id&&c.taskSessionId===session.id))return false;
      const factor=recoveryCreditR367(row.date,performed),manual=session.target===null;
      const entry:ActivityEntry={id:command.entryId,executionId:row.id,taskSessionId:session.id,localDate:row.date,
        performedOnR331:performed,achievementDateR367:performed,at:new Date().toISOString(),
        amount:command.amount,note:command.note.trim(),endReason:null,sessionAchievementShare:sessionAchievementShare(session,command.amount)*factor,
        sessionDayCredit:sessionEventCredit(definition.measurement,plan,session,command.amount,manual)*factor};
      return queueChange({...change,title:session.title,entry});
    }
    if(isSessionSave(command)){
      const execution=baseView?.tasks.find(item=>item.id===command.executionId);
      const definition=activityWorkspace?.definitions.find(item=>item.id===execution?.definitionId);
      const plan=definition?.sessionPlan;
      const session=plan?.sessions.find(item=>item.id===command.taskSessionId);
      const localDate=baseView?.localDate;
      if(!execution||!definition||!plan||!session||!localDate||
        session.scheduledDate&&session.scheduledDate!==localDate||
        sessionFinishedR254(session,definition.activityLog)||
        fastQueue.current.some(({command:c})=>isSessionSave(c)&&c.executionId===execution.id&&c.taskSessionId===session.id))return false;
      const manual=command.type==="complete-task-session";
      const amount=manual?0:command.amount;
      const entry:ActivityEntry={id:command.entryId,executionId:execution.id,taskSessionId:session.id,localDate,
        at:new Date().toISOString(),amount,note:manual?"":command.note,endReason:null,
        sessionAchievementShare:sessionAchievementShare(session,amount),
        sessionDayCredit:sessionEventCredit(definition.measurement,plan,session,amount,manual)};
      return queueChange({command,executionId:execution.id,definitionId:definition.id,title:session.title,entry});
    }
    if(command.type!=='set-execution-completed'&&command.type!=='record-activity'&&command.type!=='edit-activity-note'&&command.type!=='correct-historical-execution'&&command.type!=='record-historical-progress')return runCommand(command);
    const isHistory=command.type==='correct-historical-execution'||command.type==='record-historical-progress';
    if(isHistory&&(!validStatisticDate(command.localDate)||!baseView?.localDate||command.localDate>=baseView.localDate))return false;
    if(fastQueue.current.some(c=>c.executionId===command.executionId&&(
      (command.type==='record-activity'&&(command.amount>0||command.endReason!==null))||(c.command.type==='record-activity'&&(c.command.amount>0||c.command.endReason!==null))||
      (command.type==='record-historical-progress'&&command.amount>0)||(c.command.type==='record-historical-progress'&&c.command.amount>0)
    )))return false;
    const execution=isHistory
      ?baseWorkspace?.statistics.rows.find(row=>row.id===command.executionId&&row.date===command.localDate)
      :[...(baseView?.tasks??[]),...(baseView?.habits??[])].find(e=>e.id===command.executionId);
    const definition=command.type==='edit-activity-note'?baseWorkspace?.definitions.find(d=>d.activityLog.some(e=>e.id===command.entryId&&e.executionId===command.executionId)):baseWorkspace?.definitions.find(d=>d.id===execution?.definitionId);
    if(command.type==='edit-activity-note'){if(!definition||fastQueue.current.some(c=>c.definitionId===definition.id))return false;}else if(!execution)return false;
    if(command.type==="record-historical-progress"&&command.performedOn){
      const date=baseView?.localDate,row=baseWorkspace?.statistics.rows.find(x=>x.id===command.executionId&&x.date===command.localDate),d=activityWorkspace?.definitions.find(x=>x.id===row?.definitionId);
      if(!date||!row||!d?.measurement||d.state!=="Active"||d.kind!=="Task"||d.sessionPlan||["event","appointment"].includes(d.countdownPlan?.kind??"task")||!["Missed","Pending","Planned","InProgress"].includes(row.status)||!canRecoverDueDate(row.date,date)||command.performedOn>date||recoveryCreditR367(row.date,command.performedOn)<=0||!Number.isFinite(command.amount)||command.amount<=0||command.amount>measuredRecoveryRemainingR288(d.activityLog,row.id,d.measurement.target))return false;
      const entry:ActivityEntry={id:command.entryId,executionId:row.id,localDate:row.date,at:new Date().toISOString(),amount:command.amount,note:command.note.trim(),endReason:null,performedOnR331:command.performedOn,achievementDateR367:command.performedOn,taskRecoveryTargetR288:measuredRecoveryTargetR288(d.activityLog,row.id,d.measurement.target),taskRecoveryBaselineR288:row.measuredRecoveryBaselineR288??0};
      return queueChange({command,executionId:row.id,definitionId:d.id,title:d.title,entry});
    }
    let actualCommand:FastCommand=command;
    const active=fastRunning.current?fastQueue.current[0]:undefined;
    if(isFastCompletion(command)&&execution){
      const activeHere=active?.executionId===execution.id&&isFastCompletion(active.command)&&sameCompletionTarget(active.command,command)?active:undefined;
      if(fastQueue.current.some(c=>c.executionId===execution.id&&isFastCompletion(c.command)&&!sameCompletionTarget(c.command,command)))return false;
      const effective=activeHere&&isFastCompletion(activeHere.command)?activeHere.command.completed:execution.status==='Completed';
      // For a queued historical toggle, expect the status produced by the in-flight correction.
      if(command.type==='correct-historical-execution'){
        const expectedStatus=activeHere&&isFastCompletion(activeHere.command)
          ?activeHere.command.completed?'Completed':'Missed'
          :execution.status as typeof command.expectedStatus;
        actualCommand={...command,expectedStatus};
      }
      fastQueue.current=fastQueue.current.filter(c=>c===active||c.executionId!==execution.id||!isFastCompletion(c.command));
      if(command.completed!==effective||beforeSave){
        const change:FastChange={command:actualCommand,executionId:command.executionId,definitionId:definition?.id??execution.definitionId,title:definition?.title??execution.title,...(beforeSave?{beforeSave}:{})};
        appendFastChange(change);
      }
      setFailedChanges(previous=>previous.filter(c=>c.executionId!==execution.id||!isFastCompletion(c.command)));
    }else {
      const entry=command.type==='record-activity'||command.type==='record-historical-progress'
        ?{id:command.entryId,executionId:command.executionId,localDate:command.type==='record-historical-progress'?command.localDate:civilLocalDate(Date.now(),baseView!.timeZone),at:new Date().toISOString(),amount:command.amount,note:command.note,endReason:command.type==='record-activity'?command.endReason:null}
        :undefined;
      const change:FastChange={command:actualCommand,executionId:command.executionId,definitionId:definition?.id??execution!.definitionId,title:definition?.title??execution!.title,...(entry?{entry}:{})};
      if(hasUnresolvedFastReceipt(change)){
        setActionError("يوجد طلب سابق لم يتأكد حفظه. أعد محاولة الطلب السابق أولًا.");return false;
      }
      appendFastChange(change);
      if(command.type==='edit-activity-note')setFailedChanges(previous=>previous.filter(c=>c.command.type!=='edit-activity-note'||c.command.entryId!==command.entryId));
    }
    flushSync(()=>setFastChanges([...fastQueue.current]));void drainFast();return true;
  };

  // One finite recovery wake at a time; no interval or focus-triggered budget reset.
  const recoveryIdle=()=>!!ownerRef.current&&durableReady()&&supportsR386AtomicSave()&&alive.current&&!accessBlocked.current&&!logoutInFlight.current&&navigator.onLine!==false&&document.visibilityState==="visible"&&!completionAccepting.current&&!completionBarrier.current&&!commandInFlight.current&&!durableWriteInFlight.current&&!fastRunning.current&&!orderRunning.current&&!fastQueue.current.length&&!orderQueue.current.length&&!resumeRefreshRef.current.pending&&!prayerRefreshRef.current.pending&&!receiptInspectingRef.current;
  recoveryWake.current=()=>{if(alive.current)setRecoveryPulse(n=>n+1);};
  useEffect(()=>{
    const owner=durableOwnerId;
    const idle=!!owner&&recoveryIdle();
    const items=owner?recoveryItems(owner):[];
    const plan=recoveryPolicy.current.plan(items,Date.now(),idle);
    const next={owner:owner??null,ids:plan.exhausted,open:plan.showNotice&&!recoverySuspended.current};
    setRecoveryDisplay(prev=>prev.owner===next.owner&&prev.open===next.open&&prev.ids.join("|")===next.ids.join("|")?prev:next);
    if(!owner||!idle||recoverySuspended.current)return;
    if(plan.receipts.length){receiptBatchRequested.current=true;resumeKick.current(true);return;}
    if(plan.queued.length){completionRequested.current=true;completionKick.current();return;}
    if(plan.nextAt!==null){
      const timer=window.setTimeout(()=>recoveryWake.current(),Math.max(1,plan.nextAt-Date.now()));
      return ()=>window.clearTimeout(timer);
    }
  },[durableOwnerId,loadedDurableEntries,completionDrainActive,reconnecting,receiptInspecting,busy,fastChanges,orderChanges,failedChanges,recoveryPulse,hydrationFailure]);
  const dismissRecovery=()=>{
    if(recoveryDisplay.owner===ownerRef.current)recoveryPolicy.current.dismiss(recoveryDisplay.ids);
    setRecoveryDisplay(previous=>({...previous,open:false}));
  };
  useEffect(()=>{if(view&&workspace&&result?.kind==="success"&&!resumeAccessBlocked)finishPersonalEntry();},[view,workspace,result?.kind,resumeAccessBlocked]);
  const pendingReceiptControls=durableOwnerId?durableEntries.flatMap(entry=>{
    if(entry.queue?.state!=="possibly-dispatched")return [];
    const candidate=persistedCompletionCandidate(entry,durableOwnerId);
    if(!candidate)return [];
    const outcome=localCompletionOutcomes.current.get(entry.entryId);
    const label=outcome==="conflict"?"تعارض الحفظ":outcome==="rejected"?"رفض الخادم الحفظ":outcome==="acknowledged"?"تأكد الحفظ ويجري استرجاع العرض":"لم يتأكد الحفظ";
    return [<div className="np-failed-save" role="status" key={entry.entryId}><span>{label}</span>
      <button type="button" disabled={receiptInspecting!==null||completionDrainActive||syncing} onClick={()=>{
        if(!ownerRef.current || ownerRef.current!==candidate.owner)return;
        void verifyCompletionReceipt({command:candidate.command,executionId:candidate.command.executionId,
          definitionId:"",title:"",atomicOwner:candidate.owner,atomicAttempt:{command:candidate.command,intent:candidate.intent}},true);
      }}>تحقق من إيصال الحفظ</button>
    </div>];
  }):[];
  const legacyReceiptAvailable=durableOwnerId&&durableEntries.some(entry=>!entry.queue&&persistedCompletionCandidate(entry,durableOwnerId));
  const verifyLegacyReceipts=()=>{
    if(resumeRefreshRef.current.pending)return;
    receiptBatchRequested.current=true;
    resumeKick.current(true);
  };
  if(resumeAccessBlocked)return <section dir="rtl" className="np-page" data-testid="n7-access-blocked">
    <StatePage title="يلزم تسجيل الدخول" copy={resumeAccessBlocked.copy}/>
    {resumeAccessBlocked.kind==="session-required"&&onInitialSessionExpired?<button type="button" className="np-cc-button" onClick={onInitialSessionExpired}>تسجيل الدخول</button>:null}
  </section>;
  let content: ReactElement;
  if (!result) {
    content = <PersonalEntryLoading />;
  } else if (result.kind === "setup-required") {
    content = <NoorPersonalInitialSetupR321 onConfigured={()=>{void reconnect();}} />;
  } else if (result.kind === "unavailable" || !view) {
    content = <StatePage copy="تعذر الاتصال بالخدمة." title="نور غير متصل" onRetry={()=>{void reconnect();}} retrying={reconnecting} />;
  } else {
    const defaultStartDate = civilLocalDate(nowMs, view.timeZone);
    content = controlOpen
      ? <>{actionError ? <p className="np-action-error" role="alert">{actionError}</p> : null}<ControlCenter pendingDefinitionIds={fastChanges.filter(change=>change.definition).map(change=>change.definitionId)} key={controlNavRevision} onSectionChanged={(section)=>setNavSection(section==="settings"||section==="appearance"||section==="location"?"settings":section==="account"?"user":section==="reminders"?"bell":(controlCountdownCreate&&section==="Task")?"plus":"grid")} initialSection={controlInitialSection} initialCountdownCreate={controlCountdownCreate} orderingPending={orderChanges.length>0} appearance={appearance} onAppearance={chooseAppearance} timeZone={view.timeZone} timePreferences={timePreferences} onTimePreferences={chooseTimePreferences} onLocationCommit={commitAccountLocation} executions={[...view.tasks,...view.habits]} busy={busy} defaultStartDate={defaultStartDate} onLogout={()=>{void signOut();}} logoutPending={logoutPending} onReconnect={()=>{void reconnect();}} reconnecting={reconnecting} onCommand={controlCommand} workspace={workspace} /></>
      : <Dashboard actionError={actionError} confirmedPrayers={baseWorkspace?.prayerHistoryR331??[]} pendingPrayers={fastChanges.flatMap(({command})=>command.type==="record-prayer-r331"?[command]:[])} busy={busy&&!fastChanges.length&&!orderChanges.length} pendingIds={[...optimisticChanges.map(c=>c.executionId),...failedChanges.filter(c=>isFastCompletion(c.command)&&(c.atomicAttempt||c.completionPredecessor?.atomicAttempt)).map(c=>c.executionId)]} lockedIds={fastChanges.filter(c=>c.command.type==="create-definition"||c.command.type==='record-activity'&&(c.command.amount>0||c.command.endReason!==null)||c.command.type==='record-historical-progress'&&c.command.amount>0).map(c=>c.executionId)} nowMs={nowMs} timePreferences={timePreferences} onTimePreferencesChange={chooseTimePreferences} onCommand={fastCommand} onHistoryCommand={fastCommand} onOpenControl={() => {setControlInitialSection("tools");setControlCountdownCreate(false);setControlOpen(true);}} onOpenAccount={()=>{setControlInitialSection("account");setControlCountdownCreate(false);setNavSection("user");setControlNavRevision(r=>r+1);setControlOpen(true);}} onOpenSettings={()=>navigateR324("settings")} onOpenReminders={()=>navigateR324("bell")} onOpenPrayerWeights={()=>{setControlInitialSection("weights");setControlCountdownCreate(false);setControlNavRevision(r=>r+1);setNavSection("grid");setControlOpen(true);}} onAddCountdown={() => {setControlCountdownCreate(true);setControlOpen(true);setControlNavRevision(n=>n+1);setNavSection("plus");}} onReconnect={()=>{void reconnect();}} reconnecting={reconnecting} connectionWarning={connectionWarning} boundaryStale={staleBoundaryEpisode!==null&&staleBoundaryEpisode.generation===receiptOwnerGeneration.current&&!!durableOwnerId} view={view} workspace={workspace} />;
  }

  return <DefinitionDrafts.Provider value={durableOwnerId?definitionDrafts.current:null}><style>{PAGE_STYLES+TASK_SESSION_STYLES_R254+`.np-page .np-cc-inline-detail .nts-list-body{max-height:none;overflow-y:visible}
  .np-page .np-cc-header .np-cc-header-logo{box-sizing:border-box;width:60px;height:60px;flex:0 0 60px;display:grid;place-items:center;border-radius:50%;padding:3px;overflow:hidden;background:#fff;border:1px solid #dfceab;box-shadow:0 3px 12px rgba(37,60,70,.08)}
  .np-page .np-cc-header .np-cc-header-logo .np-platform-logo{display:block;width:100%;height:100%;object-fit:contain;object-position:center;border-radius:50%;margin:0}
  .np-page .np-cc-header-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-inline-start:auto}
  .np-page .np-topbar .np-top-actions{gap:7px}
  .np-page .np-topbar .np-refresh-icon-r296{width:42px;height:42px;border-radius:13px;box-shadow:none;color:var(--text)}
  .np-page .np-topbar .np-refresh-icon-r296 svg{width:20px;height:20px}
  .np-page .np-refresh-spin-r296{animation:np-r296-spin 1.1s linear infinite}
  @keyframes np-r296-spin{to{transform:rotate(360deg)}}

  .np-page .np-n2-save-recovery-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(420px,calc(100% - 32px));max-height:calc(100dvh - 40px);overflow:auto;padding:28px 24px 22px;border:1px solid var(--border);border-radius:24px;background:var(--panel);color:var(--text);text-align:center;box-shadow:0 22px 80px #0004;z-index:10000}
  .np-page .np-n2-save-recovery-dialog::backdrop{background:#102a4366;backdrop-filter:blur(3px)}
  .np-page .np-n2-save-recovery-close{position:absolute;top:12px;inset-inline-end:12px;width:36px;height:36px;border:1px solid var(--border);border-radius:50%;background:transparent;color:var(--text);font-size:24px;line-height:1;cursor:pointer}
  .np-page .np-n2-save-recovery-symbol{display:grid;place-items:center;margin:0 auto 12px;width:48px;height:48px;border-radius:50%;background:color-mix(in srgb,#b78a42 15%,var(--panel));color:var(--text);font-size:24px;font-weight:700}
  .np-page .np-n2-save-recovery-dialog h2{font-size:19px;margin:8px 0 12px;line-height:1.5}
  .np-page .np-n2-save-recovery-dialog p{font-size:14px;line-height:1.85;margin:0 0 12px}
  .np-page .np-n2-save-recovery-dialog .np-btn{width:100%;margin-top:8px}
  .np-page .np-n2-save-review-link{display:inline-flex;align-items:center;gap:6px;border:0;background:transparent;color:var(--text);text-decoration:underline;font-size:12px;padding:6px 8px;cursor:pointer}
  @media(prefers-reduced-motion:reduce){.np-page .np-refresh-spin-r296{animation:none}}
  @media(max-width:700px){.np-page .np-cc-header{flex-wrap:wrap}.np-page .np-cc-header .np-cc-header-logo{width:48px;height:48px;flex-basis:48px}.np-page .np-cc-header-actions{width:100%;justify-content:flex-start}.np-page .np-topbar .np-top-actions{gap:5px}.np-page .np-topbar .np-refresh-icon-r296{width:38px;height:38px}}
  `}</style><section className={`np-page${!result ? " np-page-entry-loading" : result.kind === "success" ? " np-page-entry-ready" : ""}`} data-appearance={appearance} data-design-version="r62-visible-layout-fix" dir="rtl"><div className="np-wrap"><div className="np-save-notices" data-save-feedback="classic-achievement-r95" data-outbox-readiness={durableReady()?"ready":hydration.current?.phase}>{pendingReceiptControls}{legacyReceiptAvailable?<button type="button" data-testid="n2-verify-persisted-receipts" disabled={syncing||receiptInspecting!==null||completionDrainActive} onClick={verifyLegacyReceipts}>تحقق من إيصالات الحفظ السابقة</button>:null}{handoffReview?.owner===durableOwnerId?<div className="np-failed-save" role="status" data-testid="n2-session-handoff-review">{handoffReview?.draftCount? <p>نصوص المسودات متاحة عند إعادة فتح المحرر نفسه في هذه الجلسة.</p>:null}{handoffReview?.held.length?<p>تغييرات سابقة معلّقة للمراجعة ({handoffReview.held.length}). لم تُرسل تلقائيًا بعد الدخول.</p>:null}</div>:null}{durableOwnerId&&supportsR386AtomicSave()&&hydrationFailure===receiptOwnerGeneration.current?<div className="np-failed-save" role="alert"><p>تعذر قراءة سجل الحفظ المحلي المشفر.</p><button type="button" data-testid="n2-retry-outbox-read" onClick={()=>hydrateDurableEntries(durableOwnerId)}>أعد قراءة سجل الحفظ المحلي</button></div>:null}{durableOwnerId&&recoverySuspended.current?<button type="button" className="np-n2-save-review-link" data-testid="n2-retry-local-recovery" disabled={busy||reconnecting||completionDrainActive} onClick={()=>hydrateDurableEntries(durableOwnerId)}>إعادة قراءة سجل الحفظ المحلي</button>:null}{reviewEntries.length>0?<button type="button" className="np-n2-save-review-link" data-testid="r410-durable-recovery-review" onClick={()=>{recoveryPolicy.current.review();recoveryWake.current();}}>مراجعة الحفظ ({reviewEntries.length})</button>:null}{reviewEntries.length>0&&recoveryDisplay.open&&!completionDrainActive&&!reconnecting&&!busy&&!durableWriteInFlight.current&&navigator.onLine!==false&&document.visibilityState==="visible"?<NoorSaveRecoveryNotice count={reviewEntries.length} onDismiss={dismissRecovery}/>:null}{directReceipt&&directReceipt.owner===durableOwnerId?<div className="np-failed-save" role="alert" data-testid="noor-direct-receipt"><span>لم يتأكد حفظ الطلب السابق. أعد المحاولة للتحقق من النتيجة دون تكرار العملية.</span><button type="button" disabled={directRetrying} onClick={()=>{void retryDirectSave();}}>إعادة محاولة الطلب</button><button type="button" disabled={directRetrying} onClick={()=>{if(!commandInFlight.current&&!durableWriteInFlight.current&&window.confirm("قد يكون الطلب قد حُفظ بالفعل. هل تريد تجاهل الطلب غير المؤكد؟"))rememberDirectReceipt(null);}}>تجاهل الطلب غير المؤكد</button></div>:null}{orderError?<p className="np-failed-save" role="alert">{orderError}</p>:null}{durableEntries.map(entry=>{
      const prayer=prayerFromOutbox(entry);
      if(!prayer||fastChanges.some(change=>change.atomicAttempt?.intent.requestId===entry.requestId))return null;
      return <div key={entry.entryId} className="np-failed-save" role="alert" data-testid="r318-prayer-receipt">
        <span>لم يتأكد حفظ تسجيل {(view?.prayerTimes.find(item=>item.key===prayer.key)?.label??"الصلاة")}. بقي الاختيار محفوظًا على هذا الجهاز.</span>
        <button type="button" disabled={!recoveryIdle()} onClick={()=>{void verifyPrayerReceipt(entry);}}>تحقق من إيصال الصلاة</button>
      </div>;
    })}{failedChanges.map((change,i)=>change.command.type==="record-prayer-r331"&&change.atomicAttempt?null:<div className="np-failed-save" role="alert" key={fastFailureKey(change)}><span>{change.receiptPredecessorConfirmed?`تأكد الحفظ السابق: ${change.title}. آخر اختيار لم يُرسل بعد.`:(change.receiptRejected||change.completionPredecessor?.receiptRejected)?`رفض الخادم الحفظ: ${change.title}. لم يُرسل طلب جديد تلقائيًا.`:`لم يتأكد الحفظ: ${change.title}. تم إرجاع العرض لآخر بيانات مؤكدة.`}</span>{change.completionPredecessor&&isFastCompletion(change.command)?<p data-testid="n3-latest-choice">آخر اختيار: {change.command.completed?"إتمام":"إلغاء الإتمام"}</p>:null}{change.command.type==='edit-activity-note'||change.command.type==='edit-task-general-note'||change.command.type==='edit-task-session-note'?<p>{change.command.note??'حذف الملاحظة'}</p>:null}{change.command.type==='record-activity'||change.command.type==='record-historical-progress'||change.command.type==='record-task-session-progress'||change.command.type==='recover-task-session-r331'?<p>{change.command.note}{change.command.amount>0?` · الكمية: ${change.command.amount}`:''}</p>:null}{isFastCompletion(change.command)&&(change.completionPredecessor?.atomicAttempt??change.atomicAttempt)?<button type="button" disabled={receiptInspecting!==null||fastChanges.length>0} onClick={()=>{void verifyCompletionReceipt(change);}}>{receiptInspecting===change.executionId?"جارٍ التحقق…":"تحقق من إيصال الحفظ"}</button>:null}<button type="button" disabled={receiptInspecting===change.executionId||fastChanges.some(c=>fastFailureKey(c)===fastFailureKey(change))} onClick={()=>{if(receiptBatchTargets.current.has(change.executionId)||receiptInspectingRef.current===change.executionId)return;if(change.receiptPredecessorConfirmed&&change.completionOwner!==ownerRef.current){setActionError("تعذر التحقق من مالك الاختيار الأخير.");return;}if(change.command.type==="correct-historical-execution"&&(change.completionPredecessor?.atomicAttempt??change.atomicAttempt)){void verifyCompletionReceipt(change);return;}if(change.completionPredecessor){retryFailedCompletion(change);return;}setFailedChanges(previous=>previous.filter((_,j)=>j!==i));void Promise.resolve(change.atomicAttempt||change.command.type==="adjust-beverage-serving"?queueChange(change):fastCommand(change.command,change.beforeSave)).then(ok=>{if(!ok)setFailedChanges(previous=>previous.some(item=>fastFailureKey(item)===fastFailureKey(change))?previous:[...previous,change]);});}}>إعادة المحاولة</button>{isFastCompletion(change.command)&&(change.atomicAttempt||change.completionPredecessor?.atomicAttempt)?null:<button type="button" disabled={receiptInspecting===change.executionId} onClick={()=>setFailedChanges(previous=>previous.filter((_,j)=>j!==i))}>تجاهل التغيير غير المحفوظ</button>}</div>)}</div>{content}</div>{result?.kind==="success"&&view?<nav className="np-r323-bottom-nav np-r324-bottom-nav" data-testid="r324-persistent-navigation" aria-label="التنقل الرئيسي">{([["home","الرئيسية"],["habits","العادات"],["plus","إضافة سريعة"],["tasks","المهام"],["grid","الأدوات"]] as const).map(([target,label])=><button key={target} type="button" data-testid={`r324-nav-${target}`} aria-label={target==="grid"?"فتح مركز التحكم":undefined} aria-current={(quickAddOpen?"plus":controlOpen?(navSection):navSection==="habits"||navSection==="tasks"?navSection:"home")===target?"page":undefined} className={target==="plus"?"np-r323-nav-add":undefined} disabled={busy||logoutPending} onClick={()=>navigateR324(target)}><NoorR323Icon name={target==="habits"?"leaf":target==="tasks"?"check":target}/><span>{label}</span></button>)}</nav>:null}{quickAddOpen&&view?<QuickAddDialog busy={busy} appearance={appearance} categories={workspace?.categories??COMMON_CATEGORIES}
  date={civilLocalDate(nowMs,view.timeZone)} onSave={fastCommand} onClose={()=>setQuickAddOpen(false)}/>:null}</section></DefinitionDrafts.Provider>;
}

