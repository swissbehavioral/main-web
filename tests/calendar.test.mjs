import test from "node:test";
import assert from "node:assert/strict";
import {
  isCalendarDate,
  dateRangeError,
  facilityToday,
  formatFacilityTimestamp,
} from "../app/lib/calendar.ts";
import { filterLeads } from "../app/lib/lead-filters.ts";
import { applyReceivedShortcut } from "../app/lib/calendar.ts";

test("date shortcuts keep other filters and reset pagination", () => {
  const params = new URLSearchParams("q=Taylor&status=new&from=bad&to=bad&page=3&received=week");
  applyReceivedShortcut(params, "2026-01-03");
  assert.equal(params.get("q"), "Taylor");
  assert.equal(params.get("status"), "new");
  assert.equal(params.get("from"), "2025-12-28");
  assert.equal(params.get("to"), "2026-01-03");
  assert.equal(params.has("page"), false);
  assert.equal(params.has("received"), false);
});
test("Calendar validates real dates, leap years and reversed ranges", () => {
  assert(isCalendarDate("2028-02-29"));
  assert(!isCalendarDate("2026-02-29"));
  assert(!isCalendarDate("2026-13-01"));
  assert(!isCalendarDate("10/25/2026"));
  assert.equal(dateRangeError("2026-10-01", "2026-10-25"), "");
  assert(dateRangeError("2026-10-25", "2026-10-01"));
  assert(dateRangeError("2026-02-30", ""));
  assert.equal(dateRangeError("", ""), "");
});
test("Calendar Today follows the facility date, regardless of browser time zone", () => {
  assert.equal(facilityToday(new Date("2026-10-25T02:00:00Z")), "2026-10-24");
});
test("chat times use Eastern time and distinguish daylight saving transitions", () => {
  assert.match(formatFacilityTimestamp("2026-11-01T05:30:00Z"), /1:30 AM EDT/);
  assert.match(formatFacilityTimestamp("2026-11-01T06:30:00Z"), /1:30 AM EST/);
  assert.equal(formatFacilityTimestamp("invalid"), "Time unavailable");
});
test("Invalid date filters return no records instead of silently broadening exports", () => {
  const lead = {
    id: "test",
    name: "Synthetic",
    kind: "inquiry",
    status: "new",
    createdAt: "2026-10-25T12:00:00Z",
  };
  assert.deepEqual(filterLeads([lead], new URLSearchParams("from=bad")), []);
  assert.deepEqual(
    filterLeads([lead], new URLSearchParams("from=2026-10-26&to=2026-10-24")),
    [],
  );
  assert.equal(
    filterLeads([lead], new URLSearchParams("from=2026-10-25&to=2026-10-25"))
      .length,
    1,
  );
});

test("Received dates allow the current Eastern day and reject future bounds", () => {
  const today = facilityToday(new Date("2026-11-09T02:00:00Z"));
  assert.equal(today, "2026-11-08");
  assert.equal(dateRangeError(today, today, today), "");
  assert.match(dateRangeError("2026-11-09", "", today), /future/);
  assert.match(dateRangeError("", "2026-11-09", today), /future/);
});
