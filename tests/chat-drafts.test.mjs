import test from "node:test";
import assert from "node:assert/strict";
import { hasChatDrafts } from "../app/lib/chat-drafts.ts";

test("draft protection includes other conversations and ignores empty drafts", () => {
  assert.equal(hasChatDrafts({ first: "  ", second: "" }), false);
  assert.equal(hasChatDrafts({ first: "  ", second: "Reply" }), true);
  assert.equal(hasChatDrafts({}), false);
});
