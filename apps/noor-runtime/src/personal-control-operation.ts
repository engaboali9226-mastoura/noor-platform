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
  PersonalCommandService,
  applyAccountLocationChange,
  AccountLocationChangeConflict,
  PersonalControlError,
  ProductionAdapterError,
  buildPersonalWorkspace,
  parsePersonalCommand,
} from "@noor/personal";

import type {
  ClockPort,
  IdGeneratorPort,
  TimeZonePort,
  PrayerTimeCalculatorPort,
  HijriDateCalculatorPort,
  IslamicHistoryCatalogPort,
  PersonalCommand,
  PersonalFoundationOperationScopeProvider,
  PersonalFoundationOperation,
} from "@noor/personal";

import type {
  AuthenticationAccountUserResolver,
} from "@worktracker/infrastructure";

interface SessionResolver {
  execute(
    input: Readonly<{
      sessionId: string;
    }>,
  ): Promise<Readonly<{
    accountId: AuthenticationAccountId;
  }>>;
}

interface AuthorizationExecutor {
  execute(
    input: Readonly<{
      accountId: AuthenticationAccountId;
      action: "access";
      resourceType: "application";
      resourceId: "noor-personal";
    }>,
  ): Promise<unknown>;
}

export interface PersonalControlExecutor {
  readonly atomicSaveProtocol?: "r386"|undefined;
  readWorkspace(
    input: Readonly<{
      sessionId: string | null;
    }>,
  ): Promise<Readonly<{
    status: 200 | 401 | 403 | 503;
    body?: unknown;
    atomicSaveProtocol?: "r386";
  }>>;

  inspectCommandReceipt?(input:Readonly<{sessionId:string|null;command:unknown;requestId?:string}>):Promise<Readonly<{status:204|400|401|403|503}>>;

  executeCommand(
    input: Readonly<{
      sessionId: string | null;
      command: unknown;
      requestId?: string;
      requireAtomic?: "r386";
    }>,
  ): Promise<Readonly<{
    status: 200 | 204 | 400 | 401 | 403 | 409 | 503;
    body?: unknown;
  }>>;
}

// Optional server-injected R386 isolated candidate; absent in normal runtime.
// Neither the browser nor a header can select the owner or enable this path.
export interface R386AtomicSaveCandidate {
  useForOwner?(input: Readonly<{trustedNoorSessionId:string;ownerId:string}>):Promise<boolean>;
  inspectReceipt?(input:Readonly<{trustedNoorSessionId:string;ownerId:string;requestId:string;command:unknown}>):Promise<Readonly<{status:204|503}>>;
  openRead?(input: Readonly<{trustedNoorSessionId:string;ownerId:string}>):Promise<PersonalFoundationOperation>;
  run(input: Readonly<{
    trustedNoorSessionId?: string;
    ownerId: string;
    requestId: string;
    command: unknown;
    evaluate(scope: PersonalFoundationOperation): Promise<void>;
    deletedDefinitionId?: string;
    projectCommitted?(scope: PersonalFoundationOperation): unknown;
  }>): Promise<Readonly<{status:200;body:unknown}|{status:204|409|503}>>;
  reconcile<T>(input: Readonly<{
    ownerId:string; instant:string; trustedNoorSessionId?:string;
    evaluate(scope:PersonalFoundationOperation):Promise<T>;
  }>):Promise<Readonly<{status:200;value:T;scope:PersonalFoundationOperation}|{status:409|503}>>;
  initialize(input: Readonly<{
    trustedNoorSessionId:string; ownerId:string; requestId:string;
    city:"riyadh"|"cairo"|"dubai"|"london";
    calculationMethod:"UmmAlQura"|"Egyptian"|"MuslimWorldLeague"|"Karachi"|"NorthAmerica";
  }>): Promise<Readonly<{status:204|409|503}>>;
}

function validCandidateClientRequestId(value:unknown):value is string {
  // Separate browser IDs from scheduler IDs. No commands or owner IDs in tokens.
  return typeof value==="string" && /^client-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(value);
}

export interface PersonalControlOperationDependencies {
  readonly atomicSaveCandidate?: R386AtomicSaveCandidate;
  readonly isRuntimeRunning: () => boolean;
  readonly resolveSession: SessionResolver;
  readonly authorize: AuthorizationExecutor;
  readonly accountUserResolver: AuthenticationAccountUserResolver;
  readonly foundation: PersonalFoundationOperationScopeProvider & {
    openCommandOperation?: PersonalFoundationOperationScopeProvider["openOperation"];
    forgetCommandCache?: (userId:string)=>void;
    initializePersonalProfile?:(
      userId:string,city:"riyadh"|"cairo"|"dubai"|"london",
      calculationMethod:"UmmAlQura"|"Egyptian"|"MuslimWorldLeague"|"Karachi"|"NorthAmerica",
    )=>Promise<boolean>;
  };
  readonly clock: ClockPort;
  readonly idGenerator: IdGeneratorPort;
  /** Required for a location mutation; omitted in legacy fake fixtures. */
  readonly locationChange?: {
    readonly timeZone:TimeZonePort;
    readonly prayerCalculator:PrayerTimeCalculatorPort;
    readonly hijriCalculator:HijriDateCalculatorPort;
    readonly historyCatalog:IslamicHistoryCatalogPort;
  };
}

function empty<
  Status extends 204 | 400 | 401 | 403 | 409 | 503,
>(
  status: Status,
): Readonly<{
  status: Status;
}> {
  return Object.freeze({
    status,
  });
}

type UserResolution =
  | Readonly<{
      kind: "ok";
      userId: string;
    }>
  | Readonly<{
      kind: "error";
      status: 401 | 403 | 503;
    }>;

export class PersonalControlOperation
implements PersonalControlExecutor {
  public get atomicSaveProtocol():"r386"|undefined{return this.dependencies.atomicSaveCandidate?"r386":undefined;}
  public constructor(
    private readonly dependencies:
      PersonalControlOperationDependencies,
  ) {}

  private async resolveUser(
    sessionId: string | null,
  ): Promise<UserResolution> {
    if (
      !this.dependencies
        .isRuntimeRunning()
    ) {
      return {
        kind: "error",
        status: 503,
      };
    }

    if (
      sessionId === null
      || sessionId.length === 0
    ) {
      return {
        kind: "error",
        status: 401,
      };
    }

    let accountId:
      AuthenticationAccountId;

    try {
      const session =
        await this.dependencies
          .resolveSession
          .execute({
            sessionId,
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
        return {
          kind: "error",
          status: 401,
        };
      }

      if (
        error
        instanceof SessionUnavailableError
      ) {
        return {
          kind: "error",
          status: 503,
        };
      }

      return {
        kind: "error",
        status: 503,
      };
    }

    // Both lookups require the verified account, and neither depends on the other.
    // Authorization must still succeed before any personal foundation is opened.
    const [permissionResult,userResult]=await Promise.allSettled([
      Promise.resolve().then(()=>this.dependencies
        .authorize
        .execute({
          accountId,
          action: "access",
          resourceType: "application",
          resourceId: "noor-personal",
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
        return {
          kind: "error",
          status: 403,
        };
      }

      if (
        error
          instanceof AuthorizationUnavailableError
        || error
          instanceof InvalidAuthorizationRequestError
      ) {
        return {
          kind: "error",
          status: 503,
        };
      }

      return {
        kind: "error",
        status: 503,
      };
    }

    let userId:
      UserId | null;

    try {
      if(userResult.status==="rejected")throw userResult.reason;
      userId=userResult.value;
    } catch {
      return {
        kind: "error",
        status: 503,
      };
    }

    if (!userId) {
      return {
        kind: "error",
        status: 503,
      };
    }

    return {
      kind: "ok",
      userId:
        userId.toString(),
    };
  }

  /** R186 lab: expose the existing verified session -> authorization -> UserId path
   * to server-only private journal operations, without adding an alternate identity owner.
   */
  private async selectedCandidate(sessionId:string|null,ownerId:string):Promise<R386AtomicSaveCandidate|undefined>{
    const candidate=this.dependencies.atomicSaveCandidate;
    if(!candidate)return undefined;
    if(!candidate.useForOwner)return candidate;
    if(!sessionId)throw new Error("R386_G1_MISSING_TRUSTED_SESSION");
    return await candidate.useForOwner({trustedNoorSessionId:sessionId,ownerId})?candidate:undefined;
  }
  private async openAuthorizedRead(sessionId:string|null, ownerId:string):Promise<PersonalFoundationOperation> {
    const candidate=await this.selectedCandidate(sessionId,ownerId);
    if(candidate?.openRead){
      if(!sessionId)throw new Error("R386_G1_MISSING_TRUSTED_SESSION");
      return candidate.openRead({trustedNoorSessionId:sessionId,ownerId});
    }
    return this.dependencies.foundation.openOperation(ownerId);
  }

  public async resolveAuthorizedJournalUser(sessionId: string | null): Promise<UserResolution> {
    return this.resolveUser(sessionId);
  }

  /** R197: server-owned journal date, obtained from the verified NOOR session
   * and the user's open Personal Day, never from a browser-supplied identifier.
   * Fail closed when no single day covers the trusted runtime clock instant.
   */
  public async resolveAuthorizedJournalPersonalDay(
    sessionId: string | null,
  ): Promise<Readonly<
    | { kind: "ok"; userId: string; localDate: string }
    | { kind: "error"; status: 401 | 403 | 409 | 503 }
  >> {
    const resolved = await this.resolveUser(sessionId);
    if (resolved.kind !== "ok") return resolved;
    try {
      const now = this.dependencies.clock.now();
      if (typeof now !== "string" || !Number.isFinite(Date.parse(now))) {
        return { kind: "error", status: 503 };
      }
      const scope = await this.openAuthorizedRead(sessionId,resolved.userId);
      const matches = scope.snapshot.listPersonalDays(resolved.userId).filter((day: Readonly<{state: string; userId: string; boundary: {startAt: string; endAt: string; localDate: string}}>) =>
        day.state === "Open"
        && day.userId === resolved.userId
        && day.boundary.startAt <= now
        && now < day.boundary.endAt
      );
      if (matches.length !== 1) return { kind: "error", status: 409 };
      const localDate = matches[0]!.boundary.localDate;
      if (typeof localDate !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/u.test(localDate) ||
          !Number.isFinite(Date.parse(`${localDate}T00:00:00Z`)) ||
          new Date(`${localDate}T00:00:00Z`).toISOString().slice(0,10) !== localDate) {
        return { kind: "error", status: 503 };
      }
      return { kind: "ok", userId: resolved.userId, localDate };
    } catch {
      return { kind: "error", status: 503 };
    }
  }

  public async readWorkspace(
    input: Readonly<{
      sessionId: string | null;
    }>,
  ): Promise<Readonly<{
    status: 200 | 401 | 403 | 503;
    body?: unknown;
    atomicSaveProtocol?: "r386";
  }>> {
    const resolved =
      await this.resolveUser(
        input.sessionId,
      );

    if (resolved.kind === "error") {
      return empty(
        resolved.status,
      );
    }

    try {
      const candidate=await this.selectedCandidate(input.sessionId,resolved.userId);
      const atomicRead=!!candidate?.openRead;
      if(atomicRead&&!input.sessionId)return empty(401);
      const scope=atomicRead
        ? await candidate!.openRead!({trustedNoorSessionId:input.sessionId!,ownerId:resolved.userId})
        : await this.dependencies.foundation.openOperation(resolved.userId);

      return Object.freeze({
        status: 200 as const,
        ...(atomicRead?{atomicSaveProtocol:"r386" as const}:{}),
        body:
          buildPersonalWorkspace(
            resolved.userId,
            scope.snapshot,
            this.dependencies.clock.now(),
          ),
      });
    } catch {
      return empty(503);
    }
  }

  private async commandServiceForScope(userId:string,command:PersonalCommand,scope:PersonalFoundationOperation):Promise<PersonalCommandService|null> {
      // Finance-only and historical accounts may lack an active Personal Day.
      // In that case use the actual authenticated location revision, not an
      // implicit Riyadh zone. No browser-provided timezone is accepted.
      let accountTimeZone:string|undefined;
      if(command.type==="finance"
        ||command.type==="set-friday-mosque-hour"
        ||command.type==="correct-historical-execution"
        ||command.type==="record-historical-progress"){
        const active=await scope.locations?.getEffective(userId,this.dependencies.clock.now());
        if(active){
          if(active.userId!==userId)return null;
          try{new Intl.DateTimeFormat("en-US",{timeZone:active.timeZone});}
          catch{return null;}
          accountTimeZone=active.timeZone;
        }
      }

      return new PersonalCommandService({
          clock:
            this.dependencies
              .clock,
          idGenerator:
            this.dependencies
              .idGenerator,
          transaction:
            scope.transaction,
          ...(accountTimeZone?{accountTimeZone}:{}),
        });
  }

  private async applyLocationForScope(userId:string,command:Extract<PersonalCommand,{type:"set-account-location"}>,scope:PersonalFoundationOperation):Promise<void> {
    if(!this.dependencies.locationChange)throw new ProductionAdapterError("PersistenceUnavailable","Location change unavailable.");
    await applyAccountLocationChange({
      userId,command,scope,clock:this.dependencies.clock,...this.dependencies.locationChange,
    });
  }

  private candidateFailure(error:unknown):Readonly<{status:409|503}> {
    // Known rejected domain transactions are conflicts; unknown aborts remain unavailable.
    if(error instanceof ProductionAdapterError && error.code==="PersistenceTransactionAborted" && error.cause instanceof PersonalControlError)return empty(409);
    if(error instanceof PersonalControlError || error instanceof AccountLocationChangeConflict ||
       error instanceof ProductionAdapterError && error.code==="PersistenceConflict" ||
       error instanceof Error && (/^TASK_SESSION_[A-Z_]+$/u.test(error.message)||error.message==="R386_RECEIPT_COLLISION"||error.message==="R386_INITIALIZATION_ALREADY_CONFIGURED"))
      return empty(409);
    return empty(503);
  }

  public async inspectCommandReceipt(input:Readonly<{sessionId:string|null;command:unknown;requestId?:string}>):Promise<Readonly<{status:204|400|401|403|503}>>{
    const command=parsePersonalCommand(input.command);
    if(!command||(command.type!=="set-execution-completed"&&command.type!=="correct-historical-execution"&&command.type!=="record-prayer-r331")||!validCandidateClientRequestId(input.requestId))return empty(400);
    const resolved=await this.resolveUser(input.sessionId);
    if(resolved.kind==="error")return empty(resolved.status);
    if(!input.sessionId)return empty(401);
    try{
      const candidate=await this.selectedCandidate(input.sessionId,resolved.userId);
      if(!candidate?.inspectReceipt)return empty(503);
      return await candidate.inspectReceipt({trustedNoorSessionId:input.sessionId,ownerId:resolved.userId,requestId:input.requestId,command});
    }catch{return empty(503);}
  }

  public async executeCommand(
    input: Readonly<{
      sessionId: string | null;
      command: unknown;
      requestId?: string;
      requireAtomic?: "r386";
    }>,
  ): Promise<Readonly<{
    status: 200 | 204 | 400 | 401 | 403 | 409 | 503;
    body?: unknown;
  }>> {
    // R321 first-login setup is a one-shot authenticated Personal operation,
    // deliberately separate from the existing location *change* operation.
    // No request may choose an owner identity, coordinates or an arbitrary zone.
    if(input.command!==null&&typeof input.command==="object"&&
       !Array.isArray(input.command)&&
       (input.command as {type?:unknown}).type==="initialize-personal-profile-r321"){
      const request=input.command as Record<string,unknown>;
      const selected=Object.keys(request).sort().join("|")===
        "calculationMethod|city|type";
      const city=request.city;
      const method=request.calculationMethod;
      if(!selected || (city!=="riyadh"&&city!=="cairo"&&city!=="dubai"&&city!=="london")
        ||(method!=="UmmAlQura"&&method!=="Egyptian"&&method!=="MuslimWorldLeague"
          &&method!=="Karachi"&&method!=="NorthAmerica"))return empty(400);
      const resolved=await this.resolveUser(input.sessionId);
      if(resolved.kind==="error")return empty(resolved.status);
      let candidate:R386AtomicSaveCandidate|undefined;
      try{candidate=await this.selectedCandidate(input.sessionId,resolved.userId);}catch{return empty(503);}
      // Never execute a required atomic intent through the legacy writer.
      if(input.requireAtomic==="r386"&&!candidate)return empty(503);
      if(candidate){
        if(!validCandidateClientRequestId(input.requestId))return empty(400);
        if(!input.sessionId)return empty(401);
        try{
          return empty((await candidate.initialize({
            trustedNoorSessionId:input.sessionId,ownerId:resolved.userId,requestId:input.requestId,city,calculationMethod:method,
          })).status);
        }catch(error){return this.candidateFailure(error);}
        finally{this.dependencies.foundation.forgetCommandCache?.(resolved.userId);}
      }
      const initialize=this.dependencies.foundation.initializePersonalProfile;
      if(!initialize)return empty(503);
      try{
        const created=await initialize.call(this.dependencies.foundation,resolved.userId,city,method);
        return empty(created?204:409);
      }catch{return empty(503);}
    }

    const command:
      PersonalCommand | null =
        parsePersonalCommand(
          input.command,
        );

    if (!command) {
      return empty(400);
    }

    const resolved =
      await this.resolveUser(
        input.sessionId,
      );

    if (resolved.kind === "error") {
      return empty(
        resolved.status,
      );
    }

    let candidate:R386AtomicSaveCandidate|undefined;
    try{candidate=await this.selectedCandidate(input.sessionId,resolved.userId);}catch{return empty(503);}
    // Never execute a required atomic intent through the legacy writer.
    if(input.requireAtomic==="r386"&&!candidate)return empty(503);
    if(candidate){
      if(!validCandidateClientRequestId(input.requestId))return empty(400);
      if(!input.sessionId)return empty(401);
      try{
        const projectCommitted=command.type==="set-execution-completed" && command.expectedPersonalDayId!==undefined
          ? (scope:PersonalFoundationOperation)=>{
            const now=this.dependencies.clock.now();
            const day=scope.snapshot.listPersonalDays(resolved.userId).find(item=>
              item.id===command.expectedPersonalDayId && item.userId===resolved.userId &&
              item.state==="Open" && item.boundary.startAt<=now && now<item.boundary.endAt);
            if(!day)return undefined;
            const executions=scope.snapshot.listDailyExecutionForUser(resolved.userId)
              .filter(item=>item.userId===resolved.userId && item.personalDayId===day.id);
            if(!executions.some(item=>item.id===command.executionId))return undefined;
            return {workspace:buildPersonalWorkspace(resolved.userId,scope.snapshot,now),
              executions,personalDayId:day.id,materializationRequired:false};
          }
          : undefined;
        return await candidate.run({
          trustedNoorSessionId:input.sessionId,ownerId:resolved.userId,requestId:input.requestId,command,
          ...(projectCommitted?{projectCommitted}:{}),
          ...(command.type==="delete-definition"?{deletedDefinitionId:command.definitionId}:{}),
          evaluate:async scope=>{
            if(command.type==="set-account-location"){
              await this.applyLocationForScope(resolved.userId,command,scope);
            }else{
              const service=await this.commandServiceForScope(resolved.userId,command,scope);
              if(!service)throw new ProductionAdapterError("PersistenceUnavailable","Command scope unavailable.");
              await service.execute(resolved.userId,command);
            }
          },
        });
      }catch(error){return this.candidateFailure(error);}
      finally{this.dependencies.foundation.forgetCommandCache?.(resolved.userId);}
    }

    try {
      const foundation=this.dependencies.foundation;
      for(let attempt=0;attempt<2;attempt++){
      const scope=await (attempt===0 && foundation.openCommandOperation
        ? foundation.openCommandOperation(resolved.userId)
        : foundation.openOperation(resolved.userId));

      if(command.type==="set-account-location"){
        if(!this.dependencies.locationChange)return empty(503);
        try{
          await this.applyLocationForScope(resolved.userId,command,scope);
          // 204 forces a new authorized Today fetch; never project old prayers.
          return empty(204);
        }catch(error){
          if(error instanceof AccountLocationChangeConflict
            ||error instanceof ProductionAdapterError && error.code==="PersistenceConflict")
            return empty(409);
          return empty(503);
        }
      }

      const service=await this.commandServiceForScope(resolved.userId,command,scope);
      if(!service)return empty(503);

      try {
        await service.execute(resolved.userId,command);
      }catch(error){
        // Only known rejected transactions may retry. A network failure may have committed.
        if(attempt===0 && foundation.openCommandOperation && error instanceof ProductionAdapterError && (error.code==="PersistenceConflict" || error.code==="PersistenceTransactionAborted")){
          foundation.forgetCommandCache?.(resolved.userId);continue;
        }
        throw error;
      }

      try {
      const now=this.dependencies.clock.now();
      const workspace=buildPersonalWorkspace(resolved.userId,scope.snapshot,now);
      const currentDay=scope.snapshot.listPersonalDays(resolved.userId).find(day=>day.state==="Open" && day.boundary.startAt<=now && now<day.boundary.endAt);
      const executions=currentDay?scope.snapshot.listDailyExecutionForUser(resolved.userId).filter(item=>item.personalDayId===currentDay.id):[];
      return Object.freeze({status:200 as const,body:{workspace,executions,personalDayId:currentDay?.id ?? null,materializationRequired:!currentDay || ["create-definition","update-definition","set-definition-state","archive-definition","delete-definition"].includes(command.type)}});
      }catch{return empty(204);}
      }
      return empty(409);
    } catch (error) {
      if (
        error
        instanceof PersonalControlError
      ) {
        return empty(409);
      }

      if (
        error
        instanceof ProductionAdapterError
      ) {
        return empty(503);
      }

      // Business-rule validation is a conflict with the attempted task state,
      // not an infrastructure outage. Never send private notes or details back.
      if(error instanceof Error && /^TASK_SESSION_[A-Z_]+$/u.test(error.message))
        return empty(409);

      return empty(503);
    }
  }
}
