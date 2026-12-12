import assert from 'node:assert/strict';
import test from 'node:test';
import {
  InMemoryFoundationStore, PersonalCommandService, SequenceIdGenerator, parsePersonalCommand,
} from '../dist/index.js';
const now='2026-10-24T12:00:00.000Z';
const day={id:'day-1',userId:'user-1',state:'Open',version:1,
  boundary:{key:'personal-day:user-1:2026-10-24',localDate:'2026-10-24',
    startAt:'2026-10-24T01:37:00.000Z',endAt:'2026-10-25T01:37:00.000Z',
    calculatedFajrAt:'2026-10-24T01:37:00.000Z',nextCalculatedFajrAt:'2026-10-25T01:37:00.000Z',
    fajrAdjustmentMinutes:0,personalDayOffsetMinutes:0,locationRevisionId:'location-1',
    prayerPolicyRevisionId:'policy-1',timeZone:'Asia/Riyadh',calculationMethod:'UmmAlQura',
    calculationSource:'adhan',calculationEngineVersion:'4.4.4'},
  createdAt:'2026-10-24T02:00:00.000Z',updatedAt:'2026-10-24T02:00:00.000Z'};
const definition={id:'habit-1',userId:'user-1',kind:'Habit',revisionId:'revision-1',title:'المشي',
  category:'الصحة والرياضة',state:'Active',schedule:{kind:'Daily'},
  effectiveFromDate:'2026-10-24',importance:'Supporting',weight:1,gatePolicy:'NonBlocking',targets:{}};
const occurrence={id:'execution-1',userId:'user-1',personalDayId:day.id,definitionId:definition.id,
  definitionRevisionId:definition.revisionId,kind:'Habit',title:'المشي',materializationKey:'materialization-1',
  scheduleOccurrenceKey:'2026-10-24',status:'Pending',eligibility:{definitionRevisionId:definition.revisionId,
    importance:'Supporting',weight:1,gatePolicy:'NonBlocking',targets:{}},version:3,
  createdAt:'2026-10-24T02:00:00.000Z',updatedAt:'2026-10-24T02:00:00.000Z'};
const legacy={type:'set-execution-completed',executionId:occurrence.id,completed:true};
const guarded={...legacy,expectedStatus:'Pending',expectedVersion:3,expectedPersonalDayId:day.id};
test('N2 parser allows exact legacy and guarded variant without partial or unknown fields',()=>{
 assert.deepEqual(parsePersonalCommand(legacy),legacy);
 assert.deepEqual(parsePersonalCommand(guarded),guarded);
 for(const bad of [
  {...guarded,expectedStatus:undefined},
  {...guarded,expectedVersion:undefined},
  {...guarded,expectedPersonalDayId:undefined},
  {...guarded,expectedVersion:-1},
  {...guarded,expectedStatus:'not-a-status'},
  {...guarded,unexpected:true},
 ])assert.equal(parsePersonalCommand(bad),null);
});
test('N2 guarded completion compares current status, version and day before state or outbox mutation',async()=>{
 const store=new InMemoryFoundationStore({personalDays:[day],definitions:[definition],dailyExecution:[occurrence]});
 const service=new PersonalCommandService({clock:{now:()=>now},idGenerator:new SequenceIdGenerator(),transaction:store});
 await service.execute('user-1',guarded);
 assert.equal(store.snapshot().dailyExecution[0].status,'Completed');
 assert.equal(store.snapshot().dailyExecution[0].version,4);
 const acceptedOutboxCount=store.snapshot().outbox.length;
 for(const bad of [
  {...guarded,completed:false},
  {...guarded,completed:false,expectedVersion:4},
  {...guarded,completed:false,expectedStatus:'Completed',expectedVersion:4,expectedPersonalDayId:'old-day'},
 ]){
  await assert.rejects(()=>service.execute('user-1',bad));
  assert.equal(store.snapshot().dailyExecution[0].version,4);
  assert.equal(store.snapshot().outbox.length,acceptedOutboxCount);
 }
 await service.execute('user-1',{...guarded,completed:false,expectedStatus:'Completed',expectedVersion:4});
 assert.equal(store.snapshot().dailyExecution[0].status,'Pending');
 assert.equal(store.snapshot().dailyExecution[0].version,5);
});
