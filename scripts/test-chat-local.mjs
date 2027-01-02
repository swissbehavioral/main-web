// Exercise the built site with a fresh in-memory Appwrite double. Never target a live inbox.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequestHandler } from "react-router";
import { createSampleAPI } from "../tests/fixtures/workspace-api.mjs";

for (const key of Object.keys(process.env)) {
  if (key.startsWith("APPWRITE_")) delete process.env[key];
}
const sample = await createSampleAPI();
try {
  Object.assign(process.env, sample.env, {
    NODE_ENV: "development",
    SESSION_SECRET: randomBytes(32).toString("hex"),
  });
  const origin = sample.env.PUBLIC_ORIGIN;
  const handler = createRequestHandler(await import("../build/server/index.js"), "development");
  const request = (path, cookie = "", form) => handler(new Request(origin + path, {
    method: form ? "POST" : "GET",
    headers: { Origin: origin, Cookie: cookie },
    body: form ? new URLSearchParams(form) : undefined,
  }), { cspNonce: randomUUID(), securityApplied: true });
  const cookieFrom = response => {
    const cookie = response.headers.get("set-cookie")?.split(";")[0];
    assert(cookie);
    return cookie;
  };
  const chat = async (cookie, form) => {
    const response = await request("/api/chat", cookie, form);
    assert.equal(response.status, 200);
    return response.json();
  };

  for (const path of ["/", "/contact", "/verify-insurance"]) {
    const response = await request(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /class="support-launcher"/);
    if (path !== "/") assert.match(html, /<form\b[^>]*\baction="\/api\/lead"/);
  }
  assert.deepEqual(await chat(""), { initialized: false, conversation: null, messages: [] });
  const visitor = cookieFrom(await request("/api/chat", "", { intent: "initialize" }));
  assert.equal((await chat(visitor)).initialized, true);
  const realtime = await request("/api/chat/realtime", visitor, { mode: "visitor" });
  assert.equal(realtime.status, 200);
  assert.match((await realtime.json()).channel, /chat_events\.documents\./);
  await chat(visitor, {
    intent: "start", name: "Local visitor", email: "local-chat@example.invalid", consent: "on",
  });
  const message = { intent: "send", body: "Local question about admissions", messageId: randomUUID() };
  await chat(visitor, message);
  await chat(visitor, message);
  const { conversation, messages } = await chat(visitor);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].body, message.body);
  const login = await request("/admin/login", "", {
    email: "morgan.bell@example.invalid", password: sample.password,
  });
  assert.equal(login.status, 302);
  const staff = cookieFrom(login);
  const path = "/admin/chat?id=" + encodeURIComponent(conversation.id);
  const inbox = await request(path, staff);
  assert.equal(inbox.status, 200);
  assert((await inbox.text()).includes(message.body));
  const reply = "Local admissions reply";
  const sent = await request(path, staff, {
    intent: "send", id: conversation.id, staffId: "superadmin", body: reply, messageId: randomUUID(),
  });
  assert.equal(sent.status, 200);
  const after = await chat(visitor);
  assert.deepEqual(after.messages.map(m => [m.senderRole, m.body]), [
    ["visitor", message.body], ["staff", reply],
  ]);
  const other = cookieFrom(await request("/api/chat", "", { intent: "initialize" }));
  assert.deepEqual((await chat(other)).messages, []);
  console.log("PASS public launcher, forms, chat session, realtime configuration, send, deduplication, staff reply and visitor isolation");
} finally {
  await sample.stop();
}
