import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createServer } from "vite";
import { createSampleAPI } from "./fixtures/workspace-api.mjs";
import { articleSlug, insertArticleLink, sectionFieldError } from "../app/lib/editor-workflow.ts";
import { matchesPublished, publicCopy } from "../app/lib/content.types.ts";

test("article links, slugs, fixed text shape and internal review notes", () => {
  assert.equal(articleSlug("   A family’s guía — 2026"), "a-familys-guia-2026");
  assert.equal(articleSlug("x".repeat(300)).length, 169);
  assert.deepEqual(insertArticleLink("Learn here.", 6, 10, "more", "/contact"), {
    text: "Learn [more](/contact).",
    caret: 22,
  });
  for (const unsafe of ["javascript:foo", "//example.test", "https://name:pwd@example.test"])
    assert.ok(insertArticleLink("", 0, 0, "Here", unsafe).error);
  assert.ok(insertArticleLink("a".repeat(5999), 1, 1, "Full", "/").error);
  const src = { type: "list", text: "Low ratio\nVisits" };
  assert.equal(sectionFieldError("page-home", 0, src, src, src), "");
  assert.ok(sectionFieldError("page-home", 0, { ...src, text: "One line" }, src, src));
  assert.ok(sectionFieldError("page-home", 0, { ...src, text: "   " }, src, src));
  const old = { reviewNotes: "Never send this", title: "Title" };
  assert.equal(publicCopy(old).reviewNotes, "");
  assert.equal(old.reviewNotes, "Never send this");
  assert.ok(matchesPublished({ draft: old, published: publicCopy(old) }));
});

test("workspace lifecycle through the installed Appwrite SDK on loopback", async (t) => {
  const before = { ...process.env };
  process.env.SESSION_SECRET = randomBytes(48).toString("base64url");
  const sample = await createSampleAPI();
  Object.assign(process.env, sample.env);
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, ws: false },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
  });
  t.after(async () => {
    await vite.close();
    await sample.stop();
    for (const key of [...Object.keys(sample.env), "SESSION_SECRET"]) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  });
  const load = (name) => vite.ssrLoadModule("/app/routes/" + name);
  const [login, staff, account, chat, lead, notify, dir, csv, lib, editor, storage] = await Promise.all(
    [
      "admin.login.tsx",
      "admin.staff.tsx",
      "admin.account.tsx",
      "admin.chat.tsx",
      "admin.lead.tsx",
      "api.admin-notifications.ts",
      "admin.dashboard.tsx",
      "admin.export.ts",
      "admin.content.tsx",
      "admin.content-edit.tsx",
    ]
      .map(load)
      .concat(vite.ssrLoadModule("/app/lib/content.server.ts")),
  );
  const url = "http://localhost";
  function invoke(route, cookie, path, form, params = {}) {
    const request = new Request(url + path, {
      headers: { Origin: url, ...(cookie ? { Cookie: cookie } : {}) },
      ...(form ? { method: "POST", body: new URLSearchParams(form) } : {}),
    });
    return route[form ? "action" : "loader"]({ request, params });
  }
  async function session(email, password = sample.password) {
    const result = await invoke(login, null, "/admin/login", { email, password });
    assert.equal(result.status, 302, JSON.stringify(result.data));
    return result.headers.get("Set-Cookie").split(";")[0];
  }
  const owner = await session("morgan.bell@example.invalid"),
    manager = await session("rory.smith@example.invalid");
  const agent = await session("chris.howard@example.invalid"),
    viewer = await session("ari.santos@example.invalid");
  const staffAction = async (fields) =>
    (await invoke(staff, owner, "/admin/staff", { actorId: "superadmin", ...fields })).data;
  const roster = async () => (await invoke(staff, owner, "/admin/staff")).data.staff;
  const denied = (e) => e instanceof Response && e.status === 403;
  await t.test(
    "one event for each channel, no names or protected fields, role filtering and no staff echoes",
    async () => {
      const feed = async (who) => (await invoke(notify, who, "/api/admin/notifications")).data;
      const base = await feed(owner);
      sample.arrivals();
      const next = await feed(owner);
      const delta = next.events.filter((e) => !base.events.some((x) => x.id === e.id));
      assert.deepEqual(delta.map((e) => e.kind).sort(), ["chat", "inquiry", "insurance"]);
      assert.deepEqual(next.delayed, []);
      assert.doesNotMatch(JSON.stringify(next), /TEST-|@|Jordan W|1983-04/);
      const rep = await feed(agent);
      assert.equal(
        rep.events.some((e) => e.to.includes("preview-1002")),
        false,
      );
      assert.equal(
        rep.events.some((e) => e.to.endsWith("c1000")),
        true,
      );
    },
  );
  await t.test(
    "create, rename, grant access, revoke sessions, block self-deletion, reset and remove",
    async () => {
      await assert.rejects(invoke(staff, manager, "/admin/staff"), denied);
      const email = "sample.person@example.invalid",
        password = "local-test-only-9876";
      assert.ok(
        (
          await staffAction({
            intent: "create",
            name: "Sample Person",
            email,
            password,
            confirmation: password,
            role: "viewer",
          })
        ).success,
      );
      const row = (await roster()).find((s) => s.email === email);
      const temporary = await session(email, password);
      const id = row.id;
      assert.ok(
        (await staffAction({ id, intent: "name", previousName: "Sample Person", name: "Sample Teammate" }))
          .success,
      );
      assert.equal((await roster()).find((s) => s.id === id).name, "Sample Teammate");
      assert.equal(
        (await staffAction({ id, intent: "name", previousName: "Sample Person", name: "Stale edit" }))
          .refresh,
        true,
      );
      const update = {
        id,
        intent: "update",
        originalRole: "viewer",
        originalActive: "true",
        active: "on",
        role: "agent",
      };
      assert.ok((await staffAction(update)).success);
      assert.equal((await roster()).find((s) => s.id === id).role, "agent");
      assert.equal((await invoke(notify, temporary, "/api/admin/notifications")).init.status, 401);
      assert.ok((await staffAction(update)).refresh);
      assert.ok(
        (
          await staffAction({
            id,
            intent: "password",
            password: sample.password,
            confirmation: "not-a-match",
          })
        ).error,
      );
      assert.ok(
        (
          await staffAction({
            id,
            intent: "password",
            password: sample.password,
            confirmation: sample.password,
          })
        ).success,
      );
      assert.ok(await session(email));
      assert.ok(
        (await staffAction({ id, intent: "delete", confirmEmail: email, confirmDelete: "on" })).success,
      );
      assert.equal(
        (await roster()).find((s) => s.id === id),
        undefined,
      );
      const block = (await invoke(staff, owner, "/admin/staff?member=agent&panel=removal")).data.handover;
      assert.ok(block.insurance > 0);
      const reject = await staffAction({
        id: "agent",
        intent: "delete",
        confirmEmail: "chris.howard@example.invalid",
        confirmDelete: "on",
      });
      assert.deepEqual(reject.handover, block);
      assert.ok(
        (
          await staffAction({
            id: "superadmin",
            intent: "delete",
            confirmEmail: "morgan.bell@example.invalid",
            confirmDelete: "on",
          })
        ).error,
      );
    },
  );
  await t.test("an active chat cannot crowd out earlier visitor messages in other threads", async () => {
    const read = async () => (await invoke(notify, owner, "/api/admin/notifications")).data;
    const before = await read();
    sample.busyThread();
    const after = await read();
    assert.deepEqual(after.delayed, []);
    assert.ok(after.events.some((e) => e.id === "message:bulk-0"));
    assert.ok(after.events.some((e) => e.to.endsWith("id=c0")));
    assert.deepEqual(after.events.map((e) => e.to).sort(), before.events.map((e) => e.to).sort());
  });
  await t.test(
    "chat owner and lead owner move together, retry is idempotent, reply resolves the waiting alert",
    async () => {
      const send = async (form) =>
        invoke(chat, owner, "/admin/chat?id=c0", { id: "c0", staffId: "superadmin", ...form });
      assert.ok((await send({ intent: "assign", previousOwner: "", assignedTo: "manager" })).data.ok);
      assert.equal(
        (await send({ intent: "assign", previousOwner: "", assignedTo: "agent" })).init.status,
        409,
      );
      const linked = await invoke(lead, manager, "/admin/leads/preview-0", null, { id: "preview-0" });
      assert.equal(linked.data.lead.assignedTo, "manager");
      assert.equal(linked.data.linked.id, "c0");
      await assert.rejects(
        invoke(lead, agent, "/admin/leads/preview-0", null, { id: "preview-0" }),
        (e) => e.status === 404,
      );
      const body = { intent: "send", messageId: "sample-reply", body: "Synthetic reply" };
      assert.ok((await send(body)).data.ok);
      assert.ok((await send(body)).data.ok);
      const feed = await invoke(notify, owner, "/api/admin/notifications");
      assert.equal(
        feed.data.events.some((e) => e.to.endsWith("id=c0")),
        false,
      );
      const room = await invoke(chat, owner, "/admin/chat?id=c0");
      assert.equal(room.data.messages.filter((m) => m.$id === "sample-reply").length, 1);
      assert.ok((await send({ intent: "close" })).data.ok);
      assert.equal((await send({ intent: "send", body: "not sent", messageId: "blocked" })).init.status, 409);
      assert.equal((await send({ intent: "trash" })).status, 302);
      assert.equal((await send({ intent: "restore" })).status, 302);
      assert.ok((await send({ intent: "reopen" })).data.ok);
    },
  );
  await t.test("insurance details, filters and export remain scoped, updates observe revision", async () => {
    const id = "preview-1",
      path = "/admin/leads/" + id;
    const view = async (who) => (await invoke(lead, who, path, null, { id })).data;
    const visible = await view(agent);
    assert.equal(visible.insurance.memberId, "TEST-88631");
    const restricted = await view(viewer);
    assert.equal(restricted.insurance, null);
    assert.doesNotMatch(JSON.stringify(restricted), /TEST-88631|1983-04-22/);
    const save = {
      staffId: "manager",
      intent: "save",
      revision: visible.lead.updatedAt,
      status: "contacted",
      verificationStatus: "verified",
      notes: "Sample follow-up",
    };
    assert.ok((await invoke(lead, manager, path, save, { id })).data.saved);
    assert.equal((await invoke(lead, manager, path, save, { id })).init.status, 409);
    const queue = (await invoke(dir, manager, "/admin/insurance?verification=verified&assignedTo=agent"))
      .data;
    assert.ok(queue.leads.some((l) => l.id === id));
    assert.ok(queue.leads.every((l) => l.kind === "insurance" && l.assignedTo === "agent"));
    assert.equal(
      (await invoke(dir, manager, "/admin/leads")).data.leads.some((row) => row.kind === "insurance"),
      false,
    );
    const file = await invoke(csv, manager, "/admin/export?" + queue.query);
    const text = await file.text();
    assert.match(text, /Alex R\./);
    assert.doesNotMatch(text, /TEST-88631|1983-04-22/);
    await assert.rejects(invoke(csv, viewer, "/admin/export"), denied);
    assert.equal((await invoke(csv, manager, "/admin/export?from=2999-01-01")).status, 400);
  });

  await t.test(
    "a cropped portrait follows its owner and can be removed without affecting anyone else",
    async () => {
      // A 192px solid navy JPEG. No personal image or image-processing dependency in the test suite.
      const photo =
        "data:image/jpeg;base64,/9j/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCADAAMADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFgEBAQEAAAAAAAAAAAAAAAAAAAUG/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AlIDQpQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9k=";
      const profile = async (who) => (await invoke(account, who, "/admin/account")).data.identity;
      const save = async (intent) =>
        (
          await invoke(account, owner, "/admin/account", {
            actorId: "superadmin",
            intent,
            photo,
          })
        ).data;
      assert.ok((await save("photo")).success);
      assert.equal((await profile(owner)).photo, photo);
      assert.equal((await profile(viewer)).photo, undefined);
      assert.ok((await save("remove-photo")).success);
      assert.equal((await profile(owner)).photo, undefined);
    },
  );
  await t.test("personal email, verification and password changes use the active session", async () => {
    const save = async (fields) =>
      (await invoke(account, viewer, "/admin/account", { actorId: "viewer", ...fields })).data;
    const email = "viewer.sample@example.invalid",
      newPassword = "this-is-a-demo-password-1";
    assert.ok(
      (
        await save({
          intent: "email",
          email,
          confirmEmail: email,
          original: "ari.santos@example.invalid",
          currentPassword: sample.password,
        })
      ).success,
    );
    assert.ok((await save({ intent: "request-code", original: email })).success);
    assert.ok((await save({ intent: "verify-email", code: "654321", original: email })).success);
    assert.ok(
      (
        await save({
          intent: "password",
          currentPassword: sample.password,
          password: newPassword,
          confirmPassword: newPassword,
        })
      ).success,
    );
    const changed = await session(email, newPassword);
    const profile = await invoke(account, changed, "/admin/account?section=security");
    assert.equal(profile.data.identity.verified, true);
    assert.doesNotMatch(JSON.stringify(profile.data), /secret|sessionSecret|test-password/);
  });
  await t.test(
    "article drafting, private notes, publishing, archiving, restoring and unpublishing",
    async () => {
      const path = "/resources/sample-article";
      const draft = {
        intent: "save",
        staffId: "manager",
        revision: "new",
        title: "Sample article",
        slug: "sample-article",
        summary: "Sample introduction",
        author: "Sample Author",
        reviewNotes: "editor eyes only",
        body: JSON.stringify([{ type: "paragraph", text: "Only a fixture." }]),
        editorPane: "seo",
      };
      const write = async (id, fields) =>
        invoke(editor, manager, "/admin/content/" + id, { ...draft, ...fields }, { id });
      const created = await write("new", {});
      assert.equal(created.status, 302);
      const target = new URL(created.headers.get("location"), url),
        id = target.pathname.split("/").at(-1);
      assert.equal(target.searchParams.get("pane"), "seo");
      const before = await storage.getContentRecord(id);
      assert.equal(await storage.getPublishedContent(path), undefined);
      const publish = { intent: "publish", revision: before.updatedAt, confirmPublish: "on" };
      assert.ok((await write(id, { ...publish, reviewRequired: "on" })).data.errors.length);
      assert.equal((await write(id, publish)).status, 302);
      assert.equal((await storage.getPublishedContent(path)).reviewNotes, "");
      assert.equal((await storage.getContentRecord(id)).draft.reviewNotes, "editor eyes only");
      assert.doesNotMatch(JSON.stringify(await storage.listPublishedPosts()), /editor eyes only/);
      assert.doesNotMatch(
        JSON.stringify((await invoke(lib, manager, "/admin/content")).data),
        /editor eyes only|Only a fixture/,
      );
      assert.equal((await write(id, publish)).init.status, 409);
      for (const intent of ["archive", "restore", "unpublish"]) {
        const revision = (await storage.getContentRecord(id)).updatedAt;
        assert.equal((await write(id, { revision, intent, confirmVisibility: "on" })).status, 302);
        assert.equal(!!(await storage.getPublishedContent(path)), intent === "restore");
      }
      await assert.rejects(invoke(lib, agent, "/admin/content"), denied);
    },
  );
});
