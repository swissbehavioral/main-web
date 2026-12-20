import { showDesktopNotification } from "./desktop-notification";
import { coalescedRefresh } from "./coalesced-refresh";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useMatches } from "react-router";
import {
  shouldShowDesktopAlert,
  saveDesktopAlertPreference,
  newWorkspaceArrivals,
  isWorkspaceEventOpen,
  unreadEvents,
  updatePendingAlerts,
  shouldDeliverWorkspaceAlert,
  type AlertKind,
  type WorkspaceEvent,
  type OpenWorkspaceRecord,
} from "./admin-alerts";
const empty = { inquiry: 0, insurance: 0, chat: 0 };
export function useAdminAlerts(userId: string) {
  const location = useLocation(),
    navigate = useNavigate(),
    navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const visible = useMatches().flatMap(match => {
    const data = match.data as OpenWorkspaceRecord | undefined;
    return data?.lead || data?.selected ? [{ lead: data.lead ? { id: data.lead.id } : undefined, selected: data.selected ? { $id: data.selected.$id } : undefined, messagesUnavailable: data.messagesUnavailable, messages: data.messages?.map(message => ({ $id: message.$id })) }] : [];
  });
  const readable = JSON.stringify(visible);
  const visibleRefs = useRef<OpenWorkspaceRecord[]>([]);
  visibleRefs.current = visible;
  const [counts, setCounts] = useState(empty),
    [permission, setPermission] = useState("default"),
    [enabled, setEnabled] = useState(false),
    [problem, setProblem] = useState(false),
    [sessionExpired, setSessionExpired] = useState(false),
    [deliveryStatus, setDeliveryStatus] = useState(""),
    [notice, setNotice] = useState<WorkspaceEvent | null>(null);
  const refresh = useRef<() => void>(() => {}),
    key = `sbh-alerts:${userId}`;
  useEffect(() => {
    let stopped = false, baseline: Set<string> | null = null;
    let lastEvents: WorkspaceEvent[] = [];
    const startedAt = Date.now();
    const ready = new Set<AlertKind>();
    const pending = new Map<string, WorkspaceEvent>();
    const controller = new AbortController();
    const read = (suffix: string, fallback: any) => {
      try {
        return (
          JSON.parse(localStorage.getItem(key + suffix) || "null") ?? fallback
        );
      } catch {
        return fallback;
      }
    };
    const write = (suffix: string, value: unknown) => {
      try {
        localStorage.setItem(key + suffix, JSON.stringify(value));
      } catch {}
    };
    setPermission(
      "Notification" in window ? Notification.permission : "unsupported",
    );
    setEnabled(read(":enabled", false));
    const inBackground = () => document.hidden || !document.hasFocus();
    const title = () => {
      const base = document.title.replace(/^\(\d+ new\) /, "");
      const total = Object.values(
        read(":counts", empty) as typeof empty,
      ).reduce((a, b) => a + b, 0);
      document.title =
        inBackground() && total ? `(${total} new) ${base}` : base;
    };
    const update = async () => {
      if (stopped) return;
      try {
        const response = await fetch("/api/admin/notifications", {
          signal: controller.signal,
          cache: "no-store",
          redirect: "error",
        });
        if (response.status === 401) {
          setSessionExpired(true);
          setProblem(false);
          return;
        }
        if (!response.ok) throw Error("Unavailable");
        setSessionExpired(false);
        const payload = await response.json();
        if (stopped) return;
        if (payload.userId !== userId) {
          setSessionExpired(true);
          setProblem(false);
          return;
        }
        const delayed = new Set<AlertKind>(payload.delayed ?? []);
        setProblem(delayed.size > 0);
        const events = [
          ...(payload.events as WorkspaceEvent[]),
          ...lastEvents.filter(event => delayed.has(event.kind)),
        ];
        const seen = read(":seen", {}) as Record<string, string>;
        if (!inBackground()) {
          let changed = false;
          for (const event of events)
            if (
              visibleRefs.current.some(record => isWorkspaceEventOpen(event, record)) &&
              Date.parse(event.at) > (Date.parse(seen[event.to] || "") || 0)
            ) {
              seen[event.to] = event.at;
              changed = true;
            }
          if (changed)
            write(
              ":seen",
              Object.fromEntries(
                Object.entries(seen)
                  .sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]))
                  .slice(0, 2000),
              ),
            );
        }
        lastEvents = events;
        const unread = unreadEvents(events, seen),
          next = { ...empty };
        unread.forEach((event) => next[event.kind]++);
        setCounts(next);
        write(":counts", next);
        title();
        const arrivals = newWorkspaceArrivals(events, baseline, ready, startedAt);
        for (const kind of ["chat", "insurance", "inquiry"] as const) {
          if (!delayed.has(kind)) ready.add(kind);
        }
        baseline = new Set(events.map(event => event.id));
        if (arrivals.length) {
          window.dispatchEvent(new Event("sbh-workspace-update"));
          const unreadIds = new Set(unread.map(event => event.id));
          const latestUnread = arrivals.filter(event => unreadIds.has(event.id))
            .sort((a, b) => b.at.localeCompare(a.at))[0];
          if (latestUnread) setNotice(latestUnread);
        }

        const canSend = () => "Notification" in window && shouldShowDesktopAlert({
          enabled: read(":enabled", false),
          permission: Notification.permission,
        });
        if (!canSend()) {
          pending.clear();
          return;
        }
        updatePendingAlerts(pending, arrivals, unread);
        if (!pending.size) return;

        const send = async () => {
          const delivered = new Set<string>(read(":delivered", []));
          const labels = {
            chat: "New chat activity",
            insurance: "New insurance inquiry",
            inquiry: "New website inquiry",
          };
          for (const event of pending.values()) {
            if (stopped || !canSend()) return;
            if (delivered.has(event.id) || !shouldDeliverWorkspaceAlert(event, read(":seen", {}), !inBackground(), visibleRefs.current)) {
              pending.delete(event.id);
              continue;
            }
            try {
              await showDesktopNotification({
                body: labels[event.kind],
                to: event.to,
                onClick: () => void navigateRef.current(event.to),
              });
              delivered.add(event.id);
              write(":delivered", [...delivered].slice(-200));
              pending.delete(event.id);
              if (!stopped) setDeliveryStatus("");
            } catch {
              if (!stopped) setDeliveryStatus("The browser couldn’t show the alert. Check notification settings or use the dashboard badges.");
              break;
            }
          }
        };
        // Serialize across staff tabs and keep the batch pending until accepted.
        if (navigator.locks) {
          await navigator.locks.request(key + ":delivery", { signal: controller.signal }, send);
        } else {
          await send();
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setProblem(true);
        }
      }
    };
    const scheduler = coalescedRefresh(update);
    refresh.current = () => {
      void scheduler.request();
    };
    void scheduler.request();
    const timer = setInterval(() => void scheduler.request(), 15000);
    const change = () => {
      setPermission("Notification" in window ? Notification.permission : "unsupported");
      title();
      void scheduler.request();
    };
    const sync = (event: StorageEvent) => {
      if (event.key?.startsWith(key)) {
        setEnabled(read(":enabled", false));
        if (event.key === key + ":seen") {
          const next = { ...empty };
          unreadEvents(lastEvents, read(":seen", {})).forEach(
            (event) => next[event.kind]++,
          );
          setCounts(next);
          write(":counts", next);
          title();
        }
      }
    };
    const expired = () => { setSessionExpired(true); setProblem(false); };
    document.addEventListener("visibilitychange", change);
    window.addEventListener("focus", change);
    window.addEventListener("blur", change);
    window.addEventListener("online", change);
    window.addEventListener("storage", sync);
    window.addEventListener("sbh-session-expired", expired);
    return () => {
      stopped = true;
      scheduler.stop();
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("focus", change);
      window.removeEventListener("blur", change);
      window.removeEventListener("online", change);
      window.removeEventListener("storage", sync);
      window.removeEventListener("sbh-session-expired", expired);
      document.title = document.title.replace(/^\(\d+ new\) /, "");
    };
  }, [key]);
  useEffect(() => {
    refresh.current();
  }, [location.pathname, location.search, readable]);
  async function toggle() {
    setDeliveryStatus("");
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    if (enabled) {
      if (!saveDesktopAlertPreference(key, false)) {
        setDeliveryStatus("The alert preference couldn’t be saved. Check browser storage settings.");
        return;
      }
      setEnabled(false);
      return;
    }
    let status: NotificationPermission;
    try {
      status = await Notification.requestPermission();
    } catch {
      setPermission("unsupported");
      return;
    }
    setPermission(status);
    if (status === "granted") {
      if (!saveDesktopAlertPreference(key, true)) {
        setDeliveryStatus("The alert preference couldn’t be saved. Check browser storage settings.");
        return;
      }
      setEnabled(true);
    }
  }
  return {
    counts,
    permission,
    enabled,
    toggle,
    deliveryStatus,
    problem,
    sessionExpired,
    notice,
    dismiss: () => setNotice(null),
  };
}
