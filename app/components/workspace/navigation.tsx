import { useEffect, useRef, useState } from "react";
import { Form, Link, useLocation } from "react-router";
import type { AdminIdentity } from "../../lib/auth.server";
import { can, roleLabels, type StaffRole } from "../../lib/permissions";
import type { AdminAlerts } from "../../lib/use-admin-alerts";
import { Icon, type WorkspaceIcon } from "./icon";
import { IconButton, Portrait, Sheet } from "./ui";
import { NotificationAction, Notifications } from "./notifications";

type Destination = {
  name: string;
  path: string;
  icon: WorkspaceIcon;
  group?: string;
  count?: keyof AdminAlerts["counts"];
  terms?: string;
};
const overview: Destination = {
  name: "Overview",
  path: "/admin",
  icon: "SquaresFour",
  terms: "Home Dashboard",
};
const account: Destination = {
  name: "My account",
  path: "/admin/account",
  icon: "UserCircle",
  terms: "Photo name profile email",
};
const settings: Destination[] = [
  { ...account, name: "My profile" },
  {
    name: "Sign-in & sessions",
    path: "/admin/account?section=security",
    icon: "Key",
    terms: "Password change email devices",
  },
  {
    name: "Permissions",
    path: "/admin/account?section=access",
    icon: "Shield",
    terms: "Role access privileges",
  },
];
export function destinations(role: StaffRole) {
  const items: Destination[] = [
    overview,
    { name: "Leads & inquiries", path: "/admin/leads", icon: "Tray", count: "inquiry", terms: "Contacts" },
    {
      name: "Insurance",
      path: "/admin/insurance",
      icon: "ShieldCheck",
      count: "insurance",
      terms: "Verify requests",
    },
    {
      name: "Live chat",
      path: "/admin/chat",
      icon: "ChatsCircle",
      count: "chat",
      terms: "Inbox conversations messages",
    },
  ];
  if (can(role, "content"))
    items.push(
      {
        name: "Pages",
        path: "/admin/content",
        icon: "Files",
        group: "Website",
        terms: "Content website team bios photos",
      },
      {
        name: "Blog",
        path: "/admin/content?view=blog",
        icon: "Article",
        group: "Website",
        terms: "Write articles posts draft resources",
      },
    );
  if (can(role, "staff"))
    items.push({
      name: "Staff & access",
      path: "/admin/staff",
      icon: "UsersThree",
      group: "Administration",
      terms: "Accounts role team permissions",
    });
  return items;
}
export function workspaceLocation(path: string, search: string, kind?: string) {
  const params = new URLSearchParams(search);
  const post = kind === "post" || params.get("view") === "blog" || path === "/admin/content/new";
  const route = path.startsWith("/admin/content")
    ? post
      ? "/admin/content?view=blog"
      : "/admin/content"
    : kind === "insurance"
      ? "/admin/insurance"
      : path.replace(/^(\/admin\/leads)\/.+/, "$1").replace(/\/$/, "");
  const parent = [...destinations("superadmin"), account].find((item) => item.path === route) ?? overview;
  const child = path.endsWith("/preview")
    ? "Private preview"
    : path.startsWith("/admin/content/")
      ? post
        ? path === "/admin/content/new"
          ? "New article"
          : "Edit article"
        : "Edit page"
      : path.startsWith("/admin/leads/")
        ? kind === "insurance"
          ? "Review request"
          : "Lead details"
        : path === "/admin/staff" && params.has("member")
          ? params.get("member") === "new"
            ? "Add staff"
            : "Staff profile"
          : path === "/admin/chat" && params.has("id")
            ? "Conversation"
            : "";
  return {
    route,
    parent,
    child,
    title:
      child ||
      (
        { Pages: "Website pages", Blog: "Blog articles", Insurance: "Insurance inquiries" } as Record<
          string,
          string
        >
      )[parent.name] ||
      parent.name,
  };
}

type OpenPanel = "account" | "search" | "nav" | "notifications" | "delivery" | null;
type NavProps = {
  identity: AdminIdentity;
  alerts: AdminAlerts;
  service: string;
  section: ReturnType<typeof workspaceLocation>;
  panel: OpenPanel;
  setPanel: (value: OpenPanel) => void;
};
export function WorkspaceNav({ identity: user, alerts, service, section, panel, setPanel }: NavProps) {
  const location = useLocation(),
    dropdown = useRef<HTMLDivElement>(null),
    profile = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const close = () => setPanel(null);
  const showSearch = () => {
    setQuery("");
    setPanel("search");
  };
  const openNotifications = () => {
    alerts.dismiss();
    setPanel("notifications");
  };
  useEffect(() => {
    setPanel(null);
  }, [location.key, setPanel]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.key === "Escape" && panel === "account") {
        setPanel(null);
        profile.current?.focus();
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        setQuery("");
        setPanel("search");
      }
    }
    function outside(e: Event) {
      if (panel === "account" && e.target instanceof Node && !dropdown.current?.contains(e.target))
        setPanel(null);
    }
    document.addEventListener("keydown", shortcut);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", shortcut);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [panel, setPanel]);
  const items = destinations(user.role),
    name = user.name || roleLabels[user.role],
    count = Object.values(alerts.counts).reduce((a, b) => a + b, 0);
  const badge = (value: number) =>
    value > 0 ? <b aria-label={value + " unread"}>{value > 99 ? "99+" : value}</b> : null;
  const rail = (
    <>
      <Link to="/admin" className="desk-logo" onClick={close} aria-label="Swiss Behavioral Health overview">
        <img src="/logos/SBH_Logo_Horizontal_White.svg" alt="Swiss Behavioral Health" />
      </Link>
      <nav aria-label="Dashboard">
        {["", "Website", "Administration"].map((group) => {
          const groupLinks = items.filter((item) => (item.group || "") === group);
          return groupLinks.length ? (
            <div key={group} className="desk-nav-group">
              {group && <h2>{group}</h2>}
              {groupLinks.map((dest) => (
                <Link
                  key={dest.path}
                  to={dest.path}
                  className="desk-nav-item"
                  onClick={close}
                  aria-current={section.route === dest.path ? "page" : undefined}
                >
                  <Icon name={dest.icon} />
                  <span>{dest.name}</span>
                  {dest.count && badge(alerts.counts[dest.count])}
                </Link>
              ))}
            </div>
          ) : null;
        })}
      </nav>
      <div className="desk-rail-end">
        <button className="desk-nav-item" onClick={openNotifications} aria-haspopup="dialog">
          <Icon name="Bell" />
          Notifications
        </button>
        <Link
          to={account.path}
          className="desk-nav-item"
          aria-current={section.route === account.path ? "page" : undefined}
          onClick={close}
        >
          <Icon name="UserCircle" />
          My account
        </Link>
        <div className="desk-service">
          <i />
          {service}
        </div>
      </div>
    </>
  );
  const choices = [...items, ...settings].filter((item) =>
    [item.name, item.terms].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const findAlerts = "notifications browser alerts bell".includes(query.trim().toLowerCase());
  return (
    <>
      <aside className="desk-side">{rail}</aside>
      <header className="desk-toolbar">
        <IconButton
          label="Open navigation"
          className="desk-menu"
          icon="List"
          onClick={() => setPanel("nav")}
          aria-haspopup="dialog"
        />
        <div className="desk-crumb">
          <Icon name={section.parent.icon} />
          {section.child ? (
            <>
              <Link to={section.parent.path}>{section.parent.name}</Link>
              <Icon name="CaretRight" />
              <span>{section.child}</span>
            </>
          ) : (
            <span>{section.parent.name}</span>
          )}
        </div>
        <div className="desk-tools">
          <button
            type="button"
            aria-label="Find a workspace"
            aria-keyshortcuts="Control+k Meta+k"
            className="desk-search-open"
            onClick={showSearch}
            aria-haspopup="dialog"
          >
            <Icon name="MagnifyingGlass" />
            <span>Find a workspace</span>
            <kbd>⌘ K</kbd>
          </button>
          <NotificationAction
            alerts={alerts}
            toolbar
            onSettings={() => {
              alerts.dismiss();
              setPanel("delivery");
            }}
          />
          <button
            type="button"
            className="desk-bell desk-icon-button"
            aria-label={"Notifications, " + count + " unread"}
            aria-haspopup="dialog"
            onClick={openNotifications}
          >
            <Icon name="Bell" />
            {badge(count)}
          </button>
          <div className="desk-me" ref={dropdown}>
            <button
              type="button"
              className="desk-identity"
              ref={profile}
              aria-label={"My account, " + name}
              aria-expanded={panel === "account"}
              aria-controls={panel === "account" ? "desk-personal" : undefined}
              onClick={() => setPanel(panel === "account" ? null : "account")}
            >
              <Portrait name={name} photo={user.photo} />
              <span>
                <strong>{name}</strong>
                <small>{roleLabels[user.role]}</small>
              </span>
              <Icon name="CaretDown" />
            </button>
            {panel === "account" && (
              <div className="desk-personal" id="desk-personal">
                <div>
                  <strong>{name}</strong>
                  <small>{roleLabels[user.role]}</small>
                </div>
                {settings.map((d) => (
                  <Link onClick={close} to={d.path} key={d.path}>
                    <Icon name={d.icon} />
                    {d.name}
                  </Link>
                ))}
                <Form method="post" action="/admin/logout">
                  <button type="submit">
                    <Icon name="SignOut" />
                    Sign out
                  </button>
                </Form>
              </div>
            )}
          </div>
        </div>
      </header>
      {panel === "nav" && (
        <Sheet title="Workspace" variant="navigation" onClose={close}>
          {rail}
        </Sheet>
      )}
      {(panel === "notifications" || panel === "delivery") && (
        <Notifications alerts={alerts} onClose={close} startInSettings={panel === "delivery"} />
      )}
      {panel === "search" && (
        <Sheet title="Find a workspace" variant="search" onClose={close}>
          <label className="desk-search">
            <Icon name="MagnifyingGlass" />
            <input
              aria-label="Search dashboard sections"
              data-initial-focus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sections or settings"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget
                    .closest("dialog")
                    ?.querySelector<HTMLElement>(".desk-options > :first-child")
                    ?.click();
                  e.preventDefault();
                }
              }}
            />
          </label>
          <div className="desk-options">
            {choices.map((m) => (
              <Link key={m.path} to={m.path} onClick={close}>
                <Icon name={m.icon} />
                {m.name}
                <Icon name="CaretRight" />
              </Link>
            ))}
            {findAlerts && (
              <button type="button" onClick={openNotifications}>
                <Icon name="Bell" />
                Notifications
                <Icon name="CaretRight" />
              </button>
            )}
            {!choices.length && !findAlerts && <p role="status">No matching sections. Try another name.</p>}
          </div>
        </Sheet>
      )}
    </>
  );
}
export type WorkspacePanel = OpenPanel;
