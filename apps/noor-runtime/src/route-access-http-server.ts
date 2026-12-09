import {NOOR_ADMIN_ACCOUNTS_PREFIX_R316,makeNoorAdminAccountsHttpHandlerR316} from "./noor-admin-account-http-r316.js";
import {
  createServer,
} from "node:http";

import type {
  IncomingMessage,
  Server,
  ServerResponse,
} from "node:http";

import type {
  RouteAccessEvidenceRequest,
  RouteAccessEvidenceResponse,
} from "@worktracker/contracts";

import {
  InvalidRouteAccessEvidenceRequestError,
} from "./privileged-route-access-evidence-operation.js";

import {
  createSessionEstablishmentHttpHandler,
  SESSION_ESTABLISHMENT_HTTP_PATH,
} from "./session-establishment-http-handler.js";

import type {
  SessionEstablishmentExecutor,
  SessionEstablishmentHttpHandler,
} from "./session-establishment-http-handler.js";

import { JOURNAL_R186_PATH_PREFIX, makePrivateJournalHttpHandlerR186 } from "./noor-private-journal-http-r186.js";
import { makeTrustedPrivateJournalHttpHandlerR221 } from "./noor-private-journal-http-r221.js";
import {NOOR_WORK_TEACHER_PATH_R264} from "./noor-work-teacher-operation-r264.js";
import {NOOR_LOGOUT_PATH_R269,handleNoorLogoutR269} from "./noor-session-logout-r269.js";
import type {NoorLogoutOptionsR269} from "./noor-session-logout-r269.js";
import type {NoorWorkTeacherOperationR264} from "./noor-work-teacher-operation-r264.js";

export type { IncomingMessage, ServerResponse } from "node:http";

export const ROUTE_ACCESS_EVIDENCE_HTTP_PATH =
  "/api/noor/route-access-evidence";

export const NOOR_SESSION_COOKIE_NAME =
  "noor_session";
export const PERSONAL_TODAY_HTTP_PATH = "/api/noor/personal/today";
export const PERSONAL_WORKSPACE_HTTP_PATH = "/api/noor/personal/workspace";
export const PERSONAL_COMMAND_HTTP_PATH = "/api/noor/personal/command";
export const PERSONAL_COMMAND_RECEIPT_HTTP_PATH = "/api/noor/personal/command-receipt";

export const MAX_ROUTE_ACCESS_REQUEST_BODY_BYTES =
  8_192;

// R252: The review-confirmed habit-weight operation carries many owner-scoped
// definition revision tokens in one atomic command. It must not share the
// unrelated 8 KiB route-evidence limit. Parsing/authorization still validate
// every item and the command retains a finite independent size cap.
export const MAX_PERSONAL_COMMAND_REQUEST_BODY_BYTES = 131_072;

const ROUTE_ACCESS_EVIDENCE_KINDS =
  new Set<RouteAccessEvidenceResponse["kind"]>([
    "authenticated-authorized",
    "authentication-required",
    "session-access-unavailable",
    "authorization-denied",
    "authorization-unavailable",
  ]);

const COOKIE_NAME_PATTERN =
  /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/u;

const COOKIE_OCTET_PATTERN =
  /^[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]+$/u;

export interface RouteAccessEvidenceExecutor {
  execute(
    input:
      Readonly<{
        request:
          RouteAccessEvidenceRequest;
        context:
          Readonly<{
            sessionId:
              string | null;
          }>;
      }>,
  ):
  Promise<RouteAccessEvidenceResponse>;
}

export interface RouteAccessHttpListenConfiguration {
  readonly host:
    string;
  readonly port:
    number;
}

export interface RouteAccessHttpServer {
  listen(
    configuration:
      RouteAccessHttpListenConfiguration,
  ):
  Promise<void>;

  close():
  Promise<void>;

  address():
  ReturnType<Server["address"]>;
}

export interface RouteAccessHttpServerOptions {
  readonly sessionEstablishment?:
    Readonly<{
      executor:
        SessionEstablishmentExecutor;
      publicOrigin:
        string;
      secureCookie:
        boolean;
    }>;
  readonly personalToday?: import("./personal-today-operation.js").PersonalTodayExecutor;
  readonly personalControl?: import("./personal-control-operation.js").PersonalControlExecutor;
  readonly sessionLogoutR269?: NoorLogoutOptionsR269;
  readonly adminAccountsR316?:Readonly<{
    operation:import("./noor-admin-account-management-r316.js").NoorAdminAccountManagementR316;
    expectedOrigin:string;
  }>;
  readonly teacherWorkR264?: Readonly<{
    operation:NoorWorkTeacherOperationR264;
    expectedOrigin:string;
  }>;
  /** Explicit trusted SERVER-only HTTPS journal. No browser or default fallback. */
  readonly trustedPrivateJournalR221?: Readonly<{
    operation: import("./noor-private-journal-r185.js").NoorPrivateJournalOperationR185;
    expectedOrigin: string;
  }>;
  /** Explicit isolated-lab opt-in. Must NEVER be supplied by production launcher. */
  readonly labPrivateJournalR193?: Readonly<{
    operation: import("./noor-private-journal-r185.js").NoorPrivateJournalOperationR185;
    expectedOrigin: string;
  }>;
}

function isRecord(
  value:
    unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object"
    && value !== null
    && !Array.isArray(
      value,
    )
  );
}

function writeEmpty(
  response:
    ServerResponse,
  statusCode:
    number,
  headers:
    Readonly<Record<string, string>> = {},
): void {
  response.writeHead(
    statusCode,
    {
      "Cache-Control":
        "no-store",
      "Content-Length":
        "0",
      ...headers,
    },
  );

  response.end();
}

function writeEvidence(
  response:
    ServerResponse,
  evidence:
    RouteAccessEvidenceResponse,
): void {
  const body =
    JSON.stringify(
      evidence,
    );

  response.writeHead(
    200,
    {
      "Cache-Control":
        "no-store",
      "Content-Type":
        "application/json; charset=utf-8",
      "Content-Length":
        String(
          Buffer.byteLength(
            body,
          ),
        ),
    },
  );

  response.end(
    body,
  );
}

function writeJson(
  response:
    ServerResponse,
  statusCode:
    number,
  value:
    unknown,
): void {
  const body =
    JSON.stringify(
      value,
    );

  response.writeHead(
    statusCode,
    {
      "Cache-Control":
        "no-store",
      "Content-Type":
        "application/json; charset=utf-8",
      "Content-Length":
        String(
          Buffer.byteLength(
            body,
          ),
        ),
    },
  );

  response.end(
    body,
  );
}


function isSupportedContentType(
  value:
    string | undefined,
): boolean {
  if (typeof value !== "string") {
    return false;
  }

  const parts =
    value
      .split(
        ";",
      )
      .map(
        part =>
          part.trim(),
      );

  const mediaType =
    parts.shift();

  if (
    mediaType?.toLowerCase()
    !== "application/json"
  ) {
    return false;
  }

  for (const parameter of parts) {
    if (
      !/^charset\s*=\s*(?:utf-8|"utf-8")$/iu.test(
        parameter,
      )
    ) {
      return false;
    }
  }

  return true;
}

function parseRouteAccessRequest(
  value:
    unknown,
): RouteAccessEvidenceRequest | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const keys =
    Object.keys(
      value,
    ).sort();

  if (
    keys.length !== 2
    || keys[0] !== "appKey"
    || keys[1] !== "pathname"
    || typeof value.appKey !== "string"
    || typeof value.pathname !== "string"
  ) {
    return undefined;
  }

  return Object.freeze({
    appKey:
      value.appKey,
    pathname:
      value.pathname,
  });
}

function sanitizeEvidence(
  value:
    unknown,
  request:
    RouteAccessEvidenceRequest,
): RouteAccessEvidenceResponse | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  if (
    typeof value.kind !== "string"
    || !ROUTE_ACCESS_EVIDENCE_KINDS.has(
      value.kind as RouteAccessEvidenceResponse["kind"],
    )
    || value.appKey !== request.appKey
    || value.pathname !== request.pathname
  ) {
    return undefined;
  }

  return Object.freeze({
    kind:
      value.kind as RouteAccessEvidenceResponse["kind"],
    appKey:
      request.appKey,
    pathname:
      request.pathname,
  });
}

export function sessionIdFromCookieHeader(
  cookieHeader:
    string | undefined,
): string | null {
  if (
    typeof cookieHeader !== "string"
    || cookieHeader.length === 0
  ) {
    return null;
  }

  let occurrences =
    0;

  let candidate:
    string | undefined;

  let malformed =
    false;

  for (
    const rawSegment
    of cookieHeader.split(
      ";",
    )
  ) {
    const segment =
      rawSegment.trim();

    if (segment.length === 0) {
      continue;
    }

    const equalsIndex =
      segment.indexOf(
        "=",
      );

    if (equalsIndex < 0) {
      if (
        segment ===
          NOOR_SESSION_COOKIE_NAME
        || segment.startsWith(
          `${NOOR_SESSION_COOKIE_NAME} `,
        )
      ) {
        occurrences +=
          1;

        malformed =
          true;
      }

      continue;
    }

    const rawName =
      segment.slice(
        0,
        equalsIndex,
      );

    const name =
      rawName.trim();

    if (
      !COOKIE_NAME_PATTERN.test(
        name,
      )
    ) {
      if (
        name ===
        NOOR_SESSION_COOKIE_NAME
      ) {
        occurrences +=
          1;

        malformed =
          true;
      }

      continue;
    }

    if (
      name !==
      NOOR_SESSION_COOKIE_NAME
    ) {
      continue;
    }

    occurrences +=
      1;

    const value =
      segment.slice(
        equalsIndex + 1,
      );

    if (
      rawName !== name
      || value.length === 0
      || !COOKIE_OCTET_PATTERN.test(
        value,
      )
    ) {
      malformed =
        true;

      continue;
    }

    candidate =
      value;
  }

  if (
    occurrences !== 1
    || malformed
    || candidate === undefined
  ) {
    return null;
  }

  return candidate;
}

async function readRequestBody(
  request:
    IncomingMessage,
  limitBytes: number = MAX_ROUTE_ACCESS_REQUEST_BODY_BYTES,
): Promise<
  Readonly<
    | {
        kind:
          "body";
        body:
          string;
      }
    | {
        kind:
          "too-large";
      }
  >
> {
  const declaredLength =
    request.headers[
      "content-length"
    ];

  if (
    typeof declaredLength === "string"
    && /^[0-9]+$/u.test(
      declaredLength,
    )
    && Number(
      declaredLength,
    )
      > limitBytes
  ) {
    request.resume();

    return Object.freeze({
      kind:
        "too-large",
    });
  }

  const chunks:
    Buffer[] =
      [];

  let bytes =
    0;

  for await (
    const chunk
    of request
  ) {
    const buffer =
      Buffer.isBuffer(
        chunk,
      )
        ? chunk
        : Buffer.from(
            chunk,
          );

    bytes +=
      buffer.length;

    if (
      bytes
      > limitBytes
    ) {
      request.resume();

      return Object.freeze({
        kind:
          "too-large",
      });
    }

    chunks.push(
      buffer,
    );
  }

  return Object.freeze({
    kind:
      "body",
    body:
      Buffer.concat(
        chunks,
      ).toString(
        "utf8",
      ),
  });
}

function isEmptyJsonObject(
  value:
    unknown,
): boolean {
  return (
    isRecord(value)
    && Object.keys(
      value,
    ).length === 0
  );
}

async function handlePersonalToday(
  executor:
    import("./personal-today-operation.js").PersonalTodayExecutor,
  request:
    IncomingMessage,
  response:
    ServerResponse,
): Promise<void> {
  if (
    request.method !==
    "POST"
  ) {
    writeEmpty(
      response,
      405,
      {
        Allow:
          "POST",
      },
    );

    return;
  }

  if (
    !isSupportedContentType(
      request.headers[
        "content-type"
      ],
    )
  ) {
    writeEmpty(
      response,
      415,
    );

    return;
  }

  const bodyResult =
    await readRequestBody(
      request,
    );

  if (
    bodyResult.kind
    === "too-large"
  ) {
    writeEmpty(
      response,
      413,
    );

    return;
  }

  let parsed:
    unknown;

  try {
    parsed =
      JSON.parse(
        bodyResult.body,
      );
  } catch {
    writeEmpty(
      response,
      400,
    );

    return;
  }

  if (
    !isEmptyJsonObject(
      parsed,
    )
  ) {
    writeEmpty(
      response,
      400,
    );

    return;
  }

  const result =
    await executor.execute({
      sessionId:
        sessionIdFromCookieHeader(
          request.headers.cookie,
        ),
    });

  if((result.status===200||result.status===409)&&result.atomicSaveProtocol==="r386")response.setHeader("X-Noor-Atomic-Save","r386");
  if (
    result.status
    === 200
  ) {
    if (
      result.body
      === undefined
    ) {
      writeEmpty(
        response,
        500,
      );

      return;
    }

    writeJson(
      response,
      200,
      result.body,
    );

    return;
  }

  if (
    result.status === 401
    || result.status === 403
    || result.status === 409
    || result.status === 503
  ) {
    writeEmpty(
      response,
      result.status,
    );

    return;
  }

  writeEmpty(
    response,
    500,
  );
}


async function handlePersonalWorkspace(
  executor:
    import("./personal-control-operation.js").PersonalControlExecutor,
  request:
    IncomingMessage,
  response:
    ServerResponse,
): Promise<void> {
  if (
    request.method !==
    "POST"
  ) {
    writeEmpty(response, 405, { Allow: "POST" });
    return;
  }

  if (!isSupportedContentType(request.headers["content-type"])) {
    writeEmpty(response, 415);
    return;
  }

  const bodyResult = await readRequestBody(request);

  if (bodyResult.kind === "too-large") {
    writeEmpty(response, 413);
    return;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(bodyResult.body);
  } catch {
    writeEmpty(response, 400);
    return;
  }

  if (!isEmptyJsonObject(parsed)) {
    writeEmpty(response, 400);
    return;
  }

  const result = await executor.readWorkspace({
    sessionId:
      sessionIdFromCookieHeader(
        request.headers.cookie,
      ),
  });

  if (result.status === 200) {
    if(result.atomicSaveProtocol==="r386")response.setHeader("X-Noor-Atomic-Save","r386");
    if (result.body === undefined) {
      writeEmpty(response, 500);
      return;
    }

    writeJson(response, 200, result.body);
    return;
  }

  writeEmpty(response, result.status);
}

async function handlePersonalCommandReceipt(
  executor:import("./personal-control-operation.js").PersonalControlExecutor,
  expectedOrigin:string|undefined,
  request:IncomingMessage,response:ServerResponse,
):Promise<void>{
  if(request.method!=="POST"){writeEmpty(response,405,{Allow:"POST"});return;}
  if(!expectedOrigin||request.headers.origin!==expectedOrigin){writeEmpty(response,403);return;}
  if(!isSupportedContentType(request.headers["content-type"])){writeEmpty(response,415);return;}
  if(request.headers["x-noor-require-atomic-save"]!=="r386"){writeEmpty(response,400);return;}
  const requestId=request.headers["x-noor-request-id"];
  if(typeof requestId!=="string"){writeEmpty(response,400);return;}
  const body=await readRequestBody(request,MAX_PERSONAL_COMMAND_REQUEST_BODY_BYTES);
  if(body.kind==="too-large"){writeEmpty(response,413);return;}
  let command:unknown;
  try{command=JSON.parse(body.body);}catch{writeEmpty(response,400);return;}
  if(!executor.inspectCommandReceipt){writeEmpty(response,503);return;}
  const result=await executor.inspectCommandReceipt({sessionId:sessionIdFromCookieHeader(request.headers.cookie),command,requestId});
  writeEmpty(response,result.status,result.status===204?{"X-Noor-Receipt-Check":"r386"}:{});
}

async function handlePersonalCommand(
  executor:
    import("./personal-control-operation.js").PersonalControlExecutor,
  request:
    IncomingMessage,
  response:
    ServerResponse,
): Promise<void> {
  if (request.method !== "POST") {
    writeEmpty(response, 405, { Allow: "POST" });
    return;
  }

  if (!isSupportedContentType(request.headers["content-type"])) {
    writeEmpty(response, 415);
    return;
  }

  const bodyResult = await readRequestBody(request, MAX_PERSONAL_COMMAND_REQUEST_BODY_BYTES);

  if (bodyResult.kind === "too-large") {
    writeEmpty(response, 413);
    return;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(bodyResult.body);
  } catch {
    writeEmpty(response, 400);
    return;
  }

  // A client which has observed the atomic coordinator cannot silently fall
  // back to the legacy path on a later explicit retry or deployment rollback.
  const requireAtomic=request.headers["x-noor-require-atomic-save"];
  if(requireAtomic!==undefined&&requireAtomic!=="r386"){
    writeEmpty(response,400);return;
  }
  if(requireAtomic==="r386"&&executor.atomicSaveProtocol!=="r386"){
    writeEmpty(response,503);return;
  }
  const requestId=request.headers["x-noor-request-id"];
  if(requestId!==undefined && typeof requestId!=="string"){
    writeEmpty(response,400);
    return;
  }
  const commandType = parsed && typeof parsed === "object" && "type" in parsed
    && typeof parsed.type === "string" ? parsed.type : "unknown";
  const atomicSaveProtocol = executor.atomicSaveProtocol ?? "legacy";
  console.info("[NOOR_SAVE_DIAGNOSTIC]", JSON.stringify({
    stage: "command-dispatch",
    commandType,
    requestIdPresent: typeof requestId === "string",
    atomicSaveProtocol,
  }));
  const result = await executor.executeCommand({
    ...(requestId===undefined?{}:{requestId}),
    ...(requireAtomic==="r386"?{requireAtomic:"r386" as const}:{}),
    sessionId:
      sessionIdFromCookieHeader(
        request.headers.cookie,
      ),
    command: parsed,
  });
  console.info("[NOOR_SAVE_DIAGNOSTIC]", JSON.stringify({
    stage: "command-result",
    commandType,
    status: result.status,
    atomicSaveProtocol,
  }));

  if(result.status===200){
    if(result.body===undefined){writeEmpty(response,500);return;}
    writeJson(response,200,result.body);return;
  }
  writeEmpty(response, result.status);
}


async function handleTeacherWorkR264(
  work:Readonly<{operation:NoorWorkTeacherOperationR264;expectedOrigin:string}>,
  request:IncomingMessage,
  response:ServerResponse,
):Promise<void>{
  if(request.method!=="GET"&&request.method!=="PUT"){
    writeEmpty(response,405,{Allow:"GET, PUT"});return;
  }
  const sessionId=sessionIdFromCookieHeader(request.headers.cookie);
  if(request.method==="GET"){
    const result=await work.operation.read(sessionId);
    if(result.status===200)writeJson(response,200,result.body);
    else writeEmpty(response,result.status);
    return;
  }
  // A browser may only update teacher records from the exact Noor origin.
  if(request.headers.origin!==work.expectedOrigin){writeEmpty(response,403);return;}
  if(!isSupportedContentType(request.headers["content-type"])){writeEmpty(response,415);return;}
  const body=await readRequestBody(request,524288);
  if(body.kind==="too-large"){writeEmpty(response,413);return;}
  let input:unknown;
  try{input=JSON.parse(body.body);}catch{writeEmpty(response,400);return;}
  const result=await work.operation.write(sessionId,input);
  if(result.status===200)writeJson(response,200,result.body);
  else writeEmpty(response,result.status);
}

async function handleRequest(
  executor:
    RouteAccessEvidenceExecutor,
  sessionHandler:
    SessionEstablishmentHttpHandler | undefined,
  personalToday:
    import("./personal-today-operation.js").PersonalTodayExecutor | undefined,
  personalControl:
    import("./personal-control-operation.js").PersonalControlExecutor | undefined,
  teacherWorkR264: RouteAccessHttpServerOptions["teacherWorkR264"],
  sessionLogoutR269: RouteAccessHttpServerOptions["sessionLogoutR269"],
  adminAccountsHandler: ((request:IncomingMessage,response:ServerResponse)=>Promise<void>)|undefined,
  labJournalHandler: ((request:IncomingMessage,response:ServerResponse)=>Promise<void>) | undefined,
  receiptOrigin:string|undefined,
  request:
    IncomingMessage,
  response:
    ServerResponse,
): Promise<void> {
  if(typeof request.url==="string"&&request.url.startsWith(NOOR_ADMIN_ACCOUNTS_PREFIX_R316)){
    if(!adminAccountsHandler){writeEmpty(response,404);return;}
    await adminAccountsHandler(request,response);return;
  }
  if(request.url===NOOR_LOGOUT_PATH_R269){
    if(!sessionLogoutR269){writeEmpty(response,404);return;}
    await handleNoorLogoutR269(request,response,sessionIdFromCookieHeader(request.headers.cookie),sessionLogoutR269);
    return;
  }
  if(request.url===NOOR_WORK_TEACHER_PATH_R264){
    if(!teacherWorkR264){writeEmpty(response,404);return;}
    await handleTeacherWorkR264(teacherWorkR264,request,response);return;
  }
  // R193: fail closed when the synthetic lab journal route is not opted in.
  if (typeof request.url === "string" && request.url.startsWith(JOURNAL_R186_PATH_PREFIX)) {
    if (!labJournalHandler) {writeEmpty(response,404);return;}
    await labJournalHandler(request,response);
    return;
  }
  if (
    request.url ===
      PERSONAL_WORKSPACE_HTTP_PATH
  ) {
    if (!personalControl) {
      writeEmpty(response, 404);
      return;
    }

    await handlePersonalWorkspace(
      personalControl,
      request,
      response,
    );
    return;
  }

  if(request.url===PERSONAL_COMMAND_RECEIPT_HTTP_PATH){
    if(!personalControl){writeEmpty(response,404);return;}
    await handlePersonalCommandReceipt(personalControl,receiptOrigin,request,response);
    return;
  }

  if (
    request.url ===
      PERSONAL_COMMAND_HTTP_PATH
  ) {
    if (!personalControl) {
      writeEmpty(response, 404);
      return;
    }

    await handlePersonalCommand(
      personalControl,
      request,
      response,
    );
    return;
  }

  if (
    request.url ===
      PERSONAL_TODAY_HTTP_PATH
  ) {
    if (!personalToday) {
      writeEmpty(
        response,
        404,
      );

      return;
    }

    await handlePersonalToday(
      personalToday,
      request,
      response,
    );

    return;
  }

  if (
    request.url ===
      SESSION_ESTABLISHMENT_HTTP_PATH
  ) {
    if (!sessionHandler) {
      writeEmpty(
        response,
        404,
      );

      return;
    }

    await sessionHandler
      .handle(
        request,
        response,
      );

    return;
  }

  if (
    request.url !==
    ROUTE_ACCESS_EVIDENCE_HTTP_PATH
  ) {
    writeEmpty(
      response,
      404,
    );

    return;
  }

  if (
    request.method !==
    "POST"
  ) {
    writeEmpty(
      response,
      405,
      {
        Allow:
          "POST",
      },
    );

    return;
  }

  if (
    !isSupportedContentType(
      request.headers[
        "content-type"
      ],
    )
  ) {
    writeEmpty(
      response,
      415,
    );

    return;
  }

  const bodyResult =
    await readRequestBody(
      request,
    );

  if (
    bodyResult.kind ===
    "too-large"
  ) {
    writeEmpty(
      response,
      413,
    );

    return;
  }

  let parsed:
    unknown;

  try {
    parsed =
      JSON.parse(
        bodyResult.body,
      );
  } catch {
    writeEmpty(
      response,
      400,
    );

    return;
  }

  const routeRequest =
    parseRouteAccessRequest(
      parsed,
    );

  if (!routeRequest) {
    writeEmpty(
      response,
      400,
    );

    return;
  }

  const sessionId =
    sessionIdFromCookieHeader(
      request.headers.cookie,
    );

  try {
    const evidence =
      await executor
        .execute({
          request:
            routeRequest,
          context: {
            sessionId,
          },
        });

    const sanitized =
      sanitizeEvidence(
        evidence,
        routeRequest,
      );

    if (!sanitized) {
      writeEmpty(
        response,
        500,
      );

      return;
    }

    writeEvidence(
      response,
      sanitized,
    );
  } catch (error: unknown) {
    if (
      error instanceof
        InvalidRouteAccessEvidenceRequestError
    ) {
      writeEmpty(
        response,
        400,
      );

      return;
    }

    writeEmpty(
      response,
      500,
    );
  }
}

export function createRouteAccessHttpServer(
  executor:
    RouteAccessEvidenceExecutor,
  options:
    RouteAccessHttpServerOptions = {},
): RouteAccessHttpServer {
  if (options.labPrivateJournalR193 && options.trustedPrivateJournalR221) {
    throw Error("R221_JOURNAL_MODES_MUTUALLY_EXCLUSIVE");
  }
  const labJournalHandler = options.labPrivateJournalR193
    ? makePrivateJournalHttpHandlerR186(
        options.labPrivateJournalR193.operation,
        options.labPrivateJournalR193.expectedOrigin,
      )
    : options.trustedPrivateJournalR221
      ? makeTrustedPrivateJournalHttpHandlerR221(
          options.trustedPrivateJournalR221.operation,
          options.trustedPrivateJournalR221.expectedOrigin,
        )
      : undefined;

  const sessionHandler =
    options.sessionEstablishment
      ? createSessionEstablishmentHttpHandler(
          options.sessionEstablishment,
        )
      : undefined;

  const adminAccountsHandler=options.adminAccountsR316
    ? makeNoorAdminAccountsHttpHandlerR316(options.adminAccountsR316)
    : undefined;
  const server =
    createServer(
      (
        request,
        response,
      ) => {
        void handleRequest(
          executor,
          sessionHandler,
          options.personalToday,
          options.personalControl,
          options.teacherWorkR264,
          options.sessionLogoutR269,
          adminAccountsHandler,
          labJournalHandler,
          options.sessionEstablishment?.publicOrigin,
          request,
          response,
        ).catch(
          () => {
            if (
              response.headersSent
            ) {
              response.destroy();

              return;
            }

            writeEmpty(
              response,
              500,
            );
          },
        );
      },
    );

  return Object.freeze({
    listen:
      (
        configuration:
          RouteAccessHttpListenConfiguration,
      ) =>
        (options.labPrivateJournalR193 && configuration.host !== "127.0.0.1")
          ? Promise.reject(new Error("R193_JOURNAL_LOOPBACK_ONLY"))
          : new Promise<void>(
          (
            resolve,
            reject,
          ) => {
            const onError =
              (
                error:
                  Error,
              ) => {
                server.off(
                  "listening",
                  onListening,
                );

                reject(
                  error,
                );
              };

            const onListening =
              () => {
                server.off(
                  "error",
                  onError,
                );

                resolve();
              };

            server.once(
              "error",
              onError,
            );

            server.once(
              "listening",
              onListening,
            );

            server.listen(
              configuration.port,
              configuration.host,
            );
          },
        ),

    close:
      () => {
        if (!server.listening) {
          return Promise.resolve();
        }

        return new Promise<void>(
          (
            resolve,
            reject,
          ) => {
            server.close(
              error => {
                if (error) {
                  reject(
                    error,
                  );

                  return;
                }

                resolve();
              },
            );
          },
        );
      },

    address:
      () =>
        server.address(),
  });
}
