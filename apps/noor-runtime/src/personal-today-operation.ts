import { resolveNoorUpcomingFriday } from "./noor-upcoming-friday-r370.js";
import { resolveNoorPreviousNightR283 } from "./noor-previous-night-projection-r283.js";
import {
  AuthorizationDeniedError,
  AuthorizationUnavailableError,
  InvalidAuthorizationRequestError,
  InvalidSessionError,
  InvalidSessionRequestError,
  SessionUnavailableError,
} from "@worktracker/core";

import type {
  AuthenticationAccountId,
  UserId,
} from "@worktracker/core";

import {
  EnsureTodayService,
  buildPersonalWorkspace,
  ProductionAdapterError,
} from "@noor/personal";

import type {
  EnsureTodayDependencies,
  PersonalFoundationOperationScopeProvider,
  PersonalFoundationOperation,
  TodayDashboard,
} from "@noor/personal";

import type {
  AuthenticationAccountUserResolver,
} from "@worktracker/infrastructure";

export interface PersonalTodayExecutor {
  readonly atomicSaveProtocol?: "r386"|undefined;
  execute(
    input:
      Readonly<{
        sessionId:
          string | null;
      }>,
  ):
  Promise<
    Readonly<{
      status:
        200
        | 401
        | 403
        | 409
        | 503;
      body?:
        unknown;
      atomicSaveProtocol?: "r386";
    }>
  >;
}

interface SessionResolver {
  execute(
    input:
      Readonly<{
        sessionId:
          string;
      }>,
  ):
  Promise<
    Readonly<{
      accountId:
        AuthenticationAccountId;
    }>
  >;
}

interface AuthorizationExecutor {
  execute(
    input:
      Readonly<{
        accountId:
          AuthenticationAccountId;
        action:
          "access";
        resourceType:
          "application";
        resourceId:
          "noor-personal";
      }>,
  ):
  Promise<unknown>;
}

type EnsureTodayStableDependencies =
  Omit<
    EnsureTodayDependencies,
    | "locations"
    | "prayerPolicies"
    | "transaction"
  >;

import type {R386AtomicSaveCandidate} from "./personal-control-operation.js";

export interface PersonalTodayOperationDependencies {
  readonly atomicSaveCandidate?: Pick<R386AtomicSaveCandidate,"reconcile"|"useForOwner">;
  readonly isRuntimeRunning:
    () => boolean;

  readonly resolveSession:
    SessionResolver;

  readonly authorize:
    AuthorizationExecutor;

  readonly accountUserResolver:
    AuthenticationAccountUserResolver;

  readonly foundation:
    PersonalFoundationOperationScopeProvider;

  readonly ensureToday:
    EnsureTodayStableDependencies;
}

function empty(
  status:
    401
    | 403
    | 409
    | 503,
) {
  return Object.freeze({
    status,
  });
}

function setupRequired(
  error:
    unknown,
):
boolean {
  return (
    error instanceof Error
    && (
      error.message
        === "ACTIVE_LOCATION_REQUIRED"
      || error.message
        === "PRAYER_POLICY_REQUIRED"
    )
  );
}

export class PersonalTodayOperation
implements PersonalTodayExecutor {
  public get atomicSaveProtocol():"r386"|undefined{return this.dependencies.atomicSaveCandidate?"r386":undefined;}
  public constructor(
    private readonly dependencies:
      PersonalTodayOperationDependencies,
  ) {}

  public async execute(
    input:
      Readonly<{
        sessionId:
          string | null;
      }>,
  ):
  Promise<
    Readonly<{
      status:
        200
        | 401
        | 403
        | 409
        | 503;
      body?:
        unknown;
      atomicSaveProtocol?: "r386";
    }>
  > {
    if (
      !this.dependencies
        .isRuntimeRunning()
    ) {
      return empty(
        503,
      );
    }

    if (
      input.sessionId
      === null
      || input.sessionId.length
        === 0
    ) {
      return empty(
        401,
      );
    }

    let accountId:
      AuthenticationAccountId;

    try {
      const session =
        await this.dependencies
          .resolveSession
          .execute({
            sessionId:
              input.sessionId,
          });

      accountId =
        session.accountId;
    } catch (error) {
      if (
        error
          instanceof InvalidSessionRequestError
        || error
          instanceof InvalidSessionError
      ) {
        return empty(
          401,
        );
      }

      if (
        error
        instanceof SessionUnavailableError
      ) {
        return empty(
          503,
        );
      }

      return empty(
        503,
      );
    }

    // Both lookups require the verified account, and neither depends on the other.
    // Authorization must still succeed before any personal foundation is opened.
    const [permissionResult,userResult]=await Promise.allSettled([
      Promise.resolve().then(()=>this.dependencies
        .authorize
        .execute({
          accountId,
          action:
            "access",
          resourceType:
            "application",
          resourceId:
            "noor-personal",
        })),
      Promise.resolve().then(()=>this.dependencies.accountUserResolver.resolve(accountId)),
    ]);
    try {
      if(permissionResult.status==="rejected")throw permissionResult.reason;
    } catch (error) {
      if (
        error
        instanceof AuthorizationDeniedError
      ) {
        return empty(
          403,
        );
      }

      if (
        error
          instanceof AuthorizationUnavailableError
        || error
          instanceof InvalidAuthorizationRequestError
      ) {
        return empty(
          503,
        );
      }

      return empty(
        503,
      );
    }

    let userId:
      UserId | null;

    try {
      if(userResult.status==="rejected")throw userResult.reason;
      userId=userResult.value;
    } catch {
      return empty(
        503,
      );
    }

    if (!userId) {
      return empty(
        503,
      );
    }

    let selectedAtomic=false;
    try {
      const ownerId=userId.toString();
      let scope:PersonalFoundationOperation;
      let today:TodayDashboard;
      const executeToday=(operation:PersonalFoundationOperation,instant?:string)=>
        new EnsureTodayService({
          ...this.dependencies.ensureToday,
          ...(instant===undefined?{}:{clock:{now:()=>instant}}),
          locations:operation.locations,
          prayerPolicies:operation.prayerPolicies,
          transaction:operation.transaction,
        }).execute(ownerId);
      const atomic=this.dependencies.atomicSaveCandidate;
      const selected=atomic&&(!atomic.useForOwner||await atomic.useForOwner({trustedNoorSessionId:input.sessionId,ownerId}));
      if(atomic&&selected){
        selectedAtomic=true;
        const instant=this.dependencies.ensureToday.clock.now();
        if(!input.sessionId)return empty(401);
        const candidate=await atomic.reconcile({
          ownerId,instant,trustedNoorSessionId:input.sessionId,evaluate:operation=>executeToday(operation,instant),
        });
        if(candidate.status!==200)return candidate.status===409
          ? Object.freeze({status:409 as const,atomicSaveProtocol:"r386" as const})
          : empty(candidate.status);
        scope=candidate.scope;
        today=candidate.value;
      }else{
        scope=await this.dependencies.foundation.openOperation(ownerId);
        today=await executeToday(scope);
      }

      // This is an account-owned, read-only projection. Never trust browser
      // coordinates and never expose precise location-profile coordinates.
      // Do not mix an old materialized Personal Day with a new revision.
      const activeLocation=await scope.locations.getEffective(
        userId.toString(),this.dependencies.ensureToday.clock.now(),
      );
      const sameRevision=activeLocation
        && activeLocation.userId===userId.toString()
        && activeLocation.id===today.personalDay.boundary.locationRevisionId
        && activeLocation.timeZone===today.personalDay.boundary.timeZone;
      const location=sameRevision && activeLocation
        && typeof activeLocation.name==="string"
        && activeLocation.name.trim().length>0 && activeLocation.name.length<=96
        && Number.isFinite(activeLocation.latitude) && Math.abs(activeLocation.latitude)<=90
        && Number.isFinite(activeLocation.longitude) && Math.abs(activeLocation.longitude)<=180
        ? {
          name:activeLocation.name.trim(),
          revisionId:activeLocation.id,
          latitude:Math.round(activeLocation.latitude*10)/10,
          longitude:Math.round(activeLocation.longitude*10)/10,
          timeZone:activeLocation.timeZone,
        } : null;

      const [precedingNight, upcomingFriday] = sameRevision ? await Promise.all([
        resolveNoorPreviousNightR283({
          userId:userId.toString(),now:this.dependencies.ensureToday.clock.now(),
          today,locations:scope.locations,prayerPolicies:scope.prayerPolicies,
          timeZone:this.dependencies.ensureToday.timeZone,
          prayerCalculator:this.dependencies.ensureToday.prayerCalculator,
        }),
        resolveNoorUpcomingFriday({
          userId:userId.toString(),now:this.dependencies.ensureToday.clock.now(),
          today,locations:scope.locations,prayerPolicies:scope.prayerPolicies,
          timeZone:this.dependencies.ensureToday.timeZone,
          calculator:this.dependencies.ensureToday.prayerCalculator,
        }),
      ]) : [null,null];
      return Object.freeze({
        status:
          200 as const,
        ...(selectedAtomic?{atomicSaveProtocol:"r386" as const}:{}),
        body:
          {...today,location,...(precedingNight?{precedingNight}:{}),...(upcomingFriday?{upcomingFriday}:{}),workspace:buildPersonalWorkspace(userId.toString(),scope.snapshot,this.dependencies.ensureToday.clock.now())},
      });
    } catch (error) {
      if (
        setupRequired(
          error,
        )
      ) {
        return selectedAtomic
          ? Object.freeze({status:409 as const,atomicSaveProtocol:"r386" as const})
          : empty(409);
      }

      if (
        error
        instanceof ProductionAdapterError
      ) {
        return empty(
          503,
        );
      }

      return empty(
        503,
      );
    }
  }
}
