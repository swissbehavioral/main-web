import test from "node:test";
import assert from "node:assert/strict";
import { messageIdForConversation } from "../app/lib/chat-message-id.ts";

test("chat retries retain an identifier without sharing it across conversations", () => {
  const ids = {};
  const first = messageIdForConversation(ids, "first");
  assert.equal(messageIdForConversation(ids, "first"), first);
  assert.notEqual(messageIdForConversation(ids, "second"), first);
  delete ids.first;
  assert.notEqual(messageIdForConversation(ids, "first"), first);
});
