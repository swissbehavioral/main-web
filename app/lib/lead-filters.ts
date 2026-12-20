import { dateRangeError, facilityDay } from "./calendar.ts";
import type { Lead } from "./leads.types";
export const LEADS_PAGE_SIZE = 25;
export function leadPage(raw: string | null, count: number) {
  const requested = Number(raw);
  return Number.isSafeInteger(requested) && requested > 0
    ? Math.min(requested, Math.max(1, Math.ceil(count / LEADS_PAGE_SIZE)))
    : 1;
}
/** Page links stay compact even for a large directory. Null denotes an omitted range. */
export function leadPageLinks(page: number, count: number): (number | null)[] {
  const total = Math.max(1, Math.ceil(count / LEADS_PAGE_SIZE));
  const current = Math.min(total, Math.max(1, Math.floor(page) || 1));
  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter(value => value >= 1 && value <= total)
    .sort((a, b) => a - b);
  const links: (number | null)[] = [];
  for (const value of pages) {
    const previous = links.at(-1);
    if (typeof previous === "number" && value - previous === 2) links.push(previous + 1);
    else if (typeof previous === "number" && value - previous > 2) links.push(null);
    links.push(value);
  }
  return links;
}
export function filterLeads(leads: Lead[], params: URLSearchParams) {
  const q = (params.get("q") || "").trim().toLowerCase();
  const status = params.get("status") || "all";
  const from = params.get("from") || "",
    to = params.get("to") || "";
  if (dateRangeError(from, to)) return [];
  const matches=leads.filter((l) => {
    if (params.get("scope") === "leads" && l.kind === "insurance") return false;
    if (status === "all" ? l.status === "deleted" : l.status !== status)
      return false;
    for (const [key, value] of [
      ["kind", l.kind],
      ["assignedTo", l.assignedTo || "unassigned"],
      ["verification", l.verificationStatus || "pending"],
    ]) {
      const filter = params.get(key);
      if (key === "verification" && filter === "to_review") {
        if (l.kind !== "insurance" || value === "verified" || value === "not_eligible") return false;
        continue;
      }
      if (filter && filter !== "all" && filter !== value) return false;
    }
    if (from || to) {
      const date = facilityDay(l.createdAt);
      if (!date || (from && date < from) || (to && date > to)) return false;
    }
    return (
      !q ||
      [l.id, l.name, l.email, l.phone, l.insurer, l.message, l.reason].some((v) =>
        v?.toLowerCase().includes(q),
      )
    );
  });
  if(!params.has('order'))return matches;
  const direction=params.get("order")==="asc"?1:-1;
  return matches.sort((a,b)=>{
    const x=Date.parse(a.createdAt),y=Date.parse(b.createdAt);
    if(!Number.isFinite(x))return Number.isFinite(y)?1:0;
    if(!Number.isFinite(y))return -1;
    return (x-y)*direction;
  });
}
export function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[\s]*[=+@\-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}
export function leadsCsv(leads: Lead[], names: Record<string, string>) {
  const rows = [
    [
      "Reference",
      "Received (UTC)",
      "Name",
      "Email",
      "Phone",
      "Type",
      "Status",
      "Assigned to",
      "Insurance provider",
      "Verification",
      "Source",
    ],
    ...leads.map((l) => [
      l.id,
      l.createdAt,
      l.name,
      l.email,
      l.phone,
      l.kind,
      l.status,
      l.assignedTo ? (Object.hasOwn(names, l.assignedTo) && names[l.assignedTo]) || "Assigned (name unavailable)" : "Unassigned",
      l.insurer,
      l.kind === "insurance" ? l.verificationStatus || "pending" : "",
      l.source,
    ]),
  ];
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
