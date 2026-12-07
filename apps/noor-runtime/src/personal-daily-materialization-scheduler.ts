import {
  AdhanPrayerTimeCalculator,
  CryptographicIdGenerator,
  EnsureTodayService,
  IntlTimeZoneAdapter,
  IntlUmmAlQuraHijriDateCalculator,
  SystemClock,
  VersionedApprovedIslamicHistoryCatalog,
} from "@noor/personal";

import type {
  ClockPort,
  IdGeneratorPort,
  PersonalFoundationOperationScopeProvider,
  PersonalFoundationOperation,
} from "@noor/personal";

import type {R386AtomicSaveCandidate} from "./personal-control-operation.js";

interface ScheduledFoundation
extends PersonalFoundationOperationScopeProvider {
  listKnownUsersWithPersonalDays(): Promise<readonly {
    readonly userId: string;
    readonly personalDays: readonly {
      readonly boundary: {
        readonly startAt: string;
        readonly endAt: string;
        readonly localDate: string;
        readonly timeZone: string;
      };
    }[];
  }[]>;
}

function hasCurrentPersonalDay(
  personalDays: readonly {
    readonly boundary: {
      readonly startAt: string;
      readonly endAt: string;
      readonly localDate: string;
      readonly timeZone: string;
    };
  }[],
  now: string,
): boolean {
  const timeZone = new IntlTimeZoneAdapter();
  return personalDays.some(day =>
    day.boundary.startAt <= now
    && now < day.boundary.endAt
    && timeZone.localDateForInstant(now, day.boundary.timeZone)
      === day.boundary.localDate,
  );
}

export type R386SchedulerSaveCandidate=Pick<R386AtomicSaveCandidate,"run"> & {useForOwner?(ownerId:string):Promise<boolean>};

export interface PersonalDailyMaterializationSchedulerDependencies {
  readonly foundation: ScheduledFoundation;
  readonly atomicSaveCandidate?: R386SchedulerSaveCandidate;
  readonly clock?: ClockPort;
  readonly idGenerator?: IdGeneratorPort;
  readonly intervalMs?: number;
}

export class PersonalDailyMaterializationScheduler {
  private readonly clock: ClockPort;
  private readonly idGenerator: IdGeneratorPort;
  private readonly intervalMs: number;
  private timer: ReturnType<typeof setInterval> | undefined;
  private startupTimer: ReturnType<typeof setTimeout> | undefined;
  private activeTick: Promise<void> | undefined;
  private stopped = false;

  public constructor(
    private readonly dependencies:
      PersonalDailyMaterializationSchedulerDependencies,
  ) {
    this.clock = dependencies.clock ?? new SystemClock();
    this.idGenerator =
      dependencies.idGenerator ?? new CryptographicIdGenerator();
    this.intervalMs = dependencies.intervalMs ?? 60_000;
  }

  public start(): void {
    if (this.timer || this.startupTimer) {
      return;
    }

    this.stopped = false;

    this.startupTimer = setTimeout(
      () => {
        this.startupTimer = undefined;
        void this.tick();
      },
      1_000,
    );
    this.startupTimer.unref?.();

    this.timer = setInterval(
      () => {
        void this.tick();
      },
      this.intervalMs,
    );
    this.timer.unref?.();
  }

  public async stop(): Promise<void> {
    this.stopped = true;

    if (this.startupTimer) {
      clearTimeout(this.startupTimer);
      this.startupTimer = undefined;
    }

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }

    if (this.activeTick) {
      try {
        await this.activeTick;
      } catch {
      }
    }
  }

  public tick(): Promise<void> {
    if (this.stopped) {
      return Promise.resolve();
    }

    if (this.activeTick) {
      return this.activeTick;
    }

    const request = this.tickInternal();
    this.activeTick = request;

    void request.finally(
      () => {
        if (this.activeTick === request) {
          this.activeTick = undefined;
        }
      },
    );

    return request;
  }

  private async tickInternal(): Promise<void> {
    const now = this.clock.now();
    let users: Awaited<
      ReturnType<ScheduledFoundation["listKnownUsersWithPersonalDays"]>
    >;

    try {
      users = await this.dependencies.foundation.listKnownUsersWithPersonalDays();
    } catch {
      return;
    }

    for (const user of users) {
      if (this.stopped) {
        return;
      }

      const { userId, personalDays } = user;

      try {
        // Most ticks stop here: no full Foundation state is downloaded.
        if (hasCurrentPersonalDay(personalDays, now)) {
          continue;
        }

        // Only a user who appears to need catch-up incurs the full read.
        const operation =
          await this.dependencies.foundation.openOperation(userId);

        // Re-check the authoritative snapshot to avoid a duplicate day if
        // another writer created it after the narrow projection was read.
        if (
          hasCurrentPersonalDay(
            operation.snapshot.listPersonalDays(userId),
            now,
          )
        ) {
          continue;
        }

        const ensure=async(scope:PersonalFoundationOperation,clock:ClockPort)=>{
          const ensureToday = new EnsureTodayService({
            clock,
            idGenerator: this.idGenerator,
            timeZone: new IntlTimeZoneAdapter(),
            locations: scope.locations,
            prayerPolicies: scope.prayerPolicies,
            prayerCalculator: new AdhanPrayerTimeCalculator(),
            hijriCalculator: new IntlUmmAlQuraHijriDateCalculator(),
            historyCatalog: new VersionedApprovedIslamicHistoryCatalog(),
            transaction: scope.transaction,
          });
  
          await ensureToday.execute(userId);
        };
        const atomic=this.dependencies.atomicSaveCandidate;
        if(atomic&&(!atomic.useForOwner||await atomic.useForOwner(userId))){
          const slot=now.slice(0,16).replace(/[-:T]/g,"");
          // A stable scheduler namespace independent of client-generated IDs.
          await atomic.run({
            ownerId:userId,requestId:"scheduler-"+slot,
            command:{type:"ensure-today-r386",slot},
            evaluate:scope=>ensure(scope,{now:()=>now}),
          });
        }else{
          await ensure(operation,this.clock);
        }
      } catch {
        // Fail closed for one user and retry on a later scheduler tick.
      }
    }
  }
}
