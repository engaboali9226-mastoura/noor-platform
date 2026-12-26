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
  listKnownUsersWithPersonalDays(now: string): Promise<readonly {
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

const failureThreshold = 3;
const maxProjectionRetryIntervals = 8;
const dayAlreadyCurrent = new Error("SCHEDULER_PERSONAL_DAY_ALREADY_CURRENT");

interface OwnerResults {
  succeeded: number;
  failed: number;
  unconfigured: number;
}

type TickResult = "success" | "projection-failed" | "owners-failed";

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
  private watchdog: ReturnType<typeof setTimeout> | undefined;
  private lastSuccessfulAt: number | null = null;
  private consecutiveFailures = 0;
  private projectionRetryIntervals = 0;
  private projectionIntervalsToSkip = 0;
  private degraded = false;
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
    this.projectionRetryIntervals = 0;
    this.projectionIntervalsToSkip = 0;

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
        if (this.projectionIntervalsToSkip > 0) {
          this.projectionIntervalsToSkip -= 1;
          return;
        }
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

    clearTimeout(this.watchdog);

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

    const owners: OwnerResults = { succeeded: 0, failed: 0, unconfigured: 0 };
    let stalled = false;
    this.watchdog = setTimeout(() => {
      stalled = true;
      this.consecutiveFailures += 1;
      this.updateHealth(true, "stalled", owners);
    }, this.intervalMs * failureThreshold);
    this.watchdog.unref?.();

    const finish = (result: TickResult | undefined) => {
      if (this.stopped || result === undefined) return;

      // A failed projection blocks every owner. Once it responds, continue
      // polling at the normal cadence even if an individual owner still fails.
      this.projectionRetryIntervals = result === "projection-failed"
        ? Math.min(maxProjectionRetryIntervals, Math.max(1, this.projectionRetryIntervals * 2))
        : 0;
      this.projectionIntervalsToSkip = Math.max(0, this.projectionRetryIntervals - 1);

      if (result === "success") {
        this.lastSuccessfulAt = Date.now();
        this.consecutiveFailures = 0;
        this.updateHealth(false, "success", owners);
        return;
      }
      if (!stalled) this.consecutiveFailures += 1;
      const successIsStale = this.lastSuccessfulAt !== null
        && Date.now() - this.lastSuccessfulAt >= this.intervalMs * failureThreshold;
      if (this.consecutiveFailures >= failureThreshold ||
        (successIsStale && this.consecutiveFailures >= 2)) {
        this.updateHealth(true, result, owners);
      }
    };

    const request = this.tickInternal(owners)
      .then(finish, () => finish("projection-failed"))
      .finally(() => {
        clearTimeout(this.watchdog);
        this.watchdog = undefined;
        this.activeTick = undefined;
      });
    this.activeTick = request;
    return request;
  }

  private updateHealth(
    degraded: boolean,
    reason: TickResult | "stalled",
    owners: OwnerResults,
  ): void {
    if (this.degraded === degraded) return;
    this.degraded = degraded;

    const entry = JSON.stringify({
      state: degraded ? "degraded" : "healthy",
      reason,
      lastSuccessfulAt: this.lastSuccessfulAt === null ? null : new Date(this.lastSuccessfulAt).toISOString(),
      consecutiveFailures: this.consecutiveFailures,
      owners,
    });
    if (degraded) {
      console.warn("NOOR_PERSONAL_SCHEDULER_STATUS", entry);
    } else {
      console.info("NOOR_PERSONAL_SCHEDULER_STATUS", entry);
    }
  }

  private async tickInternal(owners: OwnerResults): Promise<TickResult | undefined> {
    const now = this.clock.now();
    let users: Awaited<
      ReturnType<ScheduledFoundation["listKnownUsersWithPersonalDays"]>
    >;

    try {
      users = await this.dependencies.foundation.listKnownUsersWithPersonalDays(now);
    } catch {
      return "projection-failed";
    }

    for (const user of users) {
      if (this.stopped) {
        return;
      }

      const { userId, personalDays } = user;

      try {
        // Most ticks stop here: no full Foundation state is downloaded.
        if (hasCurrentPersonalDay(personalDays, now)) {
          owners.succeeded += 1;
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
          const result = await atomic.run({
            ownerId:userId,requestId:"scheduler-"+slot,
            command:{type:"ensure-today-r386",slot},
            evaluate: async scope => {
              // R386 already loads an authorized snapshot for evaluation.
              // Abort before commit if a concurrent writer has made us current.
              if (hasCurrentPersonalDay(scope.snapshot.listPersonalDays(userId), now)) {
                throw dayAlreadyCurrent;
              }
              await ensure(scope, { now: () => now });
            },
          });
          if (result.status !== 204) {
            owners.failed += 1;
            continue;
          }
        }else{
          const operation = await this.dependencies.foundation.openOperation(userId);
          if (!hasCurrentPersonalDay(operation.snapshot.listPersonalDays(userId), now)) {
            await ensure(operation, this.clock);
          }
        }
        owners.succeeded += 1;
      } catch (error) {
        // A write that lost the race to an already-current day is unnecessary.
        if (error === dayAlreadyCurrent) {
          owners.succeeded += 1;
        } else if (error instanceof Error &&
          (error.message === "ACTIVE_LOCATION_REQUIRED" || error.message === "PRAYER_POLICY_REQUIRED")) {
          owners.unconfigured += 1;
        } else {
          owners.failed += 1;
        }
      }
    }

    return owners.failed > 0 ? "owners-failed" : "success";
  }
}
