import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "node-appwrite";
import { createServer } from "vite";
import { createMemoryRouter } from "react-router";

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
  let rejectSessions = false;
  let rejectStatus = false;
  let staffDirectoryAvailable = false;
  let assigned = false;
  let alertFixtures = false;
  let chatUnavailable = false;
  let leadsUnavailable = false;
  let creationFailure = "";
  let cleanupAttempted = false;
  let leadFixture = false;
  let sentChatMessage = false;
  let rejectSignal = false;
  let rejectChatWrite = false;
  let rejectChatRead = false;
  let rejectChatList = false;
  let rejectMessageList = false;
  let rejectLeadWrite = false;
  let rejectLeadRead = false;
  let rejectInsuranceRead = false;
  let insuranceReads = 0;
  let insurancePayload;
  let missingContent = false;
  let contentListUnavailable = false;
  const fixtureLead = { $id: "fixture-lead", $createdAt: "2026-11-01T12:00:00Z", $updatedAt: "2026-11-01T12:00:00Z", kind: "inquiry", status: "new", name: "Synthetic", assignedTo: "staff", consent: true };
  const fixtureChat = { $id: "chat", $createdAt: "2026-11-01T12:00:00Z", $updatedAt: "2026-11-01T12:00:00Z", visitorId: "visitor", name: "Synthetic", email: "visitor@example.test", status: "open", assignedTo: "admin", leadId: "" };
  const originalCall = Client.prototype.call;
  Client.prototype.call = async function (method, url, _headers, payload) {
    const path = url.pathname;
    if (path === "/v1/account") return admin;
    if (path === "/v1/users" && method === "get" && staffDirectoryAvailable) return { users: [admin, staff], total: 2 };
    if (path.endsWith("/content/documents/fixture-post")) {
      if (missingContent) throw Object.assign(new Error("missing"), { code: 404 });
      throw new Error("content unavailable");
    }
    if (path === "/v1/users" && method === "post") return { $id: "fixture-created" };
    if (path === "/v1/users/fixture-created/labels") {
      if (creationFailure) throw new Error("role unavailable");
      return {};
    }
    if (path === "/v1/users/fixture-created" && method === "delete") {
      cleanupAttempted = true;
      if (creationFailure === "cleanup") throw new Error("cleanup unavailable");
      return {};
    }
    if (path.endsWith("/leads/documents/fixture-lead")) {
      if (method === "get" && rejectLeadRead) throw new Error("lead unavailable");
      if (method === "patch") { if (rejectLeadWrite) throw new Error("lead unavailable"); Object.assign(fixtureLead, payload.data); }
      return fixtureLead;
    }
    if (path.endsWith("/insurance_requests/documents/fixture-lead")) {
      insuranceReads++;
      if (!rejectInsuranceRead && insurancePayload) return { payload: insurancePayload };
      throw Object.assign(new Error(rejectInsuranceRead ? "unavailable" : "missing"), { code: rejectInsuranceRead ? 503 : 404 });
    }
    if (path.endsWith("/conversations/documents/chat")) {
      if (method === "get" && rejectChatRead) throw new Error("conversation unavailable");
      if (method === "patch") { if (rejectChatWrite) throw new Error("conversation unavailable"); Object.assign(fixtureChat, payload.data); }
      return fixtureChat;
    }
    if (path.endsWith("/chat_events/documents/chat")) { if (rejectSignal) throw new Error("signal unavailable"); return {}; }
    if (path.endsWith("/messages/documents") && method === "post") { sentChatMessage = true; return {}; }
    if (path.endsWith("/documents")) {
      if (contentListUnavailable && path.includes("/content/")) throw new Error("content list unavailable");
      if (rejectChatList && path.includes("/conversations/")) throw new Error("conversation list unavailable");
      if (rejectMessageList && path.includes("/messages/")) throw new Error("message history unavailable");
      if (leadsUnavailable && path.includes("/leads/")) throw new Error("leads unavailable");
      if (leadFixture && path.includes("/leads/")) return { documents: [fixtureLead], total: 1 };
      if (alertFixtures) {
        const now = new Date().toISOString();
        if (path.includes("/messages/")) {
          if (chatUnavailable) throw new Error("Chat service unavailable");
          return { documents: [{ $id: "visitor-message", $createdAt: now, conversationId: fixtureChat.$id, senderRole: "visitor" }], total: 1 };
        }
        if (path.includes("/conversations/")) return {
          documents: [fixtureChat], total: 1,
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
    else if (path === "/v1/users/staff/status") { if (rejectStatus) throw new Error("status unavailable"); staff.status = payload.status; }
    else if (path === "/v1/users/staff/sessions" && method === "delete") { if (rejectSessions) throw new Error("sessions unavailable"); sessionsRevoked = true; }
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
      body: new URLSearchParams({ id: "staff", actorId: "admin", originalRole: ["superadmin", "admin", "manager", "agent", "viewer"].find(role => staff.labels.includes(`sbh${role}`)) || "", originalActive: String(staff.status), ...fields }),
    }) });
    const { loader: overview } = await server.ssrLoadModule("/app/routes/admin.overview.tsx");
    const { action: loginAction } = await server.ssrLoadModule("/app/routes/admin.login.tsx");
    const attemptLogin = () => loginAction({ request: new Request("http://localhost/admin/login", { method: "POST", headers: { Origin: "http://localhost" }, body: new URLSearchParams({ email: "throttle@example.test", password: "incorrect" }) }) });
    for (let attempt = 0; attempt < 10; attempt++) {
      const failed = await attemptLogin();
      assert.equal(failed.init.status, 401);
      assert.equal(failed.data.email, "throttle@example.test");
      assert.equal(JSON.stringify(failed.data).includes("incorrect"), false);
    }
    const throttled = await attemptLogin();
    assert.equal(throttled.init.status, 429);
    assert.equal(throttled.data.email, "throttle@example.test");
    assert.match(throttled.data.error, /try again in about \d+ minutes?/i);
    assert(Number(throttled.init.headers["Retry-After"]) > 0);
    const { action: contentAction, shouldRevalidate: contentShouldRevalidate } = await server.ssrLoadModule("/app/routes/admin.content-edit.tsx");
    const expiredContent = await contentAction({ request: new Request("http://localhost/admin/content/fixture-post", { method: "POST", headers: { Origin: "http://localhost" }, body: new URLSearchParams({ intent: "save", title: "Unsaved synthetic title" }) }), params: { id: "fixture-post" } });
    assert.equal(expiredContent.init.status, 401);
    assert.equal(expiredContent.data.sessionExpired, true);
    assert.match(expiredContent.data.errors[0], /edits are still here/i);
    assert.equal(contentShouldRevalidate({ actionResult: expiredContent.data, defaultShouldRevalidate: true }), false);
    const { loader: contentLibrary } = await server.ssrLoadModule("/app/routes/admin.content.tsx");
    const libraryRequest = () => new Request("http://localhost/admin/content?view=blog&q=test", { headers: { Cookie: session.split(";")[0] } });
    contentListUnavailable = true;
    assert.equal((await contentLibrary({ request: libraryRequest() })).data.unavailable, true);
    contentListUnavailable = false;
    assert.equal((await contentLibrary({ request: libraryRequest() })).data.unavailable, false);
    const contentSave = (staffId = "admin") => contentAction({ request: new Request("http://localhost/admin/content/fixture-post", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "save", title: "Unsaved title", staffId }) }), params: { id: "fixture-post" } });
    const changedContentAccount = await contentSave("different-user");
    assert.equal(changedContentAccount.init.status, 409);
    assert.equal(changedContentAccount.data.sessionExpired, true);
    const unavailableContent = await contentSave();
    assert.equal(unavailableContent.init.status, 503);
    assert.match(unavailableContent.data.errors[0], /edits are still here/i);
    assert.equal(contentShouldRevalidate({ actionResult: unavailableContent.data, defaultShouldRevalidate: true }), false);
    assert.equal(contentShouldRevalidate({ actionResult: undefined, defaultShouldRevalidate: true }), true);
    missingContent = true;
    const deletedContent = await contentSave();
    assert.equal(deletedContent.init.status, 404);
    assert.match(deletedContent.data.errors[0], /no longer available.*copy your edits/i);
    const overviewRequest = () => overview({ request: new Request("http://localhost/admin", { headers: { Cookie: session.split(";")[0] } }) });
    assert.equal((await overviewRequest()).data.leadTotals.active, 0);
    leadsUnavailable = true;
    const partialOverview = (await overviewRequest()).data;
    assert.equal(partialOverview.leadTotals, null);
    assert.equal(partialOverview.insurance, null);
    assert.equal(partialOverview.activity, null);
    assert.equal(partialOverview.chatConfigured, true);
    assert.equal(partialOverview.chat.open, 0);
    leadsUnavailable = false;
    assert.equal((await overviewRequest()).data.leadTotals.active, 0);
    leadFixture = true;
    fixtureLead.$createdAt = "not-a-date";
    const badDateOverview = (await overviewRequest()).data;
    assert.equal(badDateOverview.leadTotals.active, 1);
    assert.equal(badDateOverview.missingDates, 1);
    assert.equal(badDateOverview.activity.reduce((total, day) => total + day.count, 0), 0);
    fixtureLead.$createdAt = "2026-11-01T12:00:00Z";
    const { loader: directory } = await server.ssrLoadModule("/app/routes/admin.dashboard.tsx");
    const { loader: leadLoader, action: leadAction, shouldRevalidate: leadShouldRevalidate } = await server.ssrLoadModule("/app/routes/admin.lead.tsx");
    const expiredSave = await leadAction({ request: new Request("http://localhost/admin/leads/fixture-lead", { method: "POST", headers: { Origin: "http://localhost" }, body: new URLSearchParams({ intent: "save", notes: "Unsaved synthetic note" }) }), params: { id: "fixture-lead" } });
    assert.equal(expiredSave.init.status, 401);
    assert.equal(expiredSave.data.sessionExpired, true);
    assert.match(expiredSave.data.error, /entries are still here/i);
    assert.equal(leadShouldRevalidate({ actionResult: expiredSave.data, defaultShouldRevalidate: true }), false);
    const directoryData = (await directory({ request: new Request("http://localhost/admin/leads?assignedTo=staff", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal(directoryData.staffUnavailable, true);
    assert.equal(directoryData.leads[0].assignedTo, "staff");
    assert.equal(directoryData.filters.assignedTo, "staff");
    const deletedView = (await directory({ request: new Request("http://localhost/admin/leads?status=deleted&notice=deleted", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal(deletedView.notice, "Lead moved to Deleted.");
    assert.equal(new URLSearchParams(deletedView.query).has("notice"), false);
    leadsUnavailable = true;
    const unavailableResults = (await directory({ request: new Request("http://localhost/admin/leads?assignedTo=staff&q=example", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal(unavailableResults.leadsUnavailable, true);
    assert.equal(unavailableResults.filters.assignedTo, "staff");
    assert.equal(unavailableResults.filters.q, "example");
    leadsUnavailable = false;
    const recoveredResults = (await directory({ request: new Request("http://localhost/admin/leads?assignedTo=staff&q=example", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal(recoveredResults.leadsUnavailable, false);
    assert.equal(recoveredResults.query, unavailableResults.query);
    const leadRequest = new Request("http://localhost/admin/leads/fixture-lead", { headers: { Cookie: session.split(";")[0] } });
    assert.equal((await leadLoader({ request: leadRequest, params: { id: "fixture-lead" } })).data.staffUnavailable, true);
    fixtureLead.kind = "insurance";
    const missingPolicy = (await leadLoader({ request: leadRequest, params: { id: "fixture-lead" } })).data;
    assert.equal(missingPolicy.insurance, null);
    assert.equal(missingPolicy.insuranceError, true);
    rejectInsuranceRead = true;
    const unavailablePolicy = (await leadLoader({ request: leadRequest, params: { id: "fixture-lead" } })).data;
    assert.equal(unavailablePolicy.lead.id, "fixture-lead");
    assert.equal(unavailablePolicy.insuranceError, true);
    rejectInsuranceRead = false;
    const { sealInsurance } = await server.ssrLoadModule("/app/lib/insurance-crypto.server.ts");
    insurancePayload = sealInsurance({ patientName: "Synthetic Patient", coverageAuthorization: true });
    const recoveredPolicy = (await leadLoader({ request: leadRequest, params: { id: "fixture-lead" } })).data;
    assert.equal(recoveredPolicy.insuranceError, false);
    assert.equal(recoveredPolicy.insurance.patientName, "Synthetic Patient");
    assert.equal(JSON.stringify(recoveredPolicy.lead).includes(insurancePayload), false);
    fixtureLead.memberId = "fixture-private-id";
    admin.labels = ["sbhviewer"];
    const readsBeforeViewer = insuranceReads;
    const viewerPolicy = (await leadLoader({ request: leadRequest, params: { id: "fixture-lead" } })).data;
    assert.equal(insuranceReads, readsBeforeViewer);
    assert.equal(viewerPolicy.insuranceRestricted, true);
    assert.equal(viewerPolicy.insuranceError, false);
    assert.equal(viewerPolicy.lead.memberId, undefined);
    admin.labels = ["sbhadmin"];
    assert.equal((await leadLoader({ request: leadRequest, params: { id: "fixture-lead" } })).data.lead.memberId, "fixture-private-id");
    delete fixtureLead.memberId;
    fixtureLead.kind = "inquiry";
    const saveRequest = new Request("http://localhost/admin/leads/fixture-lead", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "save", status: "contacted", notes: "Synthetic note", revision: fixtureLead.$updatedAt, staffId: "admin" }) });
    assert.equal((await leadAction({ request: saveRequest, params: { id: "fixture-lead" } })).data.saved, true);
    assert.equal(fixtureLead.assignedTo, "staff");
    const leadSave = fields => leadAction({ request: new Request("http://localhost/admin/leads/fixture-lead", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "save", status: "contacted", notes: "Unsaved note", revision: fixtureLead.$updatedAt, staffId: "admin", ...fields }) }), params: { id: "fixture-lead" } });
    const changedLeadAccount = await leadSave({ staffId: "different-user" });
    assert.equal(changedLeadAccount.init.status, 409);
    assert.equal(changedLeadAccount.data.sessionExpired, true);
    assert.equal(fixtureLead.notes, "Synthetic note");
    const staleLead = await leadSave({ revision: "2026-01-01T00:00:00Z" });
    assert.equal(staleLead.init.status, 409);
    assert.match(staleLead.data.error, /record changed.*entries are still here/i);
    assert.equal(staleLead.data.conflict, true);
    assert.equal(leadShouldRevalidate({ actionResult: staleLead.data, defaultShouldRevalidate: true }), false);
    assert.equal(leadShouldRevalidate({ actionResult: undefined, defaultShouldRevalidate: true }), true);
    assert.equal(fixtureLead.notes, "Synthetic note");
    rejectLeadRead = true;
    const unreadableLead = await leadSave({});
    assert.equal(unreadableLead.init.status, 503);
    assert.match(unreadableLead.data.error, /entries are still here/i);
    rejectLeadRead = false;
    const unavailableDirectory = await leadSave({ assignedTo: "admin" });
    assert.equal(unavailableDirectory.init.status, 503);
    assert.match(unavailableDirectory.data.error, /representative.*changes are still here/i);
    staffDirectoryAvailable = true;
    const invalidRepresentative = await leadSave({ assignedTo: "missing" });
    assert.equal(invalidRepresentative.init.status, 400);
    assert.match(invalidRepresentative.data.error, /select an active representative/i);
    staffDirectoryAvailable = false;
    rejectLeadWrite = true;
    const unavailableLead = await leadSave({});
    assert.equal(unavailableLead.init.status, 503);
    assert.match(unavailableLead.data.error, /could not confirm.*entries are still here/i);
    assert.equal(fixtureLead.notes, "Synthetic note");
    for (const intent of ["delete", "restore"]) {
      fixtureLead.status = intent === "restore" ? "deleted" : "contacted";
      const result = await leadSave({ intent, confirm: "on" });
      assert.equal(result.init.status, 503);
      assert.match(result.data.error, /could not confirm the lead's status/i);
      assert.equal(fixtureLead.status, intent === "restore" ? "deleted" : "contacted");
    }
    rejectLeadWrite = false;
    assert.equal((await leadSave({ intent: "delete", confirm: "on" })).init.status, 409);
    const restoredLead = await leadSave({ intent: "restore" });
    assert.equal(restoredLead.data.restored, true);
    assert.equal(fixtureLead.status, "new");
    fixtureLead.status = "contacted";
    assert.equal((await leadSave({ intent: "restore" })).init.status, 409);
    assert.equal(fixtureLead.status, "contacted");
    const { loader: exportLeads } = await server.ssrLoadModule("/app/routes/admin.export.ts");
    const exportRequest = new Request("http://localhost/admin/export?scope=leads&assignedTo=staff", { headers: { Cookie: session.split(";")[0] } });
    const csv = await exportLeads({ request: exportRequest });
    assert.equal(csv.status, 200);
    assert.match(await csv.text(), /Assigned \(name unavailable\)/);
    leadFixture = false;
    alertFixtures = true;
    const { loader: chatLoader, action: chatAction } = await server.ssrLoadModule("/app/routes/admin.chat.tsx");
    const expiredChat = await chatAction({ request: new Request("http://localhost/admin/chat", { method: "POST", headers: { Origin: "http://localhost" }, body: new URLSearchParams({ intent: "send", id: "chat", body: "Synthetic unsent reply" }) }) });
    assert.equal(expiredChat.init.status, 401);
    assert.equal(expiredChat.data.sessionExpired, true);
    assert.match(expiredChat.data.error, /reply was not sent/i);
    const chatRequest = new Request("http://localhost/admin/chat?id=chat", { headers: { Cookie: session.split(";")[0] } });
    const chatData = (await chatLoader({ request: chatRequest })).data;
    assert.equal(chatData.staffUnavailable, true);
    assert.equal(chatData.selected.$id, "chat");
    assert.equal(chatData.messages.length, 1);
    const filteredChat = async queue => (await chatLoader({ request: new Request(`http://localhost/admin/chat?status=all&queue=${encodeURIComponent(queue)}`, { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal((await filteredChat("staff:admin")).conversations.length, 1);
    assert.equal((await filteredChat("staff:admin")).counts.all, 1);
    const otherStaffChats = await filteredChat("staff:staff");
    assert.equal(otherStaffChats.conversations.length, 0);
    assert.deepEqual(otherStaffChats.counts, { all: 0, open: 0, closed: 0, deleted: 0 });
    const noSearchMatches = (await chatLoader({ request: new Request("http://localhost/admin/chat?q=does-not-match", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.deepEqual(noSearchMatches.counts, { all: 0, open: 0, closed: 0, deleted: 0 });
    assert.equal((await filteredChat("staff:invalid/value")).queue, "all");
    rejectMessageList = true;
    const unavailableHistory = (await chatLoader({ request: new Request("http://localhost/admin/chat?id=chat", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal(unavailableHistory.messagesUnavailable, true);
    assert.equal(unavailableHistory.selected.$id, "chat");
    rejectMessageList = false;
    rejectChatList = true;
    const unavailableInbox = (await chatLoader({ request: new Request("http://localhost/admin/chat?id=chat", { headers: { Cookie: session.split(";")[0] } }) })).data;
    assert.equal(unavailableInbox.conversationsUnavailable, true);
    assert.equal(unavailableInbox.selected, null);
    rejectChatList = false;
    const changedAccountReply = await chatAction({ request: new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "send", id: "chat", staffId: "different-user", body: "Unsent synthetic reply", messageId: "fixture-changed-account" }) }) });
    assert.equal(changedAccountReply.init.status, 409);
    assert.equal(changedAccountReply.data.sessionExpired, true);
    assert.equal(sentChatMessage, false);
    const replyRequest = new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "send", id: "chat", staffId: "admin", body: "Synthetic reply", messageId: "fixture-message" }) });
    assert.equal((await chatAction({ request: replyRequest })).data.ok, true);
    assert.equal(sentChatMessage, true);
    rejectChatRead = true;
    const failedReply = await chatAction({ request: new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "send", id: "chat", staffId: "admin", body: "Unsent draft", messageId: "fixture-draft" }) }) });
    assert.equal(failedReply.init.status, 503);
    assert.match(failedReply.data.error, /draft has been kept/i);
    rejectChatRead = false;
    for (const intent of ["claim", "assign", "close", "reopen", "trash", "restore"]) {
      const before = { ...fixtureChat };
      const result = await chatAction({ request: new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent, id: "chat", staffId: "different-user", assignedTo: "" }) }) });
      assert.equal(result.init.status, 409, intent);
      assert.equal(result.data.sessionExpired, true, intent);
      assert.deepEqual(fixtureChat, before, intent);
    }
    const chatChange = intent => chatAction({ request: new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent, id: "chat", staffId: "admin" }) }) });
    rejectSignal = true;
    const closedChat = await chatChange("close");
    assert.equal(closedChat.data.ok, true);
    assert.match(closedChat.data.notice, /conversation closed/i);
    assert.equal(closedChat.data.conversationId, "chat");
    assert.equal(fixtureChat.status, "closed");
    const closedReply = await chatAction({ request: new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "send", id: "chat", staffId: "admin", body: "Unsent synthetic reply", messageId: "fixture-closed" }) }) });
    assert.equal(closedReply.init.status, 409);
    assert.equal(closedReply.data.refresh, true);
    assert.match(closedReply.data.error, /conversation is closed/i);
    const staleClose = await chatChange("close");
    assert.equal(staleClose.init.status, 409);
    assert.equal(staleClose.data.refresh, true);
    rejectSignal = false;
    const reopenedChat = await chatChange("reopen");
    assert.equal(reopenedChat.data.ok, true);
    assert.match(reopenedChat.data.notice, /conversation reopened/i);
    assert.equal(reopenedChat.data.conversationId, "chat");
    const staleRestore = await chatChange("restore");
    assert.equal(staleRestore.init.status, 409);
    assert.equal(staleRestore.data.refresh, true);
    assert.equal((await chatChange("reopen")).init.status, 409);
    assert.equal(fixtureChat.status, "open");
    fixtureChat.status = "deleted";
    assert.equal((await chatChange("trash")).init.status, 409);
    fixtureChat.status = "open";
    rejectChatWrite = true;
    assert.equal((await chatChange("close")).init.status, 503);
    assert.equal(fixtureChat.status, "open");
    rejectChatWrite = false;
    fixtureChat.leadId = "fixture-lead";
    rejectLeadWrite = true;
    const assignRequest = new Request("http://localhost/admin/chat", { method: "POST", headers: { Cookie: session.split(";")[0], Origin: "http://localhost" }, body: new URLSearchParams({ intent: "assign", id: "chat", assignedTo: "", staffId: "admin" }) });
    const partialAssignment = await chatAction({ request: assignRequest });
    assert.equal(partialAssignment.init.status, 503);
    assert.equal(partialAssignment.data.partial, true);
    assert.equal(partialAssignment.data.conversationId, "chat");
    assert.equal(partialAssignment.data.leadId, "fixture-lead");
    assert.match(partialAssignment.data.error, /Conversation: Synthetic/);
    assert.match(partialAssignment.data.error, /conversation assignment was saved.*inquiry could not be updated/i);
    assert.equal(fixtureChat.assignedTo, "");
    assert.equal(fixtureLead.assignedTo, "staff");
    const authenticated = request => {
      const headers = new Headers(request.headers);
      headers.set("Cookie", session.split(";")[0]);
      headers.set("Origin", "http://localhost");
      return new Request(request, { headers });
    };
    const router = createMemoryRouter([{
      id: "chat", path: "/admin/chat",
      loader: ({ request }) => chatLoader({ request: authenticated(request) }),
      action: ({ request }) => chatAction({ request: authenticated(request) }),
    }], { initialEntries: ["/admin/chat?id=chat"] });
    if (!router.state.initialized) await new Promise(resolve => {
      const unsubscribe = router.subscribe(state => { if (state.initialized) { unsubscribe(); resolve(); } });
    });
    const form = new FormData();
    form.set("intent", "assign"); form.set("id", "chat"); form.set("assignedTo", ""); form.set("staffId", "admin");
    await router.navigate("/admin/chat?id=chat", { formMethod: "post", formData: form });
    assert.equal(router.state.actionData.chat.partial, true);
    await router.revalidate();
    assert.equal(router.state.actionData, null);
    assert.equal(router.state.loaderData.chat.selected.assignedTo, "");
    router.dispose();
    rejectLeadWrite = false;
    fixtureChat.assignedTo = "admin";
    fixtureChat.leadId = "";
    alertFixtures = false;
    for (const intent of ["create", "name", "update", "password", "delete"]) {
      const before = { ...staff, labels: [...staff.labels] };
      const result = await submit({ intent, actorId: "different-user", name: "Synthetic", email: "synthetic@example.test", password: "fixture-password-only", role: "agent", confirmEmail: staff.email, confirmDelete: "on" });
      assert.equal(result.init.status, 409, intent);
      assert.equal(result.data.sessionExpired, true, intent);
      assert.deepEqual(staff, before, intent);
    }
    const expiredStaff = await action({ request: new Request(url, { method: "POST", headers: { Origin: "http://localhost" }, body: new URLSearchParams({ intent: "create", actorId: "admin" }) }) });
    assert.equal(expiredStaff.init.status, 401);
    assert.equal(expiredStaff.data.sessionExpired, true);
    const create = { intent: "create", name: "Test Staff", email: "test@example.test", password: "fixture-password-only", role: "agent" };
    assert.match((await submit(create)).data.success, /account created/i);
    creationFailure = "role";
    assert((await submit(create)).data.error);
    assert.equal(cleanupAttempted, true);
    cleanupAttempted = false;
    creationFailure = "cleanup";
    const partialCreate = await submit(create);
    assert.equal(partialCreate.init.status, 503);
    assert.equal(partialCreate.data.partial, true);
    assert.match(partialCreate.data.error, /account may still exist/i);
    assert.match(partialCreate.data.error, /test@example\.test/);
    assert.equal(cleanupAttempted, true);
    creationFailure = "";
    assert.equal((await submit({ intent: "name", name: "After" })).data.success, "Staff name updated.");
    assert.equal(staff.name, "After");
    const staleAccess = await submit({ intent: "update", role: "viewer", originalRole: "manager", originalActive: "true" });
    assert.equal(staleAccess.init.status, 409);
    assert.equal(staleAccess.data.refresh, true);
    assert.deepEqual(staff.labels, ["sbhagent"]);
    const staleStatus = await submit({ intent: "update", role: "viewer", originalActive: String(!staff.status) });
    assert.equal(staleStatus.init.status, 409);
    assert.equal(staleStatus.data.refresh, true);
    staff.labels.push("sbh-training-complete", "external-label");
    assert.match((await submit({ intent: "update", role: "viewer" })).data.success, /access updated/);
    assert.deepEqual(staff.labels, ["sbh-training-complete", "external-label", "sbhviewer"]);
    assert.equal(staff.status, false);
    assert.equal(sessionsRevoked, true);
    sessionsRevoked = false;
    const unchangedAccess = await submit({ intent: "update", role: "viewer" });
    assert.match(unchangedAccess.data.success, /No access changes/);
    assert.equal(sessionsRevoked, false);
    rejectSessions = true;
    const partialPassword = await submit({ intent: "password", password: "fixture-password-only" });
    assert.equal(partialPassword.init.status, 503);
    assert.equal(partialPassword.data.passwordChanged, true);
    assert.match(partialPassword.data.error, /password changed.*sessions could not be signed out/i);
    assert.match(partialPassword.data.error, /staff@example\.com/);
    const partialAccess = await submit({ intent: "update", role: "agent", active: "on" });
    assert.equal(partialAccess.init.status, 503);
    assert.equal(partialAccess.data.partial, true);
    assert.match(partialAccess.data.error, /Role and account status changed.*sessions/i);
    assert.match(partialAccess.data.error, /staff@example\.com/);
    staffDirectoryAvailable = true;
    const { loader: staffLoader } = await server.ssrLoadModule("/app/routes/admin.staff.tsx");
    assert.equal((await staffLoader({ request: authenticated(new Request("http://localhost/admin/staff")) })).data.staffUnavailable, false);
    staffDirectoryAvailable = false;
    assert.equal((await staffLoader({ request: authenticated(new Request("http://localhost/admin/staff")) })).data.staffUnavailable, true);
    staffDirectoryAvailable = true;
    const staffRouter = createMemoryRouter([{
      id: "staff", path: "/admin/staff",
      loader: ({ request }) => staffLoader({ request: authenticated(request) }),
      action: ({ request }) => action({ request: authenticated(request) }),
    }], { initialEntries: ["/admin/staff"] });
    if (!staffRouter.state.initialized) await new Promise(resolve => {
      const unsubscribe = staffRouter.subscribe(state => { if (state.initialized) { unsubscribe(); resolve(); } });
    });
    const accessForm = new FormData();
    accessForm.set("actorId", "admin"); accessForm.set("originalRole", "agent"); accessForm.set("originalActive", "true"); accessForm.set("intent", "update"); accessForm.set("id", "staff"); accessForm.set("role", "viewer"); accessForm.set("active", "on");
    await staffRouter.navigate("/admin/staff", { formMethod: "post", formData: accessForm });
    assert.equal(staffRouter.state.actionData.staff.partial, true);
    await staffRouter.revalidate();
    assert.equal(staffRouter.state.actionData, null);
    assert.equal(staffRouter.state.loaderData.staff.staff.find(member => member.id === "staff").role, "viewer");
    assert.equal(staffRouter.state.loaderData.staff.staff.find(member => member.id === "staff").active, true);
    staffRouter.dispose();
    staffDirectoryAvailable = false;
    rejectSessions = false;
    rejectStatus = true;
    sessionsRevoked = false;
    const partialStatus = await submit({ intent: "update", role: "viewer" });
    assert.equal(partialStatus.init.status, 503);
    assert.equal(partialStatus.data.partial, true);
    assert.match(partialStatus.data.error, /role changed.*status could not be updated/i);
    assert.match(partialStatus.data.error, /staff@example\.com/);
    assert.equal(sessionsRevoked, true);
    rejectStatus = false;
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
    const blockedDeletion = await submit(confirmation);
    assert.match(blockedDeletion.data.error, /Reassign/);
    assert.deepEqual(blockedDeletion.data.handover, { id: "staff", leads: 0, deletedLeads: 0, insurance: 0, deletedInsurance: 0, chats: 1, deletedChats: 0 });
    assert.equal(removed, false);
    assigned = false;
    assert.match((await submit(confirmation)).data.success, /account deleted/);
    assert.equal(removed, true);

    // Exercise the authenticated feed with all three event sources in the same poll.
    const { loader } = await server.ssrLoadModule("/app/routes/api.admin-notifications.ts");
    const { loader: sessionCheck } = await server.ssrLoadModule("/app/routes/api.admin-session.ts");
    const missingSession = await sessionCheck({ request: new Request("http://localhost/api/admin/session") });
    assert.equal(missingSession.init.status, 401);
    assert.match(missingSession.init.headers["Cache-Control"], /no-store/);
    const activeSession = await sessionCheck({ request: new Request("http://localhost/api/admin/session", { headers: { Cookie: session.split(";")[0] } }) });
    assert.equal(activeSession.data.active, true);
    assert.equal(activeSession.data.userId, "admin");
    const expiredFeed = await loader({ request: new Request("http://localhost/api/admin/notifications") });
    assert.equal(expiredFeed.init.status, 401);
    assert.match(expiredFeed.init.headers["Cache-Control"], /no-store/);
    const fetchEvents = () => loader({ request: new Request("http://localhost/api/admin/notifications", {
      headers: { Cookie: session.split(";")[0] },
    }) });
    alertFixtures = true;
    const combined = (await fetchEvents()).data;
    assert.equal(combined.userId, "admin");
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
