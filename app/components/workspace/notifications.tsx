import { useState } from "react";
import { Link } from "react-router";
import type { AdminAlerts } from "../../lib/use-admin-alerts";
import { alertLabels, type AlertKind } from "../../lib/admin-alerts";
import { formatFacilityTimestamp } from "../../lib/calendar";
import { Icon, type WorkspaceIcon } from "./icon";
import { Blank, IconButton, Notice, Sheet } from "./ui";

const glyphs: Record<AlertKind, WorkspaceIcon> = {
  chat: "ChatsCircle",
  insurance: "ShieldCheck",
  inquiry: "Tray",
};

/** Only request browser permission on a direct click. The bell still opens the inbox. */
export function NotificationAction({
  alerts: a,
  onSettings,
  toolbar = false,
}: {
  alerts: AdminAlerts;
  onSettings: () => void;
  toolbar?: boolean;
}) {
  const blocked = a.permission === "denied";
  const needsHelp = blocked || (a.support !== null && a.support !== "available");
  const settings = a.enabled || needsHelp;
  const label = a.requesting
    ? "Waiting for permission…"
    : a.enabled
      ? "Notifications on"
      : blocked
        ? "Notifications blocked"
        : needsHelp
          ? "Set up notifications"
          : "Enable notifications";
  return (
    <button
      type="button"
      className={"desk-notification-action" + (settings ? " settings" : "")}
      disabled={a.support === null || a.requesting || a.sessionExpired}
      aria-haspopup={toolbar && settings ? "dialog" : undefined}
      title={settings ? "Open notification settings" : "Receive alerts while the dashboard is open"}
      onClick={async () => {
        if (settings || !(await a.toggle())) onSettings();
      }}
    >
      {a.enabled && <Icon name="CheckCircle" />}
      <span aria-live="polite">{label}</span>
    </button>
  );
}

function DeviceSettings({ alerts: a }: { alerts: AdminAlerts }) {
  const supported = a.support === "available",
    blocked = a.permission === "denied";
  let hint =
    "Keep the dashboard open in a tab to receive alerts. Your browser may delay them in the background.";
  if (a.support === "insecure")
    hint = "Browser alerts require a secure connection. The inbox and badges are still available here.";
  else if (a.support === "home-screen")
    hint =
      "On iPhone or iPad, open this site in Safari, choose Share and Add to Home Screen, then open the saved app to enable notifications.";
  else if (!supported)
    hint = "This browser supports in-app updates only. Check the bell and section badges here.";
  else if (blocked)
    hint = "Open the site settings beside the address bar and allow notifications for this site. Return here to switch them on.";
  return (
    <div className="desk-stack">
      <section className="desk-alert-settings">
        <div>
          <h3>In this workspace</h3>
          <span className={"desk-tag" + (a.loaded && !a.problem && !a.sessionExpired ? " positive" : "")}>
            {a.sessionExpired ? "Signed out" : a.problem ? "Delayed" : !a.loaded ? "Connecting" : "On"}
          </span>
        </div>
        <p>The bell and sidebar count unread updates. Reading one doesn’t change a request’s status.</p>
      </section>
      <section className="desk-alert-settings">
        <div>
          <h3>Browser alerts</h3>
          {(!supported || blocked) && (
            <span className="desk-tag">{blocked ? "Blocked" : "Unavailable"}</span>
          )}
          {supported && !blocked && (
            <button
              type="button"
              role="switch"
              aria-label="Browser alerts on this device"
              aria-checked={a.enabled}
              className="desk-switch"
              onClick={() => void a.toggle()}
              disabled={a.requesting || a.sessionExpired}
            >
              <span />
              {a.requesting ? "Waiting…" : a.enabled ? "On" : "Off"}
            </button>
          )}
        </div>
        <p>{hint}</p>
        {supported && !blocked && a.enabled && (
          <fieldset className="desk-delivery-options" disabled={a.requesting || a.sessionExpired}>
            <legend>Alert me about</legend>
            {(["inquiry", "insurance", "chat"] as const).map((kind) => (
              <label className="desk-check" key={kind}>
                <input
                  type="checkbox"
                  checked={a.channels.includes(kind)}
                  onChange={() => a.channel(kind)}
                />
                {
                  { inquiry: "New inquiries", insurance: "Insurance requests", chat: "Visitor messages" }[
                    kind
                  ]
                }
              </label>
            ))}
          </fieldset>
        )}
        {a.deliveryStatus && <Notice error>{a.deliveryStatus}</Notice>}
      </section>
      <p>
        Settings apply to this browser and account. Browser alerts show the update type without names or
        message text.
      </p>
    </div>
  );
}
export function Notifications({
  alerts: a,
  onClose,
  startInSettings = false,
}: {
  alerts: AdminAlerts;
  onClose: () => void;
  startInSettings?: boolean;
}) {
  const [filter, setFilter] = useState("all"),
    [unreadOnly, setUnreadOnly] = useState(false),
    [count, setCount] = useState(25);
  const [delivery, setDelivery] = useState(startInSettings);
  const visible = a.events.filter(
    (e) => (filter === "all" || e.kind === filter) && (!unreadOnly || e.unread),
  );
  const unread = visible.filter((e) => e.unread);
  return (
    <Sheet title="Notifications" variant="drawer" onClose={onClose}>
      <div className="desk-alerts">
        <div role="group" aria-label="Notifications view" className="desk-switcher">
          <button type="button" aria-pressed={!delivery} onClick={() => setDelivery(false)}>
            Inbox
          </button>
          <button type="button" aria-pressed={delivery} onClick={() => setDelivery(true)}>
            Delivery settings
          </button>
        </div>
        {delivery ? (
          <DeviceSettings alerts={a} />
        ) : (
          <>
            {!a.sessionExpired && !a.enabled && (
              <div className="desk-inbox-enable">
                <NotificationAction alerts={a} onSettings={() => setDelivery(true)} />
                <p>Get alerts for inquiries, insurance requests and chats while the dashboard is open.</p>
              </div>
            )}
            {a.deliveryStatus && (
              <button type="button" className="desk-link" onClick={() => setDelivery(true)}>
                Check browser delivery <Icon name="CaretRight" />
              </button>
            )}
            <div className="desk-alert-filters">
              <select
                value={filter}
                aria-label="Notification category"
                onChange={(e) => {
                  setFilter(e.target.value);
                  setCount(25);
                }}
              >
                <option value="all">All updates</option>
                <option value="inquiry">Website inquiries</option>
                <option value="insurance">Insurance</option>
                <option value="chat">Live chat</option>
              </select>
              <label className="desk-check">
                <input
                  type="checkbox"
                  checked={unreadOnly}
                  onChange={(e) => {
                    setUnreadOnly(e.target.checked);
                    setCount(25);
                  }}
                />
                Unread only
              </label>
            </div>
            <div className="desk-alert-actions">
              <span aria-live="polite">{unread.length} unread</span>
              {unread.length > 0 && (
                <button type="button" className="desk-link" onClick={() => a.markRead(unread)}>
                  {filter === "all" ? "Mark all read" : "Mark group read"}
                </button>
              )}
              <IconButton icon="ArrowClockwise" label="Refresh notifications" onClick={a.retry} />
            </div>
            {a.sessionExpired ? (
              <Notice error>Sign in again to receive updates.</Notice>
            ) : a.problem ? (
              <Notice error>Some updates are delayed. We’ll keep trying.</Notice>
            ) : !a.loaded ? (
              <p role="status">Checking for updates…</p>
            ) : null}
            {a.localOnly && <p role="status">Read status can only be saved in this tab.</p>}
            {visible.length ? (
              <ul className="desk-alert-items">
                {visible.slice(0, count).map((e) => (
                  <li key={e.id} className={e.unread ? "unread" : ""}>
                    <Link to={e.to} onClick={onClose}>
                      <span className="desk-channel">
                        <Icon name={glyphs[e.kind]} />
                      </span>
                      <span>
                        <strong>
                          {e.unread && <i aria-label="Unread" />}
                          {alertLabels[e.kind]}
                        </strong>
                        <time dateTime={e.at}>{formatFacilityTimestamp(e.at)}</time>
                      </span>
                    </Link>
                    {e.unread ? (
                      <IconButton
                        icon="Check"
                        label={"Mark read · " + alertLabels[e.kind] + " · " + formatFacilityTimestamp(e.at)}
                        onClick={() => a.markRead([e])}
                      />
                    ) : (
                      <span className="desk-read">Read</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : a.loaded && !a.problem && !a.sessionExpired ? (
              <Blank icon="CheckCircle" title={unreadOnly ? "All caught up" : "No active updates"}>
                {filter === "all"
                  ? "New requests and visitor messages will appear here."
                  : "Choose another category to see more."}
              </Blank>
            ) : null}
            {visible.length > count && (
              <button type="button" className="desk-link" onClick={() => setCount((n) => n + 25)}>
                Show more ({visible.length - count})
              </button>
            )}
            <p className="desk-alert-foot">
              Shows new inquiries and open chats awaiting a reply. Read marks are saved in this browser.
            </p>
          </>
        )}
      </div>
    </Sheet>
  );
}
