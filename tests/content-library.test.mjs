import test from "node:test";
import assert from "node:assert/strict";
import { sortLibraryEntries } from "../app/lib/content-library.ts";

test("content library sorts recent edits and safely places unknown dates last", () => {
  const entries = [
    { title: "Zebra", updatedAt: "2026-01-01T00:00:00Z" },
    { title: "Alpha", updatedAt: "invalid" },
    { title: "Bravo", updatedAt: "2026-04-01T00:00:00Z" },
  ];
  assert.deepEqual(sortLibraryEntries(entries, "recent").map(entry => entry.title), ["Bravo", "Zebra", "Alpha"]);
  assert.deepEqual(sortLibraryEntries(entries, "title").map(entry => entry.title), ["Alpha", "Bravo", "Zebra"]);
  assert.equal(entries[0].title, "Zebra");
});
