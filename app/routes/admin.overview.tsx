import { ArrowRight, FileText, Users } from "lucide-react";
import { data, Link, redirect, useRevalidator } from "react-router";
import { isAppwriteConfigured } from "../lib/appwrite.server";
import { requireAdmin } from "../lib/auth.server";
import { facilityDay, facilityToday } from "../lib/calendar";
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
  if (["q", "status", "kind", "from", "to", "assignedTo", "verification", "page"].some(key => searchParams.has(key))) {
    const destination = searchParams.get("kind") === "insurance" ? "/admin/insurance" : "/admin/leads";
    throw redirect(destination + "?" + searchParams);
  }
  const [allLeads, chats, content, staff] = await Promise.all([
    listLeads().catch(() => null),
    isAppwriteConfigured() ? listConversations(identity).catch(() => null) : null,
    can(identity.role, "content") ? listContentRecords().catch(() => null) : null,
    can(identity.role, "staff") ? listStaff().catch(() => null) : null,
  ]);
  const active = (allLeads ?? []).filter(lead =>
    lead.status !== "deleted" && (identity.role !== "agent" || lead.assignedTo === identity.id),
  );
  const leads = active.filter(lead => lead.kind !== "insurance");
  const insurance = active.filter(lead => lead.kind === "insurance");
  const today = facilityToday();
  const receivedByDay = new Map<string, number>();
  let missingDates = 0;
  for (const lead of active) {
    const day = facilityDay(lead.createdAt);
    if (!day) { missingDates++; continue; }
    receivedByDay.set(day, (receivedByDay.get(day) ?? 0) + 1);
  }
  const activity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      count: receivedByDay.get(day) ?? 0,
    };
  });
  return data({
    leadTotals: allLeads && { active: leads.length, new: leads.filter(lead => lead.status === "new").length, admitted: leads.filter(lead => lead.status === "admitted").length },
    insurance: allLeads && {
      active: insurance.length,
      review: insurance.filter(lead => !["verified", "not_eligible"].includes(lead.verificationStatus ?? "pending")).length,
      verified: insurance.filter(lead => lead.verificationStatus === "verified").length,
    },
    chat: chats && { open: chats.filter(chat => chat.status === "open").length, closed: chats.filter(chat => chat.status === "closed").length },
    chatConfigured: isAppwriteConfigured(),
    content: can(identity.role, "content") ? { published: content?.filter(record => !record.archived && record.published).length } : null,
    staff: can(identity.role, "staff") ? { active: staff?.filter(member => member.active).length } : null,
    activity: allLeads ? activity : null,
    missingDates: allLeads ? missingDates : 0,
    assignedOnly: identity.role === "agent",
  }, { headers: privateHeaders });
}

export default function AdminOverview({ loaderData: overview }: Route.ComponentProps) {
  const revalidator = useRevalidator();
  const unavailable = !overview.leadTotals || (overview.chatConfigured && !overview.chat) || (overview.content && overview.content.published == null) || (overview.staff && overview.staff.active == null);
  const activity = overview.activity ?? [];
  const peak = Math.max(0, ...activity.map(day => day.count));
  const step = Math.max(1, Math.ceil(peak / 4));
  const axis = [step * 4, step * 3, step * 2, step, 0];
  const total = activity.reduce((sum, day) => sum + day.count, 0);
  const queues = [
    {
      title: "Leads & inquiries", to: "/admin/leads", action: "Open leads",
      priority: overview.leadTotals && { count: overview.leadTotals.new, label: "New leads", to: "/admin/leads?status=new" },
      details: overview.leadTotals ? [["All leads", overview.leadTotals.active], ["Admitted", overview.leadTotals.admitted]] : [],
      unavailable: "Lead totals unavailable",
    },
    {
      title: "Insurance inquiries", to: "/admin/insurance", action: "Open insurance",
      priority: overview.insurance && { count: overview.insurance.review, label: "Need review or follow-up", to: "/admin/insurance?verification=to_review" },
      details: overview.insurance ? [["All requests", overview.insurance.active], ["Coverage verified", overview.insurance.verified]] : [],
      unavailable: "Insurance totals unavailable",
    },
    {
      title: "Live chat", to: "/admin/chat", action: "Open inbox",
      priority: overview.chat && { count: overview.chat.open, label: "Open conversations", to: "/admin/chat?status=open" },
      details: overview.chat ? [["Closed conversations", overview.chat.closed]] : [],
      unavailable: overview.chatConfigured ? "Chat totals unavailable" : "Live chat unavailable in this workspace",
    },
  ];
  return (
    <div className="workspace-overview">
      {unavailable && <div className="management-error" role="status"><p>Some dashboard information is temporarily unavailable.</p><button type="button" className="admin-button secondary" disabled={revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Retry loading" : "Retrying…"}</button></div>}
      {overview.assignedOnly && <p className="management-help">Lead and insurance totals reflect your assigned records.</p>}
      <section className="overview-register" aria-labelledby="queue-title">
        <header><h2 id="queue-title">Admissions queues</h2><span>Excludes deleted records</span></header>
        {queues.map(queue => (
          <div className="overview-queue" key={queue.to}>
            <h3>{queue.title}</h3>
            {queue.priority ? (
              <Link className="overview-queue-priority" to={queue.priority.to}>
                <strong>{queue.priority.count}</strong>
                <span>{queue.priority.label}</span>
              </Link>
            ) : <p className="management-help" role="status">{queue.unavailable}</p>}
            <dl>{queue.details.map(([label, count]) => (
              <div key={label}><dt>{label}</dt><dd>{count}</dd></div>
            ))}</dl>
            <Link className="overview-queue-open" to={queue.to}>{queue.action}<ArrowRight aria-hidden="true" /></Link>
          </div>
        ))}
      </section>
      <section className="directory-activity-panel overview-activity" aria-labelledby="overview-activity">
        <header>
          <div><h2 id="overview-activity">Lead and insurance activity</h2><p>{overview.activity ? `${total} non-deleted records received in the last 7 days` : "Activity is temporarily unavailable"}</p>{overview.missingDates > 0 && <p>{overview.missingDates} {overview.missingDates === 1 ? "record has" : "records have"} an unavailable received date and cannot be included in the chart.</p>}</div>
          <span>Eastern time</span>
        </header>
        {overview.activity && <div className="intake-chart">
          <div className="intake-chart-axis" aria-hidden="true">{axis.map(value => <span key={value}>{value}</span>)}</div>
          <div className="intake-chart-grid" aria-hidden="true">{axis.map(value => <i key={value} />)}</div>
          <ul className="intake-chart-bars" aria-label="Daily intake counts, Eastern Time">
            {activity.map((day, index) => (
              <li key={day.day} className={index === 6 ? "intake-chart-today" : undefined}>
                <span className="sr-only">{index === 6 ? "Today, " : ""}{day.day}: {day.count} received</span>
                <div className="intake-chart-bar-area" aria-hidden="true">
                  <div className="intake-chart-bar" style={{ height: `${day.count / axis[0] * 100}%` }}>
                    <span>{day.count}</span>
                  </div>
                </div>
                <time dateTime={day.day} aria-hidden="true">{index === 6 ? "Today" : day.label}</time>
              </li>
            ))}
          </ul>
        </div>}
      </section>
      {(overview.content || overview.staff) && (
        <nav className="overview-tools" aria-label="Workspace management">
          {overview.content && <Link to="/admin/content"><FileText aria-hidden="true" /> Pages &amp; blog <small>{overview.content.published == null ? "Count unavailable" : `${overview.content.published} published`}</small></Link>}
          {overview.staff && <Link to="/admin/staff"><Users aria-hidden="true" /> Staff &amp; access <small>{overview.staff.active == null ? "Count unavailable" : `${overview.staff.active} active`}</small></Link>}
        </nav>
      )}
    </div>
  );
}
