// Run via npm run test:workspace from the project root. Uses the real routes, SDK
// and React Router with a disposable in-memory API. It never contacts a cloud service.
import { createSampleAPI } from "../fixtures/workspace-api.mjs";
import { createServer } from "vite";
import { JSDOM } from "jsdom";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const realFetch = global.fetch;
process.env.SESSION_SECRET = randomBytes(48).toString("hex");
const sample = await createSampleAPI();
Object.assign(process.env, sample.env);
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, ws: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
});
const url = "http://localhost";
const load = (name) => vite.ssrLoadModule("/app/routes/" + name);
const login = await load("admin.login.tsx");
const logIn = await login.action({
  request: new Request(url + "/admin/login", {
    method: "POST",
    headers: { Origin: url },
    body: new URLSearchParams({ email: "morgan.bell@example.invalid", password: sample.password }),
  }),
});
const cookie = logIn.headers.get("set-cookie").split(";")[0];
const headers = { Origin: url, Cookie: cookie };
const notify = await load("api.admin-notifications.ts");
const { window: w } = new JSDOM(
  '<!doctype html><html lang="en"><head><title>QA</title></head><body><div id="root"></div></body></html>',
  { url, pretendToBeVisual: true },
);
for (const key of [
  "window",
  "document",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "HTMLFormElement",
  "HTMLDialogElement",
  "HTMLButtonElement",
  "HTMLElement",
  "Element",
  "Node",
  "Event",
  "EventTarget",
  "KeyboardEvent",
  "MouseEvent",
  "getComputedStyle",
  "MutationObserver",
  "FormData",
  "File",
  "navigator",
  "localStorage",
  "location",
  "history",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "CustomEvent",
  "URLSearchParams",
  "sessionStorage",
  "HTMLSelectElement",
  "SVGElement",
  "StorageEvent",
])
  Object.defineProperty(globalThis, key, { value: w[key], configurable: true, writable: true });
let confirmCount = 0;
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
w.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
w.HTMLElement.prototype.scrollIntoView = function () {};
w.matchMedia = (q) => ({ matches: false, addEventListener() {}, removeEventListener() {} });
w.confirm = () => {
  confirmCount++;
  return true;
};
w.isSecureContext = true;
w.ResizeObserver = global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
w.scrollTo = () => {};
w.HTMLCanvasElement.prototype.getContext = () => null;
const notifications = [];
let permissionRequests = 0;
w.Notification = global.Notification = class {
  static permission = "default";
  static async requestPermission() {
    permissionRequests++;
    this.permission = "granted";
    return "granted";
  }
  constructor(title, options) {
    notifications.push(options);
    queueMicrotask(() => this.onshow?.());
  }
  close() {}
};
const fire = () => w.dispatchEvent(new w.Event("focus"));
w.document.hasFocus = () => true;
let polls = 0;
global.fetch = async (input, init) => {
  const href = typeof input === "string" ? input : input.url || input.href;
  if (href === "/api/admin/notifications") {
    const r = await notify.loader({ request: new Request(url + href, { headers }) });
    polls++;
    return Response.json(r.data, { status: r.init?.status || 200 });
  }
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(href)) throw Error("external disabled");
  return realFetch(input, init);
};
const { createElement: h } = await import("react");
const { createRoot } = await import("react-dom/client");
const { createMemoryRouter, RouterProvider, useLoaderData, useActionData, useRouteError } =
  await import("react-router");
const { fireEvent, screen } = await import("@testing-library/dom");
const { default: axe } = await import("axe-core");
const root = createRoot(document.getElementById("root"));
let lastResult;
const errors = [];
function ErrorBoundary() {
  let e = useRouteError();
  errors.push(e);
  return h("p", {}, "Exception " + e);
}
async function route(path, file, children) {
  const mod = await load("admin" + (file ? "." + file : "") + ".tsx");
  const adapter =
    (method) =>
    async ({ params, request }) => {
      let target = new URL(request.url);
      const body = method === "action" ? await request.text() : undefined;
      const req = new Request(url + target.pathname + target.search, {
        method: request.method,
        headers: { ...headers, ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
        body,
      });
      const result = await mod[method]({ request: req, params });
      if (body) lastResult = result;
      return result;
    };
  return {
    path,
    children,
    id: file || "shell",
    HydrateFallback: () => null,
    loader: adapter("loader"),
    action: mod.action ? adapter("action") : undefined,
    shouldRevalidate: mod.shouldRevalidate,
    ErrorBoundary,
    Component: () => h(mod.default, { loaderData: useLoaderData(), actionData: useActionData() }),
  };
}
const children = await Promise.all(
  [
    ["staff", "staff"],
    ["content/:id", "content-edit"],
    ["content", "content"],
    ["leads", "dashboard"],
    ["insurance", "insurance"],
    ["account", "account"],
    ["leads/:id", "lead"],
    ["", "overview"],
    ["chat", "chat"],
  ].map((arg) => route(...arg)),
);
const router = createMemoryRouter([await route("/admin", "", children)], {
  initialEntries: ["/admin/insurance"],
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const exists = (t) => document.body.textContent.includes(t);
const until = async (fn, id = "") => {
  for (let i = 0; i < 330; i++) {
    if (errors.length) throw errors[0];
    if (fn()) return;
    await wait(25);
  }
  throw Error("Timeout " + (id || fn.toString()));
};
const nav = async (path) => {
  await router.navigate("/admin" + path);
  await wait(58);
  if (errors.length) throw errors[0];
};
const btn = (str, root = document) =>
  [...root.querySelectorAll("button")].find((x) =>
    typeof str === "string" ? x.textContent.trim() === str : str.test(x.textContent.trim()),
  );
const click = async (el, root = document) => {
  const target = typeof el === "string" || el instanceof RegExp ? btn(el, root) : el;
  if (!target || target.disabled) throw Error("Disabled or missing " + el);
  fireEvent.click(target);
  await wait(26);
};
const input = async (el, value) => {
  const tar = typeof el === "string" ? $(el) : el;
  if (!tar || tar.disabled) throw Error("Disabled or missing " + el);
  fireEvent.change(tar, { target: { value } });
  await wait(10);
};
// jsdom has no layout engine. Verify geometry and contrast separately.
let count = 0;
const violations = new Set();
async function check(id) {
  const r = await axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  count++;
  for (const v of r.violations) {
    const key = v.id + " " + v.nodes[0].target.join("/");
    if (!violations.has(key)) console.log("axe", id, key, v.nodes[0].failureSummary.slice(0, 123));
    violations.add(key);
  }
}
let exit = 0;
try {
  root.render(h(RouterProvider, { router }));
  await until(() => $(".desk-range .desk-input") && polls > 0);
  await check("insurance");
  console.log("insurance", document.querySelector("h1").textContent);
  await click($(".desk-range .desk-input"));
  await check("date");
  await input("dialog input", "2099-12-31");
  assert(btn("Apply dates").disabled);
  await click("Last 7 days");
  await click("Apply dates");
  await until(() => router.state.location.search.includes("from="));
  console.log("dates", router.state.location.search);
  await until(() => btn("Last 7 days") && !$("dialog"));
  await wait(60);
  const before = router.state.location.search;
  const alertAction = () => $(".desk-toolbar .desk-notification-action");
  assert.equal(alertAction().textContent.trim(), "Enable notifications");
  assert.equal(permissionRequests, 0);
  await click(alertAction());
  await until(() => alertAction().textContent.trim() === "Notifications on");
  assert.equal(permissionRequests, 1);
  await click(alertAction());
  await until(() => $("dialog .desk-switch")?.getAttribute("aria-checked") === "true");
  assert.equal(all(".desk-delivery-options input:checked").length, 3);
  await click($("dialog .desk-switch"));
  await click($("dialog button[aria-label=Close]"));
  Notification.permission = "denied";
  fire();
  await until(() => alertAction().textContent.trim() === "Notifications blocked");
  await click(alertAction());
  await until(() => exists("Open the site settings"));
  assert.equal(permissionRequests, 1);
  await click($("dialog button[aria-label=Close]"));
  Notification.permission = "granted";
  fire();
  await until(() => alertAction().textContent.trim() === "Enable notifications");
  await click($(".desk-bell"));

  await until(() => $("dialog .desk-alert-items"));
  await check("drawer");
  await click($("dialog .desk-notification-action"));
  await until(() => alertAction().textContent.trim() === "Notifications on");
  assert.equal(permissionRequests, 1);
  await click("Delivery settings");
  await until(() => $(".desk-switch").getAttribute("aria-checked") === "true");
  await click(all(".desk-delivery-options input")[1]);
  await check("delivery");
  await click("Inbox");
  await click("Mark all read");
  await until(() => $(".desk-bell").getAttribute("aria-label").includes("0 unread"));
  await click($("dialog button[aria-label=Close]"));
  assert.equal(router.state.location.search, before);
  sample.arrivals();
  fire();
  await until(() => notifications.length === 2);
  assert.deepEqual(notifications.map((n) => n.body).sort(), ["New chat activity", "New website inquiry"]);
  await until(() => $(".desk-bell").getAttribute("aria-label").includes("3 unread"));
  console.log("alerts passed");

  const posted = async (item, root = document) => {
    lastResult = null;
    await click(item, root);
    await until(
      () =>
        lastResult &&
        router.state.navigation.state === "idle" &&
        Array.from(router.state.fetchers.values()).every((f) => f.state === "idle"),
      "post " + item,
    );
    await wait(88);
  };
  await nav("");
  await check("overview");
  await nav("/account");
  await check("profile");
  await input("input[name=name]", "Taylor Bell");
  await posted("Save name");
  await until(() => exists("Display name updated."));
  assert($(".desk-identity").textContent.includes("Taylor Bell"));
  await nav("/account?section=security");
  await check("account security");
  await input("input[name=email]", "taylor.bell@example.invalid");
  await input("input[name=confirmEmail]", "taylor.bell@example.invalid");
  await input(all("[name=currentPassword]").at(-1), sample.password);
  await posted("Change email");
  await until(() => exists("Sign-in email changed."));
  await nav("/account");
  await posted("Send verification code");
  await input("[name=code]", "654321");
  await posted("Verify email");
  await until(() => exists("Email address verified."));
  assert(!$("input[name=code]"));
  await nav("/account?section=access");
  await check("account permissions");
  await nav("/staff");
  await check("team");
  await nav("/staff?member=new");
  await check("create staff");
  const changePassword = async () => {
    for (const key of ["password", "confirmation"]) await input("[name=" + key + "]", "test-only-password");
  };
  await input("[name=name]", "Example Staff");
  await input("[name=email]", "new.staff@example.invalid");
  await input("[name=role]", "manager");
  await changePassword();
  await posted("Create account");
  await until(() => exists("Staff account created."));
  for (const name of ["name", "email", "password", "confirmation"])
    assert.equal($("[name=" + name + "]").value, "");
  assert.equal($("[name=role]").value, "agent");
  await nav("/staff?member=viewer");
  await check("role");
  await input("[name=name]", "Renamed Staff");
  await posted("Save name");
  await until(() => exists("Staff name updated."));
  await input("[name=role]", "manager");
  await posted("Save access");
  await until(() => exists("Staff access updated."));
  assert.equal($("[name=role]").value, "manager");
  assert(btn("Save access").disabled);
  await input("[name=role]", "admin");
  await click(all("input[type=checkbox]").at(-1));
  await posted("Save access");
  await until(() => exists("Administrator access"));
  assert(exists("Staff access updated."));
  await nav("/staff?member=viewer&panel=security");
  await check("password");
  await changePassword();
  await posted("Reset password");
  assert(exists("signed out"));
  assert.equal($("[name=password]").value, "");
  assert.equal($("[name=confirmation]").value, "");
  await nav("/staff?member=viewer&panel=removal");
  await check("removal");
  console.log("staff passed");

  await nav("/content");
  await check("content");
  await nav("/content?view=blog");
  await check("blog");
  await nav("/content/new");
  await check("new");
  await input("#doc-title", "Sunny morning test");
  assert.equal($("#doc-slug").value, "sunny-morning-test");
  await input("#doc-summary", "Here is our introduction.");
  await input("#block-0", "First paragraph.");
  await click("Add heading");
  await input("#block-1", "New heading");
  await click($('[aria-label="Move block 2 up"]'));
  assert.equal($("#block-0").value, "New heading");
  await click($('[aria-label="Remove block 2"]'));
  assert(!$("#block-1"));
  await click("Undo removal");
  assert.equal($("#block-1").value, "First paragraph.");
  await click("Details & review");
  await input(screen.getByLabelText(/^Author/), "Example staff");
  await check("editor details");
  await click("Search & sharing");
  await check("editor SEO");
  await posted("Save draft");
  await until(() => exists("Draft saved."));
  await click("Review & publish");
  await click($("dialog input[type=checkbox]"));
  await check("publish");
  await posted("Publish article");
  await until(() => exists("Changes published"));
  console.log("CMS publishing passed");
  await nav("/content/page-home");
  await check("home editor");
  const field = $("[id^=page-field-]");
  const beforeCopy = field.value;
  await input(field, "");
  await click("Save draft");
  assert($("[role=alert]"));
  await input(field, beforeCopy);
  await until(() => btn("Save draft").disabled);
  await input(field, beforeCopy + "!");
  await posted("Save draft");
  await until(() => exists("Draft saved."));
  await nav("/content/page-treatment-experience?section=week");
  await check("sample week editor");
  const editDay = day => click(all(".desk-edit-week button")[day]);
  assert.equal(all(".desk-edit-week button").length, 5);
  assert.equal(all(".desk-experience-entry textarea").length, 6);
  await editDay(1);
  const afternoon = () => all(".desk-experience-entry textarea")[4];
  assert.equal(afternoon().value, "Yoga");
  await input(afternoon(), "");
  assert.equal(afternoon().getAttribute("aria-invalid"), "true");
  await editDay(3);
  assert.equal(afternoon().value, "Guided Meditation");
  await editDay(1);
  assert.equal(afternoon().value, "");
  await input(afternoon(), "One\nactivity");
  assert.equal(afternoon().value, "One activity");
  const days = JSON.parse($("input[name=body]").value).slice(-5);
  assert(days.every(day => day.text.split("\n").length === 6));
  assert.equal(days[1].text.split("\n")[4], "One activity");
  await click($('[aria-label="Undo changes to Tuesday"]'));
  assert.equal(afternoon().value, "Yoga");
  await until(() => btn("Save draft").disabled);
  console.log("CMS pages and weekday editing passed");
  await nav("/leads/preview-1");
  await check("request");
  await click("Show identifiers");
  assert(btn("Hide identifiers"));
  Object.defineProperty(document, "hidden", { value: true, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
  await until(() => btn("Show identifiers"));
  Object.defineProperty(document, "hidden", { value: false, configurable: true });
  await input("textarea[name=notes]", "Updated verification task");
  await posted("Save changes");
  await until(() => exists("Changes saved."));
  await nav("/leads/preview-2");
  await check("lead");
  await nav("/chat?id=c0");
  await check("chat");
  console.log("Leads and chat passed");

  await click("Details");
  await check("chat details");
  await posted("Assign to me", $("dialog"));
  await until(() => !$("dialog") && exists("Conversation assignment updated."));
  await input("#desk-reply", "Sample reply, local test.");
  await posted("Send");
  await until(() => $("#desk-reply")?.value === "" && exists("Sample reply, local test."));
  await click("Close chat");
  await posted("Close chat", $("dialog"));
  await until(() => btn("Reopen chat"));
  await click("Details");
  await posted("Reopen chat", $("dialog"));
  await until(() => !$("dialog") && $("#desk-reply"));
  console.log("Chat responses passed");

  assert.equal(violations.size, 0);
  assert.equal(confirmCount, 0, "A successful save triggered an unsaved-changes warning");
  console.log(
    "PASS",
    count,
    "interaction states scanned. No axe DOM violations or unexpected navigation prompts.",
  );
} catch (err) {
  exit = 1;
  console.error("FAIL", err?.stack || err?.message || err);
  if (document.body)
    console.log(
      "body state",
      document.body.textContent.slice(-550),
      all("button")
        .slice(-13)
        .map((b) => b.textContent.trim())
        .join("|"),
    );
} finally {
  root.unmount();
  router.dispose();
  w.close();
  await sample.stop();
  await vite.close();
}
process.exit(exit);
