import { Button } from "../components/ui/button";
import { useEffect, useState } from "react";
import { DateField } from "../components/date-field";
import { applyReceivedShortcut, dateRangeError, facilityToday, formatFacilityDate } from "../lib/calendar";
import { Form, Link, data, useNavigation, useRevalidator } from "react-router";
import { requireAdmin } from "../lib/auth.server";
import { can } from "../lib/permissions";
import { listLeads } from "../lib/leads.server";
import { listStaff } from "../lib/staff.server";
import { filterLeads, leadPage, leadPageLinks, LEADS_PAGE_SIZE } from "../lib/lead-filters";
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
  const notice = params.get("notice") === "deleted" ? `${insuranceOnly ? "Insurance inquiry" : "Lead"} moved to Deleted.` : "";
  params.delete("notice");
  const today = facilityToday();
  applyReceivedShortcut(params, today);
  if (insuranceOnly) {
    params.set("kind", "insurance");
    params.delete("scope");
  } else {
    params.set("scope", "leads");
  }
  const [all, staff] = await Promise.all([listLeads().catch(() => null), listStaff().catch(() => null)]);
  const visible = (all ?? []).filter(
    (l) => identity.role !== "agent" || l.assignedTo === identity.id,
  );
  const matches = filterLeads(visible, params);
  const page = leadPage(params.get("page"), matches.length);
  return data(
    {
      insuranceOnly,
      notice,
      today,
      identity,
      staff: staff ?? [],
      staffUnavailable: staff === null,
      leadsUnavailable: all === null,
      leads: matches
        .slice((page - 1) * LEADS_PAGE_SIZE, page * LEADS_PAGE_SIZE)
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
  const revalidator = useRevalidator();
  const [filtersChanged, setFiltersChanged] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  useEffect(() => setFiltersChanged(false), [d.query]);
  function pageUrl(page: number) {
    const p = new URLSearchParams(d.query);
    p.set("page", String(page));
    return `${base}?${p}`;
  }
  return (
    <div className={`management directory-workbench ${d.insuranceOnly?"insurance-workbench":""}`}>
      {d.notice && <p role="status" className="management-success">{d.notice}</p>}
      <Form method="get" className="management-filters directory-toolbar" key={`${d.query}:${resetKey}`} aria-label={d.insuranceOnly ? "Insurance inquiry filters" : "Lead filters"} aria-busy={busy} onChange={() => setFiltersChanged(true)} onSubmit={() => setFiltersChanged(false)} onKeyDown={event => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement) || !["text", "search"].includes(event.target.type)) return;
        const apply = event.currentTarget.querySelector<HTMLButtonElement>("[data-apply-filters]");
        if (apply && !apply.disabled) { event.preventDefault(); event.currentTarget.requestSubmit(apply); }
      }}>
        <header className="directory-filter-header">
          <h2>{d.insuranceOnly ? "Find an insurance request" : "Find a lead"}</h2>
          <span role="status">{d.leadsUnavailable ? "Results unavailable" : d.dateError ? "Check date filters" : `${d.count} ${d.count === 1 ? "result" : "results"}`}</span>
        </header>
        {d.staffUnavailable && <div className="management-error" role="status"><p>Staff names are temporarily unavailable. The current assignment filter is retained.</p>{!d.leadsUnavailable && <button type="button" className="admin-button secondary" disabled={busy || revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Retry loading staff" : "Retrying…"}</button>}</div>}
        {d.leadsUnavailable && <div className="management-error" role="status"><p>Inquiries are temporarily unavailable. Your filters are still here.</p><button type="button" className="admin-button secondary" disabled={busy || revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Retry loading" : "Retrying…"}</button></div>}
        <fieldset className="directory-record-filters">
          <legend>Record details</legend>
          <label>
            Search
            <input
              name="q"
              type="search"
              defaultValue={d.filters.q}
              placeholder="Name, contact, insurer or message"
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
              <option value="all">{d.insuranceOnly ? "All active inquiries" : "All active leads"}</option>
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
              disabled={d.staffUnavailable}
            >
              {d.filters.assignedTo && d.filters.assignedTo !== "all" && d.filters.assignedTo !== "unassigned" && !d.staff.some(s => s.id === d.filters.assignedTo) && <option value={d.filters.assignedTo}>Selected assignment (name unavailable)</option>}
              <option value="all">Everyone</option>
              <option value="unassigned">Unassigned</option>
              {d.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || s.email}
                  {!s.active ? " (inactive)" : ""}
                </option>
              ))}
            </select>
            {d.staffUnavailable && <input type="hidden" name="assignedTo" value={d.filters.assignedTo || "all"} />}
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
        <fieldset className="directory-received-filters" aria-describedby="received-date-help">
          <legend>Date received</legend>
          <div className="directory-received-fields">
            <DateField name="from" label="From date" defaultValue={d.filters.from} maxDate={d.today} onValueChange={() => setFiltersChanged(true)} />
            <DateField name="to" label="Through date" defaultValue={d.filters.to} maxDate={d.today} onValueChange={() => setFiltersChanged(true)} />
          </div>
          <div className="directory-date-shortcuts" role="group" aria-label="Received date shortcuts">
            {[["today", 0, "Today"], ["week", 6, "Last 7 days"], ["month", 29, "Last 30 days"]].map(([shortcut, days, label]) => {
              const today = d.today;
              const start = new Date(today + "T12:00:00Z");
              start.setUTCDate(start.getUTCDate() - Number(days));
              const active = !filtersChanged && start.toISOString().slice(0, 10) === d.filters.from && today === d.filters.to;
              return <button key={shortcut} type="submit" name="received" value={shortcut} formNoValidate disabled={busy} className="admin-button secondary" aria-pressed={active}>{label}</button>;
            })}
          </div>
          <p id="received-date-help" className="management-help">Both dates are included, in Eastern Time. Records without a valid received date are excluded when filtering by date.</p>
          {d.dateError && <p className="management-error" role="alert">{filtersChanged ? "Previous filter: " : ""}{d.dateError}</p>}
        </fieldset>
        <div className="management-actions">
          <Button className="admin-button" disabled={busy} data-apply-filters>
            {busy ? "Loading…" : "Apply filters"}
          </Button>
          {d.insuranceOnly && (
            <input type="hidden" name="kind" value="insurance" />
          )}
          <Link to={base} onClick={() => { setFiltersChanged(false); setResetKey(key => key + 1); }}>Reset</Link>
          {can(d.identity.role, "export") && (
            filtersChanged || busy || d.dateError || d.leadsUnavailable
              ? <button type="button" className="admin-button secondary" disabled>{d.leadsUnavailable ? "Export unavailable" : d.dateError && !filtersChanged ? "Correct dates to export" : "Apply filters to export"}</button>
              : <a className="admin-button secondary" href={`/admin/export?${d.query}`}>Export filtered CSV ↓</a>
          )}
        </div>
      </Form>
      {filtersChanged && <p className="management-help" role="status">Filters have changed. Apply them to update results and browse result pages{can(d.identity.role, "export") ? " or export" : ""}.</p>}
      {d.leads.length > 0 && <p className="directory-scroll-hint" id="directory-scroll-hint">Scroll sideways to see all columns. Keyboard users can focus the table and use the left and right arrow keys.</p>}
      {d.dateError && !d.leadsUnavailable && <p className="management-empty">Correct the date filters and apply them to see results.</p>}
      {!d.leadsUnavailable && !d.dateError && <div className="management-table" role="region" aria-label={d.insuranceOnly ? "Insurance inquiries" : "Leads and inquiries"} aria-describedby={d.leads.length ? "directory-scroll-hint" : undefined} tabIndex={0}>
        <table>
          <caption className="sr-only">{d.insuranceOnly ? "Insurance inquiry results" : "Lead and inquiry results"}</caption>
          <thead>
            <tr>
              {[
                "Received",
                "Name / contact",
                d.insuranceOnly ? "Insurance provider" : "Type",
                "Assigned to",
                "Status",
                ...(d.insuranceOnly ? ["Review"] : []),
                "Action",
              ].map((t, i) => (
                <th key={i} scope="col">{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.leads.map((l) => (
              <tr key={l.id}>
                <td>
                  {formatFacilityDate(l.createdAt)}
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
                    (l.assignedTo ? "Assigned (name unavailable)" : "Unassigned")}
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
                  <Link to={`/admin/leads/${l.id}?${d.query}`} aria-label={`Open ${l.name}'s ${d.insuranceOnly ? "insurance inquiry" : "lead"}`}>Open →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!d.leads.length && (
          <p className="management-empty">
            No {d.insuranceOnly ? "insurance inquiries" : "leads"} match this view. Adjust or reset the filters to broaden your search.
          </p>
        )}
      </div>}
      {!d.leadsUnavailable && !d.dateError && <nav className="management-heading" aria-label={d.insuranceOnly ? "Insurance result pages" : "Lead result pages"}>
        <span role="status">
          {d.count ? `Showing ${(d.page - 1) * LEADS_PAGE_SIZE + 1}–${Math.min(d.page * LEADS_PAGE_SIZE, d.count)} of ${d.count} · ` : "No results · "}
          Page {d.page} of {Math.max(1, Math.ceil(d.count / LEADS_PAGE_SIZE))}
        </span>
        <div className="directory-pagination">
          {d.page > 1 && (filtersChanged ? <button type="button" className="admin-button secondary" disabled>← Previous</button> : <Link to={pageUrl(d.page - 1)}>← Previous</Link>)}
          {Math.ceil(d.count / LEADS_PAGE_SIZE) > 1 && leadPageLinks(d.page, d.count).map((page, index) => page === null
            ? <span key={`gap-${index}`} aria-hidden="true">…</span>
            : page === d.page
              ? <span key={page} className="directory-current-page" aria-current="page" aria-label={`Page ${page}, current page`}>{page}</span>
              : filtersChanged
                ? <button key={page} type="button" disabled aria-label={`Page ${page}`}>{page}</button>
                : <Link key={page} to={pageUrl(page)} aria-label={`Go to page ${page}`}>{page}</Link>)}
          {d.page * LEADS_PAGE_SIZE < d.count && (
            filtersChanged ? <button type="button" className="admin-button secondary" disabled>Next →</button> : <Link to={pageUrl(d.page + 1)}>Next →</Link>
          )}
        </div>
      </nav>}
    </div>
  );
}
