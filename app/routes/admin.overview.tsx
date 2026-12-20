import { useState, useRef, useEffect } from "react";
import { useOutletContext } from "react-router";
import { Icon, type WorkspaceIcon } from "../components/workspace/icon";
import { Blank, IconButton, Notice, Sheet, Portrait } from "../components/workspace/ui";
import { queueTasks, intakeActivity, needsReview, type QueueTask } from "../lib/workspace-summary";
import type { WorkspaceEvent } from "../lib/admin-alerts";
import { data, Link, redirect, useRevalidator } from "react-router";
import { isAppwriteConfigured } from "../lib/appwrite.server";
import { requireAdmin } from "../lib/auth.server";
import { facilityToday, formatFacilityTimestamp } from "../lib/calendar";
import { listConversations } from "../lib/chat.server";
import { listContentRecords } from "../lib/content.server";
import { listLeads } from "../lib/leads.server";
import { can } from "../lib/permissions";
import { privateHeaders } from "../lib/security.server";
import { listStaff } from "../lib/staff.server";
import type { Route } from "./+types/admin.overview";

export function meta() {
  return [{ title: "Dashboard home | SBH Admin" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requireAdmin(request);
  const { searchParams } = new URL(request.url);
  if (
    ["q", "status", "kind", "from", "to", "assignedTo", "verification", "page"].some((key) =>
      searchParams.has(key),
    )
  ) {
    const destination = searchParams.get("kind") === "insurance" ? "/admin/insurance" : "/admin/leads";
    throw redirect(destination + "?" + searchParams);
  }
  const [allLeads, chats, content, staff] = await Promise.all([
    listLeads().catch(() => null),
    isAppwriteConfigured() ? listConversations(identity).catch(() => null) : null,
    can(identity.role, "content") ? listContentRecords().catch(() => null) : null,
    listStaff().catch(() => null),
  ]);
  const active = (allLeads ?? []).filter(
    (lead) => lead.status !== "deleted" && (identity.role !== "agent" || lead.assignedTo === identity.id),
  );
  const leads = active.filter((lead) => lead.kind !== "insurance");
  const insurance = active.filter((lead) => lead.kind === "insurance");
  const today = facilityToday();
  const { days, missingDates } = intakeActivity(active, today);
  const tasks = queueTasks(active, chats ?? [], staff ?? [], identity.id);
  const mine = leads.filter((l) => l.assignedTo === identity.id).length;
  return data(
    {
      canOwn: identity.role !== "viewer",
      actorId: identity.id,
      firstName: identity.name.trim().split(/\s+/)[0],
      today,
      assignedOnly: identity.role === "agent",
      leadTotals: allLeads && {
        new: leads.filter((l) => l.status === "new").length,
        active: leads.length,
        mine,
      },
      insurance: allLeads && {
        review: insurance.filter(needsReview).length,
        verified: insurance.filter((l) => l.verificationStatus === "verified").length,
        active: insurance.length,
      },
      chat: chats && { open: chats.filter((c) => c.status === "open").length },
      chatConfigured: isAppwriteConfigured(),
      content: can(identity.role, "content")
        ? {
            pages: content?.filter((c) => c.kind === "page" && c.published && !c.archived).length,
            posts: content?.filter((c) => c.kind === "post" && !c.archived).length,
          }
        : null,
      staff: can(identity.role, "staff") ? { active: staff?.filter((s) => s.active).length } : null,
      activity: allLeads ? days : null,
      missingDates,
      tasks,
    },
    { headers: privateHeaders },
  );
}

type OverviewData = Route.ComponentProps["loaderData"];
type Day = NonNullable<OverviewData["activity"]>[number];
function pretty(day: string, long = false) {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
    month: long ? "long" : "short",
    day: "numeric",
    ...(long ? { weekday: "long", year: "numeric" } : {}),
    timeZone: "UTC",
  });
}
function DayLink({ d, insurance = false }: { d: Day; insurance?: boolean }) {
  const count = insurance ? d.insurance : d.leads;
  return (
    <Link
      className="desk-link"
      to={(insurance ? "/admin/insurance" : "/admin/leads") + "?from=" + d.day + "&to=" + d.day}
      aria-label={pretty(d.day) + ", " + count + (insurance ? " insurance requests" : " leads")}
    >
      {count} {insurance ? "insurance" : count === 1 ? "lead" : "leads"} <Icon name="ArrowUpRight" />
    </Link>
  );
}
function Intake({ activity, missingDates }: { activity: Day[]; missingDates: number }) {
  const [days, setDays] = useState(7),
    [active, setActive] = useState(""),
    [showTable, setShowTable] = useState(false);
  const view = activity.slice(-days),
    peak = Math.max(4, Math.ceil(Math.max(...view.map((d) => d.count)) / 4) * 4);
  const selected = view.find((d) => d.day === active);
  const totals = view.reduce((total, d) => [total[0] + d.leads, total[1] + d.insurance], [0, 0]);
  return (
    <section className="desk-panel desk-intake" aria-label="Daily intake">
      <div className="desk-row-title">
        <h2>Inquiries received</h2>
        <select
          className="desk-compact-select"
          aria-label="Chart range"
          value={days}
          onChange={(e) => {
            setDays(Number(e.target.value));
            setActive("");
          }}
        >
          {[7, 14, 30].map((n) => (
            <option value={n} key={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="desk-legend">
        <span>
          Leads <b>{totals[0]}</b>
        </span>
        <span>
          Insurance <b>{totals[1]}</b>
        </span>
        <IconButton label="View chart as a table" icon="ListBullets" onClick={() => setShowTable(true)} />
      </div>
      {peak && totals[0] + totals[1] > 0 ? (
        <div className="desk-plot">
          <div className="desk-scale" aria-hidden="true">
            {[1, 0.75, 0.5, 0.25, 0].map((v) => (
              <span key={v}>{peak * v}</span>
            ))}
          </div>
          <div className="desk-bars">
            {view.map((d, i) => {
              const label =
                pretty(d.day) + ", " + d.leads + " leads and " + d.insurance + " insurance requests";
              return (
                <button
                  key={d.day}
                  type="button"
                  aria-pressed={active === d.day}
                  aria-label={label}
                  title={label}
                  onClick={() => setActive(active === d.day ? "" : d.day)}
                >
                  <span>
                    <i style={{ height: (d.count / peak) * 100 + "%" }}>
                      <i style={{ height: (d.insurance / (d.count || 1)) * 100 + "%" }} />
                    </i>
                  </span>
                  <time dateTime={d.day}>
                    {days === 7 ? d.label : i % (days === 14 ? 2 : 5) === 0 ? Number(d.day.slice(-2)) : ""}
                  </time>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <Blank icon="ChartBar" title="No inquiries in this period">
          Choose another range to see more.
        </Blank>
      )}
      <div className="desk-chart-caption" aria-live="polite">
        {selected ? (
          <>
            <strong>{pretty(selected.day)}</strong>
            <DayLink d={selected} />
            <DayLink d={selected} insurance />
          </>
        ) : (
          <>
            <Icon name="CalendarBlank" />
            {pretty(view[0].day)} – {pretty(view[view.length - 1].day)} · Eastern time
          </>
        )}
      </div>
      {!!missingDates && <p>{missingDates} received dates unavailable. These records are excluded.</p>}
      {showTable && (
        <Sheet title="Inquiries by day" onClose={() => setShowTable(false)}>
          <table className="desk-data-table">
            <thead>
              <tr>
                <th>Day (ET)</th>
                <th>Leads</th>
                <th>Insurance</th>
              </tr>
            </thead>
            <tbody>
              {view
                .slice()
                .reverse()
                .map((d) => (
                  <tr key={d.day}>
                    <th scope="row">{pretty(d.day)}</th>
                    <td>
                      <DayLink d={d} />
                    </td>
                    <td>
                      <DayLink d={d} insurance />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </Sheet>
      )}
    </section>
  );
}

const iconFor: Record<QueueTask["kind"], WorkspaceIcon> = {
  insurance: "ShieldCheck",
  inquiry: "Tray",
  chat: "ChatsCircle",
};
function SummaryLink({
  title,
  count,
  detail,
  to,
  onClick,
}: {
  title: string;
  count?: number;
  detail: string;
  to?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span>
        {title}
        <Icon name="ArrowUpRight" />
      </span>
      <strong>{count ?? "—"}</strong>
      <small>{count == null ? "Unavailable" : detail}</small>
    </>
  );
  return to ? (
    <Link to={to}>{body}</Link>
  ) : (
    <button type="button" onClick={onClick}>
      {body}
    </button>
  );
}
export default function AdminOverview({ loaderData: d }: Route.ComponentProps) {
  const { openNotifications, alertEvents, alertsReady } =
    useOutletContext<{
      openNotifications: () => void;
      alertEvents: WorkspaceEvent[];
      alertsReady: boolean;
    }>() ?? {};
  const [filter, setFilter] = useState("all"),
    [visible, setVisible] = useState(6);
  const work = useRef<HTMLSelectElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const revalidator = useRevalidator();
  const partial = !d.leadTotals || (d.chatConfigured && !d.chat);
  const unavailable =
    partial || (d.content && d.content.pages == null) || (d.staff && d.staff.active == null);
  const updates = new Set((alertEvents || []).filter((e) => e.kind === "chat").map((e) => e.to));
  const unassigned = d.tasks.filter((t) => t.unassigned);
  const list =
    filter === "mine" ? d.tasks.filter((t) => t.isMine) : filter === "unassigned" ? unassigned : d.tasks;
  const title = d.assignedOnly ? "Available chats" : "Unassigned";
  const quickLinks: [string, string, WorkspaceIcon, number | undefined][] = [
    [
      "Assigned leads",
      "/admin/leads?assignedTo=" + encodeURIComponent(d.actorId),
      "User",
      d.leadTotals?.mine,
    ],
  ];
  if (!d.canOwn)
    quickLinks.splice(
      0,
      1,
      ["All leads", "/admin/leads", "Tray", d.leadTotals?.active],
      ["Insurance inquiries", "/admin/insurance", "ShieldCheck", d.insurance?.active],
    );
  if (d.content)
    quickLinks.push(
      ["Published pages", "/admin/content", "Files", d.content.pages],
      ["Blog articles", "/admin/content?view=blog", "Article", d.content.posts],
    );
  if (d.staff) quickLinks.push(["Active staff", "/admin/staff", "UsersThree", d.staff.active]);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <div className="desk-today">
        <h1 ref={heading} tabIndex={-1}>
          Welcome back
          {d.firstName && (
            <>
              , <em>{d.firstName}</em>
            </>
          )}
          .
        </h1>
        <p>
          {pretty(d.today, true)} <span>Oldsmar, FL</span>
        </p>
      </div>
      {unavailable && (
        <Notice error>
          Some counts are unavailable.{" "}
          <button
            className="desk-link"
            onClick={() => void revalidator.revalidate()}
            disabled={revalidator.state !== "idle"}
          >
            Retry
          </button>
        </Notice>
      )}
      {d.assignedOnly && (
        <p className="desk-scope">Lead and insurance totals reflect your assigned records.</p>
      )}
      <div className="desk-summary">
        <SummaryLink
          title="New leads"
          count={d.leadTotals?.new}
          detail={d.leadTotals?.active + " active leads"}
          to="/admin/leads?status=new"
        />
        <SummaryLink
          title="Insurance to review"
          count={d.insurance?.review}
          detail={d.insurance?.verified + " coverage verified"}
          to="/admin/insurance?verification=to_review"
        />
        <SummaryLink
          title="Open chats"
          count={d.chat?.open}
          detail={alertsReady ? updates.size + " waiting for a reply" : "Active conversations"}
          to="/admin/chat?status=open"
        />
        <SummaryLink
          title={title}
          count={partial ? undefined : unassigned.length}
          detail={d.assignedOnly ? "Open to claim" : "Leads, insurance and chat"}
          onClick={() => {
            setFilter("unassigned");
            setVisible(6);
            work.current?.focus();
          }}
        />
      </div>
      <div className="desk-overview">
        <section className="desk-panel desk-tasks">
          <div className="desk-row-title">
            <h2>Needs attention</h2>
            <select
              className="desk-compact-select"
              ref={work}
              aria-label="Show work"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setVisible(6);
              }}
            >
              <option value="all">All work</option>
              <option value="mine">Assigned to me</option>
              <option value="unassigned">{title}</option>
            </select>
          </div>
          {list.length ? (
            <ul>
              {list.slice(0, visible).map((t) => (
                <li key={t.to}>
                  <Link to={t.to}>
                    <span className={"desk-channel " + t.kind}>
                      <Icon name={iconFor[t.kind]} />
                    </span>
                    <span className="desk-task">
                      <strong>{t.name || "Website visitor"}</strong>
                      <small>{updates.has(t.to) ? "Waiting for a reply" : t.label}</small>
                    </span>
                    <span className="desk-owner">
                      {!t.unassigned ? <Portrait name={t.owner} small /> : <Icon name="User" />}
                      {t.owner}
                    </span>
                    <time dateTime={t.at}>{formatFacilityTimestamp(t.at).split(",")[0]}</time>
                    <Icon name="CaretRight" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Blank
              icon={partial ? "WarningCircle" : "CheckCircle"}
              title={partial ? "Couldn’t check all queues" : "All caught up"}
            >
              {partial ? "Try refreshing the dashboard." : "No items need attention in this view."}
            </Blank>
          )}
          {list.length > 6 ? (
            <button
              type="button"
              className="desk-link"
              onClick={() => setVisible(visible >= list.length ? 6 : visible + 10)}
            >
              {visible >= list.length ? "Show first six" : "Show more · " + visible + " of " + list.length}
              <Icon name={visible >= list.length ? "ArrowUp" : "ArrowDown"} />
            </button>
          ) : (
            <button type="button" className="desk-link" onClick={openNotifications}>
              Review notifications <Icon name="ArrowRight" />
            </button>
          )}
        </section>
        {d.activity && <Intake activity={d.activity} missingDates={d.missingDates} />}
        <section className="desk-panel desk-quick">
          <h2>Workspace</h2>
          <div>
            {quickLinks.map(([name, path, icon, count]) => (
              <Link to={path} key={path}>
                <Icon name={icon} />
                {name}
                <b>{count ?? "—"}</b>
                <Icon name="CaretRight" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
