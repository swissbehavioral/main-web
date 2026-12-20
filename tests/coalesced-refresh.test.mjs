import test from "node:test";
import assert from "node:assert/strict";
import { coalescedRefresh } from "../app/lib/coalesced-refresh.ts";

test("refreshes requested during a poll are combined and run after it finishes", async () => {
  let calls = 0, finish;
  const scheduler = coalescedRefresh(async () => {
    calls++;
    if (calls === 1) await new Promise(resolve => { finish = resolve; });
  });
  const initial = scheduler.request();
  await Promise.all([scheduler.request(), scheduler.request()]);
  assert.equal(calls, 1);
  finish();
  await initial;
  assert.equal(calls, 2);
});

test("cleanup cancels a queued refresh and ignores later requests", async () => {
  let calls = 0, finish;
  const scheduler = coalescedRefresh(async () => { calls++; await new Promise(resolve => { finish = resolve; }); });
  const initial = scheduler.request();
  await scheduler.request();
  scheduler.stop();
  finish();
  await initial;
  await scheduler.request();
  assert.equal(calls, 1);
});
