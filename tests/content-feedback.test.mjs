import test from "node:test";
import assert from "node:assert/strict";
import { contentPendingMessage, contentSaveMessage, isContentEditField } from "../app/lib/content-feedback.ts";

test("editor feedback distinguishes draft, publication and visibility actions", () => {
  assert.match(contentSaveMessage("save", true), /Draft saved.*last published/);
  assert.match(contentSaveMessage("publish", true), /published to the public/);
  assert.match(contentSaveMessage("unpublish", false), /unpublished/);
  assert.match(contentSaveMessage("archive", false), /archived and hidden/);
  assert.match(contentSaveMessage("restore", false), /restored/);
  assert.match(contentSaveMessage(null, false), /not publicly visible/);
});

test("editor navigation and publication confirmations do not mark content as edited", () => {
  for (const name of ["", "confirmPublish", "confirmVisibility"]) assert.equal(isContentEditField(name), false);
  for (const name of ["title", "reviewRequired", "metaDescription"]) assert.equal(isContentEditField(name), true);
});

test("publishing actions have distinct progress messages", () => {
  assert.match(contentPendingMessage("save"), /Saving draft/);
  assert.match(contentPendingMessage("publish"), /Publishing/);
  assert.match(contentPendingMessage("unpublish"), /Unpublishing/);
  assert.match(contentPendingMessage("archive"), /Archiving/);
  assert.match(contentPendingMessage("restore"), /Restoring/);
});
