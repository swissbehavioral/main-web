import test from "node:test";
import assert from "node:assert/strict";
import { chatReconnect } from "../app/lib/chat-reconnect.ts";

test("chat retries a failed subscription and prevents duplicate connections", async () => {
  let attempts = 0, closed = 0;
  const connection = chatReconnect(async () => {
    if (++attempts === 1) throw new Error("offline");
    return () => { closed++; };
  });
  await connection.retry();
  await Promise.all([connection.retry(), connection.retry()]);
  await connection.retry();
  assert.equal(attempts, 2);
  connection.stop();
  await connection.retry();
  assert.equal(closed, 1);
  assert.equal(attempts, 2);
});

test("a subscription finishing after cleanup is immediately closed", async () => {
  let resolve, closed = 0;
  const connection = chatReconnect(() => new Promise(done => { resolve = done; }));
  const pending = connection.retry();
  connection.stop();
  resolve(() => { closed++; });
  await pending;
  assert.equal(closed, 1);
});
