import { Button } from "../components/ui/button";
import { DateField } from "../components/date-field";
import { dateRangeError, facilityToday } from "../lib/calendar";
import { Form, Link, data, useNavigation } from "react-router";
import { requireAdmin } from "../lib/auth.server";
import { can } from "../lib/permissions";
import { listLeads } from "../lib/leads.server";
import { listStaff } from "../lib/staff.server";
import { filterLeads } from "../lib/lead-filters";
import {
  leadKindLabels,
  leadStatusLabels,
  verificationLabels,
} from "../lib/leads.types";
import { privateHeaders } from "../lib/security.server";
import type { Route } from "./+types/admin.dashboard";
export function meta() {
  return [{ title: "Leads | SBH Admin" }];
}
export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requireAdmin(request);
  const url = new URL(request.url),
    insuranceOnly = url.pathname === "/admin/insurance";
  const params = new URLSearchParams(url.search);
  if (insuranceOnly) {
    params.set("kind", "insurance");
    params.delete("scope");
  } else {
    params.set("scope", "leads");
  }
  const [all, staff] = await Promise.all([listLeads(), listStaff()]);
  const visible = all.filter(
    (l) => identity.role !== "agent" || l.assignedTo === identity.id,
  );
  const matches = filterLeads(visible, params);
  const page = Math.max(
    1,
    Math.min(
      Math.ceil(matches.length / 25) || 1,
      Number(params.get("page")) || 1,
    ),
  );
  return data(
    {
      insuranceOnly,
      today: facilityToday(),
      identity,
      staff,
      leads: matches
        .slice((page - 1) * 25, page * 25)
        .map(({ insuranceDetails, memberId, ...lead }) => lead),
      count: matches.length,
      page,
      filters: Object.fromEntries(params),
      query: params.toString(),
      dateError: dateRangeError(
        params.get("from") || "",
        params.get("to") || "",
      ),
    },
    { headers: privateHeaders },
  );
}
export default function Dashboard({ loaderData: d }: Route.ComponentProps) {

  const base = d.insuranceOnly ? "/admin/insurance" : "/admin/leads";
  const busy = useNavigation().state !== "idle";
  function pageUrl(page: number) {
    const p = new URLSearchParams(d.query);
    p.set("page", String(page));
    return `${base}?${p}`;
  }
  return (
    <div className={`management directory-workbench ${d.insuranceOnly?"insurance-workbench":""}`}>
      <Form method="get" className="management-filters directory-toolbar" key={d.query} aria-label="Lead filters">
        <header className="directory-filter-header">
          <h2>{d.insuranceOnly ? "Find an insurance request" : "Find a lead"}</h2>
          <span>{d.count} {d.count === 1 ? "result" : "results"}</span>
        </header>
        <fieldset className="directory-record-filters">
          <legend>Record details</legend>
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={d.filters.q}
              placeholder="Name, email or phone"
            />
          </label>
          {!d.insuranceOnly && <label>
            Type
            <select
              name="kind"
              defaultValue={d.filters.kind || "all"}
            >
              <option value="all">All types</option>
              {Object.entries(leadKindLabels).filter(([kind]) => kind !== "insurance").map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>}
          <label>
            Status
            <select name="status" defaultValue={d.filters.status || "all"}>
              <option value="all">All active leads</option>
              {Object.entries(leadStatusLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Assigned to
            <select
              name="assignedTo"
              defaultValue={d.filters.assignedTo || "all"}
            >
              <option value="all">Everyone</option>
              <option value="unassigned">Unassigned</option>
              {d.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || s.email}
                  {!s.active ? " (inactive)" : ""}
                </option>
              ))}
            </select>
          </label>
          {d.insuranceOnly && (
          <label>
            Insurance review
            <select
              name="verification"
              defaultValue={d.filters.verification || "all"}
            >
              <option value="all">All outcomes</option>
              <option value="to_review">Needs review or follow-up</option>
              {Object.entries(verificationLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          )}
        </fieldset>
        <fieldset className="directory-received-filters">
          <legend>Date received</legend>
          <div className="directory-received-fields">
            <DateField name="from" label="From date" defaultValue={d.filters.from} maxDate={d.today} />
            <DateField name="to" label="Through date" defaultValue={d.filters.to} maxDate={d.today} />
          </div>
          <div className="directory-date-shortcuts" aria-label="Received date shortcuts">
            {[[0, "Today"], [6, "Last 7 days"], [29, "Last 30 days"]].map(([days, label]) => {
              const today = d.today;
              const start = new Date(today + "T12:00:00Z");
              start.setUTCDate(start.getUTCDate() - Number(days));
              const query = new URLSearchParams(d.query);
              query.delete("page");
              query.set("from", start.toISOString().slice(0, 10));
              query.set("to", today);
              const active = query.get("from") === d.filters.from && today === d.filters.to;
              return <Link key={days} to={base + "?" + query} className="admin-button secondary" aria-current={active ? "true" : undefined}>{label}</Link>;
            })}
          </div>
          <p className="management-help">Both dates are included. Dates use Eastern Time.</p>
          {d.dateError && <p className="management-error" role="alert">{d.dateError}</p>}
        </fieldset>
        <div className="management-actions">
          <Button className="admin-button" disabled={busy}>
            {busy ? "Loading…" : "Apply filters"}
          </Button>
          {d.insuranceOnly && (
            <input type="hidden" name="kind" value="insurance" />
          )}
          <Link to={base}>Reset</Link>
          {can(d.identity.role, "export") && (
            <a className="admin-button secondary" href={`/admin/export?${d.query}`}>Export filtered CSV ↓</a>
          )}
        </div>
      </Form>
      <div className="management-table">
        <table>
          <thead>
            <tr>
              {[
                "Received",
                "Name / contact",
                d.insuranceOnly ? "Insurance provider" : "Type",
                "Assigned to",
                "Status",
                ...(d.insuranceOnly ? ["Review"] : []),
                "",
              ].map((t, i) => (
                <th key={i}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.leads.map((l) => (
              <tr key={l.id}>
                <td>
                  {new Date(l.createdAt).toLocaleDateString("en-US", {
                    timeZone: "America/New_York",
                  })}
                </td>
                <td>
                  <strong>{l.name}</strong>
                  <small>{l.email || l.phone || "—"}</small>
                </td>
                <td>
                  {d.insuranceOnly
                    ? l.insurer || "Not provided"
                    : leadKindLabels[l.kind]}
                </td>
                <td>
                  {d.staff.find((s) => s.id === l.assignedTo)?.name ||
                    d.staff.find((s) => s.id === l.assignedTo)?.email ||
                    "Unassigned"}
                </td>
                <td>
                  <span
                    className={`management-badge ${l.status === "deleted" ? "muted" : ""}`}
                  >
                    {leadStatusLabels[l.status]}
                  </span>
                </td>
                {d.insuranceOnly && <td>{verificationLabels[l.verificationStatus || "pending"]}</td>}
                <td>
                  <Link to={`/admin/leads/${l.id}`}>Open →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!d.leads.length && (
          <p className="management-empty">
            No leads match this view. Adjust the filters or wait for a new
            inquiry.
          </p>
        )}
      </div>
      <div className="management-heading">
        <span>
          Page {d.page} of {Math.max(1, Math.ceil(d.count / 25))}
        </span>
        <div className="management-actions">
          {d.page > 1 && <Link to={pageUrl(d.page - 1)}>← Previous</Link>}
          {d.page * 25 < d.count && (
            <Link to={pageUrl(d.page + 1)}>Next →</Link>
          )}
        </div>
      </div>
    </div>
  );
}
