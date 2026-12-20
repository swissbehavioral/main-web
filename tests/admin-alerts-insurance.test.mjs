import test from "node:test";
import assert from "node:assert/strict";
import { readInsurance } from "../app/lib/insurance.ts";
import {
  leadEvents,
  unreadEvents,
  shouldShowDesktopAlert,
  saveDesktopAlertPreference,
  newWorkspaceArrivals,
  openWorkspacePaths,
  updatePendingAlerts,
  isWorkspaceEventOpen,
  shouldDeliverWorkspaceAlert,
} from "../app/lib/admin-alerts.ts";
import {
  sealInsurance,
  openInsurance,
} from "../app/lib/insurance-crypto.server.ts";
const form = () => {
  const f = new FormData();
  for (const [key, value] of Object.entries({
    patientName: "Synthetic Test",
    patientDob: "1990-05-02",
    relationship: "self",
    insuranceConsent: "on",
    memberId: "TEST-ONLY",
  }))
    f.set(key, value);
  return f;
};
test("Insurance dates, authorization, relationship and length are validated", () => {
  assert.deepEqual(readInsurance(form()).errors, {});
  const invalid = form();
  invalid.set("patientDob", "2026-02-30");
  invalid.set("relationship", "invalid");
  invalid.set("insuranceConsent", "false");
  invalid.set("memberId", "a".repeat(121));
  const errors = readInsurance(invalid).errors;
  for (const k of [
    "patientDob",
    "relationship",
    "insuranceConsent",
    "memberId",
  ])
    assert(errors[k]);
  invalid.set("patientDob", "2099-01-01");
  assert(readInsurance(invalid).errors.patientDob);
});
test("Insurance payload uses authenticated randomized encryption and rejects tampering", () => {
  const values = readInsurance(form()).values,
    a = sealInsurance(values),
    b = sealInsurance(values);
  assert.notEqual(a, b);
  assert(!a.includes("TEST-ONLY"));
  assert.deepEqual(openInsurance(a), values);
  const bytes = Buffer.from(a.slice(3), "base64url");
  bytes[30] ^= 1;
  assert.throws(() => openInsurance("v1." + bytes.toString("base64url")));
});
test("Notification snapshots expose no contact or insurance data and isolate agents", () => {
  const lead = {
    id: "a",
    kind: "insurance",
    status: "new",
    assignedTo: "one",
    createdAt: "2026-11-02T10:00:00Z",
    name: "Private",
    insuranceDetails: "secret",
    email: "private@example.invalid",
  };
  const events = leadEvents(
    [
      lead,
      { ...lead, id: "b", assignedTo: "two" },
      { ...lead, id: "gone", status: "deleted" },
    ],
    { id: "one", role: "agent" },
  );
  assert.equal(events.length, 1);
  assert(!JSON.stringify(events).includes("Private"));
  assert(!JSON.stringify(events).includes("secret"));
  assert.equal(unreadEvents(events, {}).length, 1);
  assert.equal(
    unreadEvents(events, { insurance: "2026-11-02T11:00:00Z" }).length,
    0,
  );
  assert.equal(
    unreadEvents(events, { "/admin/leads/a": "2026-11-02T11:00:00Z" }).length,
    0,
  );
});

test("Desktop alerts require opt-in and browser permission", () => {
  const state = { enabled: true, permission: "granted" };
  assert(shouldShowDesktopAlert(state));
  assert(!shouldShowDesktopAlert({ ...state, enabled: false }));
  assert(!shouldShowDesktopAlert({ ...state, permission: "denied" }));
  assert(!shouldShowDesktopAlert({ ...state, permission: "default" }));
});

test("unread leads are cleared by opening a record, not by viewing a list", () => {
  assert.deepEqual(openWorkspacePaths({ leads: [{ id: "a" }] }), []);
  assert.deepEqual(openWorkspacePaths({ lead: { id: "a" } }), ["/admin/leads/a"]);
  assert.deepEqual(openWorkspacePaths({ selected: { $id: "chat one" } }), ["/admin/chat?id=chat%20one"]);
});

test("a chat is marked read only when the actual message has loaded", () => {
  const event = { id: "message:new", kind: "chat", at: "2026-11-02T10:01:00Z", to: "/admin/chat?id=one" };
  const record = { selected: { $id: "one" }, messagesUnavailable: false, messages: [{ $id: "old" }] };
  assert.equal(isWorkspaceEventOpen(event, record), false);
  assert.equal(isWorkspaceEventOpen(event, { ...record, messages: [{ $id: "new" }] }), true);
  assert.equal(isWorkspaceEventOpen(event, { ...record, messagesUnavailable: true, messages: [{ $id: "new" }] }), false);
  assert.equal(isWorkspaceEventOpen({ ...event, id: "chat:one" }, { ...record, messages: [] }), true);
  assert.equal(isWorkspaceEventOpen({ ...event, to: "/admin/chat?id=other" }, { ...record, messages: [{ $id: "new" }] }), false);
});

test("a recovered notification feed reports new arrivals without replaying older records", () => {
  const start = Date.parse("2026-11-02T10:00:00Z");
  const events = [
    { id: "old", kind: "insurance", at: "2026-11-02T09:59:00Z", to: "/old" },
    { id: "new", kind: "insurance", at: "2026-11-02T10:01:00Z", to: "/new" },
  ];
  assert.deepEqual(newWorkspaceArrivals(events, null, new Set(), start).map(event => event.id), ["new"]);
  assert.deepEqual(newWorkspaceArrivals(events, new Set(), new Set(), start).map(event => event.id), ["new"]);
  assert.deepEqual(newWorkspaceArrivals(events, new Set(["new"]), new Set(["insurance"]), start).map(event => event.id), ["old"]);
});

test("desktop alert retries retain unread arrivals and discard items already read", () => {
  const first = { id: "message:a", kind: "chat", at: "2026-11-02T10:00:00Z", to: "/admin/chat?id=a" };
  const second = { id: "lead:b", kind: "insurance", at: "2026-11-02T10:01:00Z", to: "/admin/leads/b" };
  const pending = new Map();
  updatePendingAlerts(pending, [first, second], [second]);
  assert.deepEqual([...pending.keys()], ["lead:b"]);
  updatePendingAlerts(pending, [], [second]);
  assert.deepEqual([...pending.keys()], ["lead:b"]);
  updatePendingAlerts(pending, [], []);
  assert.equal(pending.size, 0);
});

test("queued alerts recheck shared read state and the foreground record before delivery", () => {
  const event = { id: "message:a", kind: "chat", at: "2026-11-02T10:01:00Z", to: "/admin/chat?id=a" };
  const open = [{ selected: { $id: "a" }, messagesUnavailable: false, messages: [{ $id: "a" }] }];
  assert.equal(shouldDeliverWorkspaceAlert(event, {}, false, open), true);
  assert.equal(shouldDeliverWorkspaceAlert(event, {}, true, open), false);
  assert.equal(shouldDeliverWorkspaceAlert(event, { [event.to]: "2026-11-02T10:01:00Z" }, false, []), false);
  assert.equal(shouldDeliverWorkspaceAlert(event, {}, true, [{ ...open[0], messages: [] }]), true);
});

test("alert preferences report blocked browser storage", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    const writes = [];
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { setItem: (...args) => writes.push(args) } });
    assert.equal(saveDesktopAlertPreference("fixture", true), true);
    assert.deepEqual(writes, [["fixture:enabled", "true"]]);
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked"); } });
    assert.equal(saveDesktopAlertPreference("fixture", false), false);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});
