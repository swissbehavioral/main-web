import test from "node:test";
import assert from "node:assert/strict";
import { hasUnseenChatMessage, isNearChatBottom } from "../app/lib/chat-scroll.ts";

test("chat follows new messages only when the reader is near the bottom", () => {
  assert.equal(isNearChatBottom(500, 500, 1000), true);
  assert.equal(isNearChatBottom(436, 500, 1000), true);
  assert.equal(isNearChatBottom(435, 500, 1000), false);
  assert.equal(isNearChatBottom(0, 500, 300), true);
});

test("new-message prompt appears only when the reader is away from the latest message", () => {
  assert.equal(hasUnseenChatMessage("one", "two", false), true);
  assert.equal(hasUnseenChatMessage("one", "two", true), false);
  assert.equal(hasUnseenChatMessage("one", "one", false), false);
  assert.equal(hasUnseenChatMessage(undefined, "one", false), false);
  assert.equal(hasUnseenChatMessage("one", undefined, false), false);
});
