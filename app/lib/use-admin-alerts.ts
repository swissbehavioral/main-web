import { showDesktopNotification } from "./desktop-notification";
import { coalescedRefresh } from "./coalesced-refresh";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useMatches, useNavigation } from "react-router";
import {
  alertChannels,
  alertLabels,
  alertSupport,
  isWorkspaceEventOpen,
  markWorkspaceEventsRead,
  newWorkspaceArrivals,
  saveDesktopAlertPreference,
  shouldDeliverWorkspaceAlert,
  shouldShowDesktopAlert,
  updatePendingAlerts,
  workspaceFeed,
  type AlertKind,
  type AlertSupport,
  type WorkspaceEvent,
  type OpenWorkspaceRecord,
} from "./admin-alerts";

function deviceSupport() {
  const appleMobile =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return alertSupport({
    secure: window.isSecureContext,
    notifications:
      typeof Notification !== "undefined" && typeof Notification.requestPermission === "function",
    worker:
      "serviceWorker" in navigator &&
      typeof ServiceWorkerRegistration !== "undefined" &&
      "showNotification" in ServiceWorkerRegistration.prototype,
    mobile: navigator.maxTouchPoints > 0 && window.matchMedia("(pointer: coarse)").matches,
    appleMobile,
    standalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone,
  });
}
function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function useAdminAlerts(userId: string) {
  const location = useLocation(),
    navigate = useNavigate(),
    navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const visible = useMatches().flatMap((match) => {
    const data = match.data as OpenWorkspaceRecord | undefined;
    return data?.lead || data?.selected
      ? [
          {
            lead: data.lead ? { id: data.lead.id } : undefined,
            selected: data.selected ? { $id: data.selected.$id } : undefined,
            messagesUnavailable: data.messagesUnavailable,
            messages: data.messages?.map((message) => ({ $id: message.$id })),
          },
        ]
      : [];
  });
  const readable = JSON.stringify(visible),
    visibleRefs = useRef<OpenWorkspaceRecord[]>([]);
  visibleRefs.current = visible;
  const [feed, setFeed] = useState(() => workspaceFeed([], {}));
  const [loaded, setLoaded] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [support, setSupport] = useState<AlertSupport | null>(null);
  const [enabled, setEnabled] = useState(false),
    [requesting, setRequesting] = useState(false);
  const [problem, setProblem] = useState(false),
    [sessionExpired, setSessionExpired] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState(""),
    [notice, setNotice] = useState<WorkspaceEvent | null>(null);
  const [localOnly, setLocalOnly] = useState(false);
  const [channels, setChannels] = useState<AlertKind[]>(() => alertChannels(null));
  const navigation = useNavigation(),
    submitted = useRef(false);
  const refresh = useRef<() => void>(() => {}),
    mark = useRef<(events: WorkspaceEvent[]) => void>(() => {});
  const key = `sbh-alerts:${userId}`;
  useEffect(() => {
    let stopped = false,
      paused = false,
      baseline: Set<string> | null = null;
    let lastEvents: WorkspaceEvent[] = [];
    let seen = stored<Record<string, string>>(key + ":seen", {});
    const startedAt = Date.now(),
      ready = new Set<AlertKind>(),
      pending = new Map<string, WorkspaceEvent>();
    const controller = new AbortController();
    const background = () => document.hidden || !document.hasFocus();
    const sessionActive = () => !stopped && !paused;
    const readSeen = () => stored(key + ":seen", seen);
    const readChannels = () => alertChannels(stored<unknown>(key + ":channels", null));
    let total = 0;
    const title = () => {
      const base = document.title.replace(/^\(\d+ new\) /, "");
      document.title = background() && total ? `(${total} new) ${base}` : base;
    };
    const settings = () => {
      const available = deviceSupport();
      setSupport(available);
      const granted = available === "available" ? Notification.permission : "default";
      setPermission(granted);
      setEnabled(granted === "granted" && stored(key + ":enabled", false));
      setChannels(readChannels());
    };
    settings();
    setLocalOnly(false);
    setDeliveryStatus("");
    setSessionExpired(false);
    setNotice(null);
    setLoaded(false);
    setFeed(workspaceFeed([], {}));
    const publish = () => {
      const next = workspaceFeed(lastEvents, seen);
      setFeed(next);
      setNotice((prev) => (prev && next.events.some((e) => e.id === prev.id && e.unread) ? prev : null));
      const unread = next.events.filter((e) => e.unread);
      total = unread.length;
      title();
      return unread;
    };
    const remember = (items: WorkspaceEvent[]) => {
      seen = markWorkspaceEventsRead(readSeen(), items);
      const ok = save(key + ":seen", seen);
      setLocalOnly(!ok);
    };
    mark.current = (items) => {
      if (sessionActive()) {
        remember(items);
        publish();
      }
    };
    const expire = () => {
      if (stopped) return;
      paused = true;
      lastEvents = [];
      pending.clear();
      publish();
      setSessionExpired(true);
      setProblem(false);
    };
    const canSend = () =>
      sessionActive() &&
      deviceSupport() === "available" &&
      shouldShowDesktopAlert({
        enabled: stored(key + ":enabled", false),
        permission: Notification.permission,
      });
    const send = async () => {
      const delivered = new Set<string>(stored<string[]>(key + ":delivered", []));
      for (const event of pending.values()) {
        if (!canSend()) return;
        if (
          !readChannels().includes(event.kind) ||
          delivered.has(event.id) ||
          !shouldDeliverWorkspaceAlert(event, readSeen(), !background(), visibleRefs.current)
        ) {
          pending.delete(event.id);
          continue;
        }
        try {
          await showDesktopNotification({
            body: alertLabels[event.kind],
            tag: event.id,
            to: event.to,
            onClick: () => {
              if (sessionActive()) void navigateRef.current(event.to);
            },
          });
          delivered.add(event.id);
          save(key + ":delivered", [...delivered].slice(-200));
          pending.delete(event.id);
          if (sessionActive()) setDeliveryStatus("");
        } catch {
          if (sessionActive())
            setDeliveryStatus(
              "The browser couldn’t show an alert. Check device notification settings. In-app updates are still available.",
            );
          break;
        }
      }
    };
    const update = async () => {
      if (stopped) return;
      try {
        const response = await fetch("/api/admin/notifications", {
          signal: controller.signal,
          cache: "no-store",
          redirect: "error",
        });
        if (stopped) return;
        if ([401, 403].includes(response.status)) {
          expire();
          return;
        }
        if (!response.ok) throw Error("Unavailable");
        const payload = await response.json();
        if (stopped) return;
        if (payload.userId !== userId) {
          expire();
          return;
        }
        paused = false;
        setSessionExpired(false);
        setLoaded(true);
        const delayed = new Set<AlertKind>(payload.delayed ?? []);
        setProblem(delayed.size > 0);
        const events = [
          ...(payload.events as WorkspaceEvent[]),
          ...lastEvents.filter((e) => delayed.has(e.kind)),
        ];
        seen = readSeen();
        if (!background()) {
          const open = events.filter(
            (e) =>
              visibleRefs.current.some((r) => isWorkspaceEventOpen(e, r)) &&
              Date.parse(e.at) > (Date.parse(seen[e.to] || "") || 0),
          );
          if (open.length) remember(open);
        }
        lastEvents = events;
        const unread = publish();
        const arrivals = newWorkspaceArrivals(events, baseline, ready, startedAt);
        for (const kind of ["chat", "insurance", "inquiry"] as const)
          if (!delayed.has(kind)) ready.add(kind);
        baseline = new Set(events.map((e) => e.id));
        if (arrivals.length) {
          window.dispatchEvent(new Event("sbh-workspace-update"));
          const ids = new Set(arrivals.map((e) => e.id));
          const latest = unread.find((e) => ids.has(e.id));
          if (latest) setNotice(latest);
        }
        if (!canSend()) {
          pending.clear();
          return;
        }
        updatePendingAlerts(pending, arrivals, unread);
        if (!pending.size) return;
        if (navigator.locks)
          await navigator.locks.request(key + ":delivery", { signal: controller.signal }, send);
        else await send();
      } catch {
        if (!controller.signal.aborted) setProblem(true);
      }
    };
    const scheduler = coalescedRefresh(update);
    refresh.current = () => {
      void scheduler.request();
    };
    const timer = setInterval(refresh.current, 15000);
    const change = () => {
      settings();
      title();
      refresh.current();
    };
    const sync = (event: StorageEvent) => {
      if (event.key === key + ":enabled" || event.key === key + ":channels" || event.key === null)
        settings();
      if (event.key === key + ":seen" || event.key === null) {
        seen = stored(key + ":seen", {});
        publish();
      }
    };
    document.addEventListener("visibilitychange", change);
    window.addEventListener("focus", change);
    window.addEventListener("blur", change);
    window.addEventListener("online", change);
    window.addEventListener("storage", sync);
    window.addEventListener("sbh-session-expired", expire);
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
      window.removeEventListener("sbh-session-expired", expire);
      total = 0;
      title();
    };
  }, [key]);
  useEffect(() => {
    refresh.current();
  }, [key, location.pathname, location.search, readable]);
  useEffect(() => {
    if (navigation.state === "submitting" && navigation.formMethod !== "GET") submitted.current = true;
    if (navigation.state === "idle" && submitted.current) {
      submitted.current = false;
      refresh.current();
    }
  }, [navigation.state, navigation.formMethod]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [notice]);
  async function toggle() {
    if (requesting || sessionExpired || deviceSupport() !== "available") return;
    setDeliveryStatus("");
    setRequesting(true);
    try {
      if (!enabled) {
        const result =
          Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
        setPermission(result);
        if (result !== "granted") {
          if (result === "default")
            setDeliveryStatus("Permission was dismissed. In-app notifications remain on.");
          return;
        }
      }
      if (!saveDesktopAlertPreference(key, !enabled)) {
        setDeliveryStatus(
          "This browser blocked access to notification settings. Check site storage permissions.",
        );
        return;
      }
      setEnabled(!enabled);
      return true;
    } catch {
      setDeliveryStatus(
        "Permission could not be requested. Check the notification settings for this site.",
      );
    } finally {
      setRequesting(false);
    }
  }
  function channel(kind: AlertKind) {
    if (!enabled || sessionExpired || requesting) return;
    const current = alertChannels(stored<unknown>(key + ":channels", null));
    const next = current.includes(kind) ? current.filter((k) => k !== kind) : [...current, kind];
    if (!next.length) {
      setDeliveryStatus("Leave at least one category on, or turn browser alerts off.");
      return;
    }
    if (save(key + ":channels", next)) {
      setChannels(next);
      setDeliveryStatus("");
    } else setDeliveryStatus("Changes couldn’t be saved. Check site storage permissions.");
  }
  return {
    ...feed,
    loaded,
    channels,
    channel,
    support,
    permission,
    requesting,
    enabled,
    toggle,
    problem,
    sessionExpired,
    notice,
    localOnly,
    deliveryStatus,
    markRead: (items: WorkspaceEvent[]) => mark.current(items),
    retry: () => refresh.current(),
    dismiss: () => setNotice(null),
  };
}
export type AdminAlerts = ReturnType<typeof useAdminAlerts>;
