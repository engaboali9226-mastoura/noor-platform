import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { SupabasePostgresPersonalFoundationPersistence } from "../dist/index.js";

const instant = "2026-10-31T02:00:00.000Z";
const boundary = {
  startAt: instant,
  endAt: "2026-11-01T02:00:00.000Z",
  localDate: "2026-10-31",
  timeZone: "Asia/Riyadh",
};

async function openProjection(pages, cursors) {
  const client = createClient("https://scheduler-fixture.invalid", "synthetic-key", {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      fetch: async (input, init) => {
        assert.equal(new URL(input).pathname, "/rest/v1/rpc/noor_scheduler_personal_day_boundaries_n1");
        assert.equal(init.method, "POST");
        const args = JSON.parse(init.body);
        assert.equal(args.p_now, instant);
        cursors.push(args.p_after_user_id);
        assert.ok(pages.length, "unexpected database request");
        return Response.json(pages.shift());
      },
    },
  });
  const persistence = new SupabasePostgresPersonalFoundationPersistence(client);
  await persistence.initialize();
  return persistence;
}

const firstPage = Array.from({ length: 100 }, (_, i) => ({
  user_id: `owner-${String(i).padStart(3, "0")}`,
  personal_days: [],
}));

test("the scheduler RPC pages through owners and preserves owners without active days", async () => {
  const cursors = [];
  const persistence = await openProjection([
    firstPage,
    [{ user_id: "owner-100", personal_days: [{ boundary }] }],
  ], cursors);
  const users = await persistence.listKnownUsersWithPersonalDays(instant);

  assert.deepEqual(cursors, [null, "owner-099"]);
  assert.equal(users.length, 101);
  assert.deepEqual(users[0], { userId: "owner-000", personalDays: [] });
  assert.deepEqual(users[100], { userId: "owner-100", personalDays: [{ boundary }] });
});

test("the scheduler RPC rejects repeated owners and invalid boundary fields", async () => {
  const repeated = await openProjection([firstPage, firstPage], []);
  await assert.rejects(repeated.listKnownUsersWithPersonalDays(instant), /invalid or repeated owner/);

  const malformed = await openProjection([[
    { user_id: "owner", personal_days: [{ boundary: { ...boundary, timeZone: null } }] },
  ]], []);
  await assert.rejects(malformed.listKnownUsersWithPersonalDays(instant), /invalid boundary data/);
});
