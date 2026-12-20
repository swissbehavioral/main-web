import { facilityDay } from "./calendar.ts";
import type { Lead } from "./leads.types";
import type { Conversation } from "./chat.server";
import type { StaffMember } from "./staff.server";

type SummaryLead = Pick<
  Lead,
  "id" | "kind" | "createdAt" | "assignedTo" | "status" | "name" | "verificationStatus"
>;
type SummaryChat = Pick<Conversation, "$id" | "$updatedAt" | "name" | "assignedTo" | "leadId" | "status">;
export interface QueueTask {
  name: string;
  kind: "inquiry" | "insurance" | "chat";
  label: string;
  to: string;
  at: string;
  owner: string;
  isMine: boolean;
  unassigned: boolean;
}
export function needsReview(l: SummaryLead) {
  return (
    l.kind === "insurance" && !["verified", "not_eligible"].includes(l.verificationStatus ?? "pending")
  );
}
/** A chat can also have a lead. Keep both in their directories but show one task here. */
export function queueTasks(
  leads: SummaryLead[],
  conversations: SummaryChat[],
  staff: Pick<StaffMember, "name" | "id">[],
  actor: string,
) {
  const chats = conversations.filter((c) => c.status === "open");
  const linked = new Set(chats.map((c) => c.leadId).filter(Boolean));
  const names = new Map(staff.map((s) => [s.id, s.name]));
  function owner(id: string | undefined) {
    return {
      owner: id === actor ? "You" : id ? names.get(id) || "Assigned" : "Unassigned",
      isMine: id === actor,
      unassigned: !id,
    };
  }
  const tasks: QueueTask[] = chats.map((c) => ({
    kind: "chat",
    label: "Open chat",
    to: "/admin/chat?id=" + encodeURIComponent(c.$id),
    name: c.name,
    at: c.$updatedAt,
    ...owner(c.assignedTo),
  }));
  for (const item of leads) {
    if (linked.has(item.id) || item.status === "deleted") continue;
    if (item.kind === "insurance" ? !needsReview(item) : item.status !== "new") continue;
    tasks.push({
      kind: item.kind === "insurance" ? "insurance" : "inquiry",
      label:
        item.kind === "insurance"
          ? item.verificationStatus === "needs_information"
            ? "Needs information"
            : item.verificationStatus === "in_review"
              ? "In review"
              : "Insurance review"
          : item.kind === "chat"
            ? "Chat lead"
            : "New inquiry",
      name: item.name,
      to: "/admin/leads/" + encodeURIComponent(item.id),
      at: item.createdAt,
      ...owner(item.assignedTo),
    });
  }
  return tasks.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
}
/** Generate calendar buckets from the facility day, even over DST transitions. */
export function intakeActivity(active: Pick<Lead, "createdAt" | "kind">[], today: string) {
  const days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(today + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + i - 29);
    return {
      day: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      count: 0,
      leads: 0,
      insurance: 0,
    };
  });
  let missingDates = 0;
  const index = new Map(days.map((d) => [d.day, d]));
  for (const lead of active) {
    const key = facilityDay(lead.createdAt);
    if (!key) {
      missingDates++;
      continue;
    }
    const bucket = index.get(key);
    if (!bucket) continue;
    bucket.count++;
    if (lead.kind === "insurance") bucket.insurance++;
    else bucket.leads++;
  }
  return { days, missingDates };
}
