export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
export function dateRangeError(from: string, to: string, today = facilityToday()) {
  if ((from && !isCalendarDate(from)) || (to && !isCalendarDate(to)))
    return "Enter valid dates in YYYY-MM-DD format.";
  if (from > today || to > today)
    return "Received dates cannot be in the future.";
  if (from && to && from > to)
    return "From date must be on or before Through date.";
  return "";
}
const facilityDayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
});
export function facilityToday(now = new Date()) {
  const parts = facilityDayFormatter.formatToParts(now);
  return ["year", "month", "day"]
    .map((key) => parts.find((part) => part.type === key)!.value)
    .join("-");
}
export function facilityDay(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? facilityToday(date) : undefined;
}
export function formatFacilityDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString("en-US", { timeZone: "America/New_York" })
    : "Date unavailable";
}

const facilityTimestamp = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit", timeZoneName: "short",
});
export function formatFacilityTimestamp(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? facilityTimestamp.format(date) : "Time unavailable";
}

export function applyReceivedShortcut(params: URLSearchParams, today: string) {
  const shortcut = params.get("received");
  if (shortcut === "today" || shortcut === "week" || shortcut === "month") {
    const start = new Date(`${today}T12:00:00Z`);
    start.setUTCDate(start.getUTCDate() - (shortcut === "week" ? 6 : shortcut === "month" ? 29 : 0));
    params.set("from", start.toISOString().slice(0, 10));
    params.set("to", today);
    params.delete("page");
  }
  params.delete("received");
}
