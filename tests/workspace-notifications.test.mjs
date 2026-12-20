import test from "node:test";
import assert from "node:assert/strict";
import {
  alertChannels,
  alertSupport,
  markWorkspaceEventsRead,
  workspaceFeed,
  leadEvents,
} from "../app/lib/admin-alerts.ts";
const available = {
  secure: true,
  notifications: true,
  worker: true,
  mobile: false,
  appleMobile: false,
  standalone: false,
};
test("alert controls follow device capabilities and permission context", () => {
  assert.equal(alertSupport(available), "available");
  assert.equal(alertSupport({ ...available, worker: false }), "available");
  assert.equal(alertSupport({ ...available, mobile: true }), "available");
  assert.equal(alertSupport({ ...available, mobile: true, worker: false }), "in-app");
  assert.equal(alertSupport({ ...available, mobile: true, appleMobile: true }), "home-screen");
  assert.equal(
    alertSupport({ ...available, mobile: true, appleMobile: true, standalone: true }),
    "available",
  );
  assert.equal(alertSupport({ ...available, notifications: false }), "in-app");
  assert.equal(alertSupport({ ...available, secure: false }), "insecure");
});
test("reading one or a filtered group preserves the rest and newer messages", () => {
  const events = ["inquiry", "insurance", "chat"].map((kind, i) => ({
    kind,
    id: String(i),
    to: "/admin/" + i,
    at: "2026-11-01T11:0" + i + ":00Z",
  }));
  const group = markWorkspaceEventsRead({}, [events[1]]);
  assert.deepEqual(workspaceFeed(events, group).counts, { inquiry: 1, insurance: 0, chat: 1 });
  const all = markWorkspaceEventsRead(group, events);
  assert.deepEqual(workspaceFeed(events, all).counts, { inquiry: 0, insurance: 0, chat: 0 });
  const more = { ...events[2], id: "m3", at: "2026-11-01T11:03:00Z" };
  assert.equal(workspaceFeed([...events, more], all).events[0].unread, true);
  assert.deepEqual(markWorkspaceEventsRead(markWorkspaceEventsRead(all, [more]), events)[more.to], more.at);
});
test("alert payloads never include contact or insurance fields", () => {
  const leads = ["a", "b"].map((id) => ({
    kind: "insurance",
    status: "new",
    id,
    assignedTo: id,
    name: "Private",
    memberId: "Sensitive",
    createdAt: "2026-12-01",
  }));
  assert.deepEqual(leadEvents(leads, { id: "a", role: "agent" }), [
    { kind: "insurance", id: "lead:a", at: "2026-12-01", to: "/admin/leads/a" },
  ]);
});
test("device categories only narrow OS delivery for explicit staff choices", () => {
  for (const value of [null, undefined, [], {}, false, "chat", ["bogus"]]) {
    assert.deepEqual(alertChannels(value), ["inquiry", "insurance", "chat"]);
  }
  assert.deepEqual(alertChannels(["other", "insurance", "insurance", "chat"]), ["insurance", "chat"]);
  assert.deepEqual(alertChannels(["inquiry"]), ["inquiry"]);
});
