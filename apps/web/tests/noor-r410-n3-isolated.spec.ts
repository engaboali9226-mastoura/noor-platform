import { webcrypto } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { IDBFactory } from "fake-indexeddb";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { NoorPersonalApplicationView } from "../src/noor-personal-application-view.js";
import { fetchNoorPersonalToday } from "../src/noor-personal-today-client.js";
import { listNoorDurableOutboxEntries } from "../src/noor-personal-durable-outbox-r410.js";

function installDom() {
  const dom = new JSDOM('<!doctype html><html lang="ar" dir="rtl"><head></head><body><div id="root"></div></body></html>', {
    url: "https://noor.test/personal",
    runScripts: "outside-only",
  });
  Object.defineProperties(dom.window.HTMLElement.prototype, {
    attachEvent: { value: function (this: HTMLElement, event: string, listener: EventListener) { this.addEventListener(event.replace(/^on/, ""), listener); } },
    detachEvent: { value: function (this: HTMLElement, event: string, listener: EventListener) { this.removeEventListener(event.replace(/^on/, ""), listener); } },
  });
  const indexedDB = new IDBFactory();
  const globals = {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    Node: dom.window.Node,
    Element: dom.window.Element,
    HTMLElement: dom.window.HTMLElement,
    MutationObserver: dom.window.MutationObserver,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    fetch: async () => new Response(JSON.stringify({ current: { temperature_2m: 29.4 } }), { status: 200, headers: { "content-type": "application/json" } }),
    IS_REACT_ACT_ENVIRONMENT: true,
    indexedDB,
    crypto: webcrypto as unknown as Crypto,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries(globals)) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  return {
    dom,
    container: dom.window.document.getElementById("root")!,
    indexedDB,
    restore() {
      for (const [key, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    },
  };
}

async function waitForCondition(predicate: () => boolean, label: string, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate() && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 5));
  assert.ok(predicate(), label);
}

const today = {
  kind: "success" as const,
  today: {
    personalDay: { id: "day", userId: "user", state: "Open", boundary: { localDate: "2026-10-24", timeZone: "Asia/Riyadh" } },
    islamicContext: {
      hijriDate: { day: 13, month: 5, year: 1448 },
      prayerTimes: {
        fajr: "2026-10-25T01:37:00.000Z",
        nextFajr: "2026-10-26T01:38:00.000Z",
        sunrise: "2026-10-25T02:54:00.000Z",
        dhuhr: "2026-10-25T08:38:00.000Z",
        asr: "2026-10-25T11:52:00.000Z",
        maghrib: "2026-10-25T14:20:00.000Z",
        isha: "2026-10-25T15:50:00.000Z",
      },
    },
    nextPrayer: { name: "Fajr", at: "2026-10-25T02:37:00.000Z", secondsRemaining: 3600 },
    tasks: [{ id: "e1", userId:"user", personalDayId:"day", version:1, definitionId: "d1", kind: "Task", title: "تمرين", status: "Planned" }],
    habits: [{ id: "e2", userId:"user", personalDayId:"day", version:1, definitionId: "d2", kind: "Habit", title: "المشي", status: "Pending" }],
    automationPending: 0,
  },
};
const workspace = {
  kind: "success" as const,
  workspace: {
    finance: { userId:"user", currency:"SAR", accounts:[], debts:[], entries:[], requests:[] },
    definitions: [
      { id: "d1", kind: "Task", title: "تمرين", state: "Active", category: "الصحة والرياضة", schedule: { kind: "Weekdays", weekdays: [0, 2, 4] }, effectiveFromDate: "2026-10-25", importance: "Important" },
      { id: "d2", kind: "Habit", title: "المشي", state: "Active", category: "الصحة والرياضة", schedule: { kind: "Daily" }, effectiveFromDate: "2026-10-25", importance: "Supporting" },
    ],
    insights: {
      currentStreakDays: 2,
      bestStreakDays: 4,
      periods: {
        week: { windowDays: 7, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
        month: { windowDays: 30, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
        quarter: { windowDays: 90, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
        year: { windowDays: 365, scheduled: 2, completed: 0, completionRate: 0, successfulDays: 0 },
      },
    },
  },
};

test("R410 keeps an uncertain atomic completion encrypted locally and never auto-replays it", { timeout: 15000 }, async () => {
  const t = installDom();
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  const root = createRoot(t.container);
  const requests: { command: unknown; id: string | null; resolve: (response: Response) => void }[] = [];
  const headers = { "content-type": "application/json", "X-Noor-Atomic-Save": "r386" };
  globalThis.fetch = async (url, init) => {
    if (String(url) === "/api/noor/personal/command") {
      return new Promise<Response>(resolve => requests.push({
        command: JSON.parse(String(init?.body)),
        id: new Headers(init?.headers).get("X-Noor-Request-Id"),
        resolve,
      }));
    }
    if (String(url) === "/api/noor/personal/today") {
      return new Response(JSON.stringify({ ...today.today, workspace: workspace.workspace }), { status: 200, headers });
    }
    return new Response(JSON.stringify({ current: { temperature_2m: 29.4 } }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    await fetchNoorPersonalToday();
    await act(async () => root.render(createElement(NoorPersonalApplicationView, { initialResult: today, initialWorkspace: workspace })));
    await waitForCondition(()=>!!t.container.querySelector('[data-outbox-readiness="ready"]'),"outbox hydration before new saves");
    const checkbox = t.container.querySelector<HTMLInputElement>('[aria-label="إتمام عادة المشي اليوم"]');
    assert.ok(checkbox, "habit completion control should be mounted");
    act(() => checkbox.click());
    await waitForCondition(() => requests.length === 1, "command should dispatch only after the encrypted outbox commit");
    assert.ok(requests[0]!.id, "atomic command must have a stable request ID");
    const beforeAck = await listNoorDurableOutboxEntries("user", t.indexedDB);
    assert.equal(beforeAck.length, 1, "the immutable command must be durably stored before network acknowledgement");
    assert.equal(beforeAck[0]!.requestId, requests[0]!.id);
    assert.equal(beforeAck[0]!.body, JSON.stringify(requests[0]!.command));
    await act(async () => requests[0]!.resolve(new Response("{}", { status: 503 })));
    // A claimed N2 completion stays visible through its original receipt
    // verification action. The exhausted-retry review is not immediate.
    await waitForCondition(()=>[...t.container.querySelectorAll("button")].some(button=>button.textContent==="تحقق من إيصال الحفظ"),"mounted uncertain completion retains explicit receipt verification");
    const afterFailure = await listNoorDurableOutboxEntries("user", t.indexedDB);
    assert.equal(afterFailure.length, 1, "ambiguous response must not delete the durable entry");
    assert.equal(afterFailure[0]!.queue?.state, "possibly-dispatched", "an attempted command remains fenced against replay");
    assert.equal(afterFailure[0]!.requestId, requests[0]!.id);
    assert.equal(afterFailure[0]!.body, JSON.stringify(requests[0]!.command));
    assert.equal(requests.length, 1, "uncertain write must never be automatically replayed");
    assert.match(t.container.textContent??"",/لم يتأكد الحفظ/, "uncertain status must be visible on the mounted page");
  } finally {
    await act(async () => root.unmount());
    t.restore();
    t.dom.window.close();
  }
});
