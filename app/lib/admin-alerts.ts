import type { Lead } from "./leads.types";
export type AlertKind = "inquiry" | "insurance" | "chat";
export interface WorkspaceEvent {
  id: string;
  kind: AlertKind;
  at: string;
  to: string;
}
export function openWorkspacePaths(
  data: { lead?: { id: string }; selected?: { $id: string } } | undefined,
) {
  return [
    ...(data?.lead ? [`/admin/leads/${encodeURIComponent(data.lead.id)}`] : []),
    ...(data?.selected ? [`/admin/chat?id=${encodeURIComponent(data.selected.$id)}`] : []),
  ];
}
export type OpenWorkspaceRecord = {
  lead?: { id: string };
  selected?: { $id: string } | null;
  messagesUnavailable?: boolean;
  messages?: { $id: string }[];
};
/** A chat event is read only when that exact message is present in loaded history. */
export function isWorkspaceEventOpen(event: WorkspaceEvent, data: OpenWorkspaceRecord) {
  if (data.lead && event.to === `/admin/leads/${encodeURIComponent(data.lead.id)}`) return true;
  if (
    !data.selected ||
    data.messagesUnavailable !== false ||
    !data.messages ||
    event.to !== `/admin/chat?id=${encodeURIComponent(data.selected.$id)}`
  )
    return false;
  return (
    event.id === `chat:${data.selected.$id}` ||
    data.messages.some((message) => event.id === `message:${message.$id}`)
  );
}
export function newWorkspaceArrivals(
  events: WorkspaceEvent[],
  baseline: Set<string> | null,
  ready: Set<AlertKind>,
  startedAt: number,
) {
  return events.filter(
    (event) => !baseline?.has(event.id) && (ready.has(event.kind) || Date.parse(event.at) > startedAt),
  );
}
export function leadEvents(
  leads: Pick<Lead, "id" | "kind" | "status" | "createdAt" | "assignedTo">[],
  identity: { id: string; role: string },
): WorkspaceEvent[] {
  return leads
    .filter(
      (l) =>
        l.status === "new" &&
        (l.kind === "inquiry" || l.kind === "insurance") &&
        (identity.role !== "agent" || l.assignedTo === identity.id),
    )
    .map((l) => ({
      id: `lead:${l.id}`,
      kind: l.kind as AlertKind,
      at: l.createdAt,
      to: `/admin/leads/${encodeURIComponent(l.id)}`,
    }));
}
export function unreadEvents(events: WorkspaceEvent[], seen: Record<string, string>) {
  return events.filter(
    (event) =>
      Date.parse(event.at) > (Date.parse(seen[event.kind] || "") || 0) &&
      Date.parse(event.at) > (Date.parse(seen[event.to] || "") || 0),
  );
}

/** Recheck the shared read state immediately before showing a queued alert. */
export function shouldDeliverWorkspaceAlert(
  event: WorkspaceEvent,
  seen: Record<string, string>,
  foreground: boolean,
  records: OpenWorkspaceRecord[],
) {
  return (
    unreadEvents([event], seen).length > 0 &&
    !(foreground && records.some((record) => isWorkspaceEventOpen(event, record)))
  );
}

/** Retain only unread arrivals, including retries awaiting browser delivery. */
export function updatePendingAlerts(
  pending: Map<string, WorkspaceEvent>,
  arrivals: WorkspaceEvent[],
  unread: WorkspaceEvent[],
) {
  const unreadIds = new Set(unread.map((event) => event.id));
  for (const event of arrivals) if (unreadIds.has(event.id)) pending.set(event.id, event);
  for (const id of pending.keys()) if (!unreadIds.has(id)) pending.delete(id);
}

export function shouldShowDesktopAlert(input: { enabled: boolean; permission: string }) {
  return input.enabled && input.permission === "granted";
}

export function saveDesktopAlertPreference(key: string, enabled: boolean) {
  try {
    localStorage.setItem(key + ":enabled", JSON.stringify(enabled));
    return true;
  } catch {
    return false;
  }
}

export const alertLabels: Record<AlertKind, string> = {
  inquiry: "New website inquiry",
  insurance: "New insurance request",
  chat: "New chat activity",
};

export type AlertSupport = "available" | "insecure" | "home-screen" | "in-app";

export function alertSupport(device: {
  secure: boolean;
  notifications: boolean;
  worker: boolean;
  mobile: boolean;
  appleMobile: boolean;
  standalone: boolean;
}): AlertSupport {
  if (!device.secure) return "insecure";
  if (device.appleMobile && !device.standalone) return "home-screen";
  if (!device.notifications || ((device.mobile || device.appleMobile) && !device.worker)) return "in-app";
  return "available";
}

/** Record only events the user could see. A later arrival for the same chat must stay unread. */
export function markWorkspaceEventsRead(previous: Record<string, string>, items: WorkspaceEvent[]) {
  const next = { ...previous };
  for (const event of items) {
    if (Date.parse(event.at) > (Date.parse(next[event.to] || "") || 0)) next[event.to] = event.at;
  }
  return Object.fromEntries(
    Object.entries(next)
      .sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]))
      .slice(0, 2000),
  );
}

export function workspaceFeed(items: WorkspaceEvent[], seen: Record<string, string>) {
  const counts = { inquiry: 0, insurance: 0, chat: 0 };
  const unread = new Set(unreadEvents(items, seen).map((item) => item.id));
  const events = items
    .slice()
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((item) => {
      const isUnread = unread.has(item.id);
      if (isUnread) counts[item.kind]++;
      return { ...item, unread: isUnread };
    });
  return { events, counts };
}

// Missing or damaged browser preferences must not silence an expected alert.
export const alertKinds: readonly AlertKind[] = ["inquiry", "insurance", "chat"];
export function alertChannels(value: unknown): AlertKind[] {
  const selected = alertKinds.filter((kind) => Array.isArray(value) && value.includes(kind));
  return selected.length ? selected : [...alertKinds];
}
