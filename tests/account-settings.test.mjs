import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "node-appwrite";
import { createServer } from "vite";
import { profilePhoto, portraitPreferences, profileKey } from "../app/lib/account-photo.server.ts";
import { intakeActivity, queueTasks } from "../app/lib/workspace-summary.ts";
import { filterLeads } from "../app/lib/lead-filters.ts";

test("profile images cannot be remote, arbitrary inline content, oversized or replace other preferences", () => {
  for (const value of [
    "https://example.org/a.jpg",
    "data:image/svg+xml;base64,AAAA",
    "data:image/jpeg;base64,AAAA",
    "data:image/jpeg;base64," + "A".repeat(25000),
    {},
    null,
  ]) {
    assert.equal(profilePhoto(value), undefined);
  }
  assert.deepEqual(portraitPreferences({ language: "en", [profileKey]: "old" }), { language: "en" });
  assert.deepEqual(portraitPreferences({ language: "en" }, "new"), { language: "en", [profileKey]: "new" });
  assert.equal(portraitPreferences({ large: "a".repeat(63000) }, "photo"), null);
});

test("worklist merges linked chat tasks and chart dates match the filtered directory at midnight in Florida", () => {
  const t = "2026-03-08T04:59:00Z",
    t2 = "2026-03-08T05:00:00Z";
  const record = { id: "a", createdAt: t, name: "Alex", kind: "chat", status: "new", assignedTo: "staff" };
  const entries = [
    record,
    { ...record, id: "b", kind: "insurance", createdAt: t2, status: "contacted" },
    { ...record, id: "c", kind: "insurance", createdAt: t2, verificationStatus: "verified" },
  ];
  const chats = [{ $id: "thread", leadId: "a", name: "Alex", $updatedAt: t, status: "open" }];
  const tasks = queueTasks(entries, chats, [], "staff");
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].isMine, true);
  assert.equal(tasks[1].to, "/admin/chat?id=thread");
  assert.equal(tasks[1].unassigned, true);
  assert.equal(JSON.stringify(tasks).includes("email"), false);
  const { days } = intakeActivity(entries, "2026-03-08");
  assert.deepEqual(
    days.slice(-2).map((d) => [d.leads, d.insurance]),
    [
      [1, 0],
      [0, 2],
    ],
  );
  for (const d of days.slice(-2)) {
    const filtered = filterLeads(entries, new URLSearchParams({ from: d.day, to: d.day }));
    assert.equal(filtered.length, d.count);
  }
  assert.equal(filterLeads(entries, new URLSearchParams("order=desc"))[0].id, "b");
  assert.equal(filterLeads(entries, new URLSearchParams("order=asc"))[0].id, "a");
});

test("staff can change only their own profile through their session, never their own privileges", async () => {
  Object.assign(process.env, {
    APPWRITE_ENDPOINT: "https://example.invalid/v1",
    APPWRITE_PROJECT_ID: "fixture",
    APPWRITE_API_KEY: "server",
    APPWRITE_AUTH_ENABLED: "true",
  });
  const actor = {
    $id: "staff",
    name: "Sample User",
    email: "staff@example.invalid",
    status: true,
    labels: ["sbhviewer"],
    prefs: { language: "en", sbhWorkspacePortrait: "not-a-photo" },
    emailVerification: false,
  };
  const sessions = [
    { $id: "mine", current: true, userId: "staff", secret: "not-for-the-browser" },
    { $id: "other", current: false, userId: "staff", providerAccessToken: "also-private" },
    { $id: "stranger", current: false, userId: "someone-else" },
  ];
  const api = Client.prototype.call;
  const calls = [];
  Client.prototype.call = async function (method, url, _headers, payload) {
    assert.equal(this.headers["X-Appwrite-Session"], "user-session");
    assert.equal(this.headers["X-Appwrite-Key"], undefined);
    const path = url.pathname;
    if (path === "/v1/account") return actor;
    if (path === "/v1/account/sessions") return { sessions };
    if (path === "/v1/account/prefs" && method === "get") return actor.prefs;
    calls.push([method, path, payload]);
    if (path === "/v1/account/name") actor.name = payload.name;
    if (path === "/v1/account/prefs") actor.prefs = payload.prefs;
    if (path === "/v1/account/password" && payload.oldPassword !== "fixture-old-password")
      throw Object.assign(new Error("private"), { code: 401 });
    return actor;
  };
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, ws: false },
    appType: "custom",
  });
  try {
    const { startAdminSession } = await vite.ssrLoadModule("/app/lib/auth.server.ts");
    const { action, loader } = await vite.ssrLoadModule("/app/routes/admin.account.tsx");
    const url = "http://localhost/admin/account";
    const cookie = await startAdminSession(new Request(url), {
      id: "staff",
      email: actor.email,
      role: "viewer",
      provider: "appwrite",
      secret: "user-session",
    });
    const headers = { Cookie: cookie.split(";")[0], Origin: "http://localhost" };
    const submit = (fields) =>
      action({
        request: new Request(url, {
          method: "POST",
          headers,
          body: new URLSearchParams({ actorId: "staff", ...fields }),
        }),
      });
    const result = (await loader({ request: new Request(url + "?section=security", { headers }) })).data;
    assert.equal(result.sessions.length, 2);
    assert.equal(result.identity.photo, undefined);
    assert.doesNotMatch(JSON.stringify(result), /not-for-the-browser|also-private|stranger|user-session/);
    await assert.rejects(
      action({
        request: new Request(url, {
          headers: { ...headers, Origin: "https://unrelated.invalid" },
          method: "POST",
        }),
      }),
      (e) => e.status === 403,
    );
    assert.equal((await submit({ intent: "name", actorId: "another" })).init.status, 409);
    assert.equal((await submit({ intent: "update", role: "superadmin" })).init.status, 400);
    assert.equal((await submit({ intent: "photo", photo: "javascript:test" })).init.status, 400);
    assert.equal((await submit({ intent: "end-session", sessionId: "stranger" })).init.status, 409);
    assert.equal((await submit({ intent: "end-session", sessionId: "mine" })).init.status, 409);
    assert.equal(calls.length, 0);
    assert.ok((await submit({ intent: "name", name: "New Name", original: actor.name })).data.success);
    assert.equal(actor.name, "New Name");
    assert.ok((await submit({ intent: "remove-photo" })).data.success);
    assert.deepEqual(actor.prefs, { language: "en" });
    const password = {
      intent: "password",
      password: "a-local-password",
      confirmPassword: "a-local-password",
      currentPassword: "fixture-old-password",
    };
    const wrong = await submit({ ...password, currentPassword: "wrong" });
    assert.ok(wrong.data.error);
    assert.doesNotMatch(JSON.stringify(wrong.data), /a-local-password|wrong|private/);
    assert.ok((await submit(password)).data.success);
    assert.ok(
      (
        await submit({
          intent: "email",
          original: actor.email,
          currentPassword: "fixture-old-password",
          email: "new@example.invalid",
          confirmEmail: "new@example.invalid",
        })
      ).data.success,
    );
    assert.ok((await submit({ intent: "request-code", original: actor.email })).data.success);
    assert.ok(
      (await submit({ intent: "verify-email", original: actor.email, code: "123456" })).data.success,
    );
    assert.equal(calls.at(-1)[2].userId, "staff");
    assert.ok((await submit({ intent: "end-session", sessionId: "other" })).data.success);
    assert.equal(calls.at(-1)[1], "/v1/account/sessions/other");
    assert.equal(
      calls.some((c) => c[1].includes("users")),
      false,
    );
    assert.deepEqual(actor.labels, ["sbhviewer"]);
  } finally {
    Client.prototype.call = api;
    await vite.close();
  }
});
