import test from "node:test";
import assert from "node:assert/strict";
import { staffMatches } from "../app/lib/staff-search.ts";

test("staff search matches names, roles and access status without confusing disabled with active", () => {
  const member = { name: "Taylor", email: "taylor@example.test", role: "agent", active: false };
  assert.equal(staffMatches(member, " tAYLOR "), true);
  assert.equal(staffMatches(member, "representative"), true);
  assert.equal(staffMatches(member, "disabled"), true);
  assert.equal(staffMatches(member, "active"), false);
  assert.equal(staffMatches({ ...member, active: true }, "active"), true);
});
