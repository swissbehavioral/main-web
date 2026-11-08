import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "node-appwrite";
import { createServer } from "vite";

test("authenticated staff actions and the live notification feed", async () => {
  process.env.APPWRITE_ENDPOINT = "https://example.invalid/v1";
  process.env.APPWRITE_PROJECT_ID = "fixture";
  process.env.APPWRITE_API_KEY = "fixture";
  process.env.APPWRITE_AUTH_ENABLED = "true";
  const admin = { $id: "admin", email: "admin@example.com", name: "Admin", labels: ["sbhadmin"], status: true };
  const staff = { $id: "staff", email: "staff@example.com", name: "Before", labels: ["sbhagent"], status: true };
  let removed = false;
  let passwordChanged = false;
  let sessionsRevoked = false;
  let assigned = false;
  let alertFixtures = false;
  let chatUnavailable = false;
  const originalCall = Client.prototype.call;
  Client.prototype.call = async function (method, url, _headers, payload) {
    const path = url.pathname;
    if (path === "/v1/account") return admin;
    if (path.endsWith("/documents")) {
      if (alertFixtures) {
        const now = new Date().toISOString();
        if (path.includes("/messages/")) {
          if (chatUnavailable) throw new Error("Chat service unavailable");
          return { documents: [{ $id: "visitor-message", $createdAt: now, senderRole: "visitor" }], total: 1 };
        }
        if (path.includes("/conversations/")) return {
          documents: [{ $id: "chat", $createdAt: now, $updatedAt: now, status: "open" }], total: 1,
        };
        return {
          documents: ["inquiry", "insurance"].map(kind => ({ $id: kind, kind, status: "new", $createdAt: now })),
          total: 2,
        };
      }
      return { total: Number(assigned), documents: assigned && path.includes("/conversations/") ? [{ $id: "chat", assignedTo: "staff" }] : [] };
    }
    if (path === "/v1/users/admin" && method === "get") return admin;
    if (path === "/v1/users/staff" && method === "get" && !removed) return staff;
    if (path === "/v1/users/staff/name") staff.name = payload.name;
    else if (path === "/v1/users/staff/labels") staff.labels = payload.labels;
    else if (path === "/v1/users/staff/password") passwordChanged = payload.password === "fixture-password-only";
    else if (path === "/v1/users/staff/status") staff.status = payload.status;
    else if (path === "/v1/users/staff/sessions" && method === "delete") sessionsRevoked = true;
    else if (path === "/v1/users/staff" && method === "delete") removed = true;
    else throw new Error(`Unexpected Appwrite request: ${method} ${path}`);
    return staff;
  };
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, ws: false },
    appType: "custom",
  });
  try {
    const { startAdminSession } = await server.ssrLoadModule("/app/lib/auth.server.ts");
    const { action } = await server.ssrLoadModule("/app/routes/admin.staff.tsx");
    const url = "http://localhost/admin/staff";
    const session = await startAdminSession(new Request(url), {
      id: admin.$id, email: admin.email, role: "admin", provider: "appwrite", secret: "fixture",
    });
    const submit = (fields) => action({ request: new Request(url, {
      method: "POST",
      headers: { Cookie: session.split(";")[0], Origin: "http://localhost" },
      body: new URLSearchParams({ id: "staff", ...fields }),
    }) });
    assert.equal((await submit({ intent: "name", name: "After" })).data.success, "Staff name updated.");
    assert.equal(staff.name, "After");
    assert.match((await submit({ intent: "update", role: "viewer" })).data.success, /access updated/);
    assert.deepEqual(staff.labels, ["sbhviewer"]);
    assert.equal(staff.status, false);
    assert.equal(sessionsRevoked, true);
    sessionsRevoked = false;
    assert.match((await submit({ intent: "password", password: "fixture-password-only" })).data.success, /Password changed/);
    assert.equal(passwordChanged, true);
    assert.equal(sessionsRevoked, true);
    staff.labels = ["sbhadmin"];
    staff.status = true;

    passwordChanged = false;
    sessionsRevoked = false;
    const passwordReset = { intent: "password", password: "fixture-password-only" };
    const forbiddenReset = await submit(passwordReset);
    assert.equal(forbiddenReset.init.status, 403);
    assert.equal(passwordChanged, false);
    assert.equal(sessionsRevoked, false);
    assert.equal((await submit({ ...passwordReset, id: admin.$id })).init.status, 403);

    admin.labels.push("sbhsuperadmin");
    assert.match((await submit(passwordReset)).data.success, /Password changed/);
    assert.equal(passwordChanged, true);
    assert.equal(sessionsRevoked, true);
    assert.equal((await submit({ intent: "update", role: "viewer" })).init.status, 403);
    admin.labels.pop();

    staff.labels.push("sbhsuperadmin");
    assert.equal((await submit(passwordReset)).init.status, 403);
    assert.equal((await submit({ intent: "delete", confirmEmail: staff.email, confirmDelete: "on" })).init.status, 403);
    assert.equal(removed, false);
    staff.labels = ["sbhviewer"];
    assert.equal((await submit({ intent: "update", role: "superadmin", active: "on" })).init.status, 400);
    assert.deepEqual(staff.labels, ["sbhviewer"]);
    staff.labels = ["sbhadmin"];

    const selfDelete = await submit({ id: admin.$id, intent: "delete", confirmEmail: admin.email, confirmDelete: "on" });
    assert.match(selfDelete.data.error, /signed in with/);
    const confirmation = { intent: "delete", confirmEmail: staff.email, confirmDelete: "on" };
    assert.match((await submit({ ...confirmation, confirmEmail: "wrong@example.com" })).data.error, /Confirm deletion/);
    assigned = true;
    assert.match((await submit(confirmation)).data.error, /Reassign/);
    assert.equal(removed, false);
    assigned = false;
    assert.match((await submit(confirmation)).data.success, /account deleted/);
    assert.equal(removed, true);

    // Exercise the authenticated feed with all three event sources in the same poll.
    const { loader } = await server.ssrLoadModule("/app/routes/api.admin-notifications.ts");
    const fetchEvents = () => loader({ request: new Request("http://localhost/api/admin/notifications", {
      headers: { Cookie: session.split(";")[0] },
    }) });
    alertFixtures = true;
    const combined = (await fetchEvents()).data;
    assert.deepEqual(combined.events.map(event => event.kind).sort(), ["chat", "inquiry", "insurance"]);
    assert(combined.events.some(event => event.id === "message:visitor-message"));
    chatUnavailable = true;
    const partial = (await fetchEvents()).data;
    assert.deepEqual(partial.delayed, ["chat"]);
    assert.deepEqual(partial.events.map(event => event.kind).sort(), ["inquiry", "insurance"]);
  } finally {
    Client.prototype.call = originalCall;
    await server.close();
  }
});
