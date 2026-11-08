import { showDesktopNotification } from "./desktop-notification";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useMatches } from "react-router";
import {
  shouldShowDesktopAlert,
  unreadEvents,
  type AlertKind,
  type WorkspaceEvent,
} from "./admin-alerts";
const empty = { inquiry: 0, insurance: 0, chat: 0 };
export function useAdminAlerts(userId: string) {
  const location = useLocation(),
    navigate = useNavigate(),
    navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const readable = useMatches()
    .flatMap((match) => {
      const data = match.data as
        | {
            leads?: { id: string }[];
            lead?: { id: string };
            selected?: { $id: string };
          }
        | undefined;
      return [
        ...(Array.isArray(data?.leads) ? data.leads : []).map((lead) => `/admin/leads/${lead.id}`),
        ...(data?.lead ? [`/admin/leads/${data.lead.id}`] : []),
        ...(data?.selected
          ? [`/admin/chat?id=${encodeURIComponent(data.selected.$id)}`]
          : []),
      ];
    })
    .join("|");
  const visibleRefs = useRef<string[]>([]);
  visibleRefs.current = readable.split("|").filter(Boolean);
  const [counts, setCounts] = useState(empty),
    [permission, setPermission] = useState("default"),
    [enabled, setEnabled] = useState(false),
    [problem, setProblem] = useState(false),
    [deliveryStatus, setDeliveryStatus] = useState(""),
    [notice, setNotice] = useState<WorkspaceEvent | null>(null);
  const refresh = useRef<() => void>(() => {}),
    key = `sbh-alerts:${userId}`;
  useEffect(() => {
    let stopped = false,
      running = false,
      baseline: Set<string> | null = null;
    let lastEvents: WorkspaceEvent[] = [];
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
      if (running || stopped) return;
      running = true;
      try {
        const response = await fetch("/api/admin/notifications", {
          signal: controller.signal,
          cache: "no-store",
          redirect: "error",
        });
        if (!response.ok) throw Error("Unavailable");
        const payload = await response.json();
        if (stopped) return;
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
              visibleRefs.current.includes(event.to) &&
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
        const arrivals = baseline
          ? events.filter(event => !baseline!.has(event.id) && ready.has(event.kind))
          : [];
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
        for (const event of arrivals) pending.set(event.id, event);
        for (const id of pending.keys()) {
          if (!baseline.has(id)) pending.delete(id);
        }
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
            if (delivered.has(event.id)) {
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
      } finally {
        running = false;
      }
    };
    refresh.current = () => {
      void update();
    };
    void update();
    const timer = setInterval(() => void update(), 15000);
    const change = () => {
      setPermission("Notification" in window ? Notification.permission : "unsupported");
      title();
      void update();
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
    document.addEventListener("visibilitychange", change);
    window.addEventListener("focus", change);
    window.addEventListener("blur", change);
    window.addEventListener("online", change);
    window.addEventListener("storage", sync);
    return () => {
      stopped = true;
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("focus", change);
      window.removeEventListener("blur", change);
      window.removeEventListener("online", change);
      window.removeEventListener("storage", sync);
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
      localStorage.setItem(key + ":enabled", "false");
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
      localStorage.setItem(key + ":enabled", "true");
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
    notice,
    dismiss: () => setNotice(null),
  };
}
