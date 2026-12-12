/** N2: generate a conditional command from an authenticated, server-confirmed Today snapshot.
 * Never call this for previously serialized pending intents or stored outbox entries.
 * An optimistic UI card, statistics row, or guessed next version is not an authority.
 */
export type CompletionStatus =
  | 'Planned' | 'InProgress' | 'Pending' | 'Completed' | 'Deferred'
  | 'Cancelled' | 'Skipped' | 'Missed' | 'Suppressed';
export type CompletionChoice = Readonly<{
  type:'set-execution-completed';executionId:string;completed:boolean;
}>;
export type ConditionalCompletion = CompletionChoice & Readonly<{
  expectedStatus:CompletionStatus;
  expectedVersion:number;
  expectedPersonalDayId:string;
}>;
const knownStatuses:ReadonlySet<string> = new Set([
  'Planned','InProgress','Pending','Completed','Deferred',
  'Cancelled','Skipped','Missed','Suppressed',
]);
function record(value:unknown):value is Record<string,unknown>{
  return typeof value==='object'&&value!==null&&!Array.isArray(value);
}
function boundedId(value:unknown):value is string{
  return typeof value==='string'&&value.length>0&&value.length<=256;
}
export function isConditionalCompletion(value: unknown): value is ConditionalCompletion {
  return record(value) && value.type === 'set-execution-completed' &&
    Object.keys(value).sort().join(',') === 'completed,executionId,expectedPersonalDayId,expectedStatus,expectedVersion,type' &&
    boundedId(value.executionId) && typeof value.completed === 'boolean' &&
    boundedId(value.expectedPersonalDayId) && typeof value.expectedStatus === 'string' &&
    knownStatuses.has(value.expectedStatus) && Number.isSafeInteger(value.expectedVersion) &&
    Number(value.expectedVersion) >= 0;
}
/** Fail closed on absent, stale, foreign, or malformed canonical execution metadata. */
export function guardCompletionIntent(
  trustedToday:unknown, owner:string, choice:CompletionChoice,
):ConditionalCompletion|null{
  if(!boundedId(owner)||!boundedId(choice.executionId)||typeof choice.completed!=='boolean'||!record(trustedToday))return null;
  const day=trustedToday.personalDay;
  if(!record(day)||day.userId!==owner||!boundedId(day.id)||day.state!=='Open')return null;
  if(!Array.isArray(trustedToday.tasks)||!Array.isArray(trustedToday.habits))return null;
  const matches=[...trustedToday.tasks,...trustedToday.habits].filter(item=>record(item)&&item.id===choice.executionId);
  if(matches.length!==1||!record(matches[0]))return null;
  const item=matches[0];
  if(item.userId!==owner||item.personalDayId!==day.id||
     (item.kind!=='Task'&&item.kind!=='Habit')||
     typeof item.status!=='string'||!knownStatuses.has(item.status)||
     item.status==='Suppressed'||!Number.isSafeInteger(item.version)||Number(item.version)<0)return null;
  return Object.freeze({
    type:'set-execution-completed' as const,
    executionId:choice.executionId,
    completed:choice.completed,
    expectedStatus:item.status as CompletionStatus,
    expectedVersion:item.version as number,
    expectedPersonalDayId:day.id,
  });
}
