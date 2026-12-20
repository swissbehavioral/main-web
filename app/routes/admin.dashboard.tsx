import { Icon } from "../components/workspace/icon";
import { Blank, Notice, Portrait } from "../components/workspace/ui";
import { useRef, useEffect, useState } from "react";
import { AdminReceivedCalendar } from "../components/admin-received-calendar";
import { applyReceivedShortcut, dateRangeError, facilityToday, formatFacilityDate } from "../lib/calendar";
import { Link, data, useNavigate, useNavigation, useRevalidator } from "react-router";
import { requireAdmin } from "../lib/auth.server";
import { can } from "../lib/permissions";
import { listLeads } from "../lib/leads.server";
import { listStaff } from "../lib/staff.server";
import { filterLeads, leadPage, leadPageLinks, LEADS_PAGE_SIZE } from "../lib/lead-filters";
import { leadKindLabels, leadStatusLabels, verificationLabels } from "../lib/leads.types";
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
  const notice =
    params.get("notice") === "deleted"
      ? `${insuranceOnly ? "Insurance inquiry" : "Lead"} moved to Deleted.`
      : "";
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
  const visible = (all ?? []).filter((l) => identity.role !== "agent" || l.assignedTo === identity.id);
  if (identity.role === "agent") params.delete("assignedTo");
  if (!insuranceOnly) params.delete("verification");
  const matches = filterLeads(visible, params);
  const page = leadPage(params.get("page"), matches.length);
  return data(
    {
      insuranceOnly,
      notice,
      today,
      identity,
      staff: (staff ?? [])
        .filter((s) => identity.role !== "agent" || s.id === identity.id)
        .map((s) => ({ id: s.id, name: s.name || s.email, active: s.active, role: s.role })),
      staffUnavailable: staff === null,
      leadsUnavailable: all === null,
      leads: matches
        .slice((page - 1) * LEADS_PAGE_SIZE, page * LEADS_PAGE_SIZE)
        .map(({ id, name, kind, reason, insurer, status, verificationStatus, assignedTo, createdAt }) => ({
          id,
          name,
          kind,
          reason,
          insurer,
          status,
          verificationStatus,
          assignedTo,
          createdAt,
        })),
      count: matches.length,
      page,
      filters: Object.fromEntries(params),
      query: params.toString(),
      dateError: dateRangeError(params.get("from") || "", params.get("to") || ""),
    },
    { headers: privateHeaders },
  );
}
export default function Dashboard({ loaderData: d }: Route.ComponentProps) {
  const base = d.insuranceOnly ? "/admin/insurance" : "/admin/leads",
    filters = d.filters;
  const navigate = useNavigate(),
    navigation = useNavigation(),
    revalidator = useRevalidator();
  const busy = navigation.state !== "idle",
    [query, setQuery] = useState(filters.q ?? "");
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panel = useRef<HTMLFormElement>(null);
  const editableAssignment = d.identity.role !== "agent",
    canExport = can(d.identity.role, "export");
  const dirty = query.trim() !== (filters.q || "").trim();
  const order = filters.order === "asc" ? "asc" : "desc";
  useEffect(() => {
    if (!pending.current) setQuery(filters.q ?? "");
  }, [filters.q]);
  useEffect(() => () => clearTimeout(pending.current), []);
  function update(extra: Record<string, string> = {}, replace = false) {
    clearTimeout(pending.current);
    pending.current = undefined;
    const params = new URLSearchParams();
    if (panel.current)
      for (const [field, value] of new FormData(panel.current)) {
        if (typeof value === "string" && value.trim() && (field === "q" || value !== "all"))
          params.set(field, value.trim());
      }
    for (const [key, value] of Object.entries(extra)) value ? params.set(key, value) : params.delete(key);
    void navigate(base + (params.size ? "?" + params : ""), { replace, preventScrollReset: true });
  }
  const pageUrl = (page: number) => {
    const p = new URLSearchParams(d.query);
    p.set("page", String(page));
    return base + "?" + p;
  };
  const pageCount = Math.ceil(d.count / LEADS_PAGE_SIZE);
  const filtered = !!(
    filters.q ||
    filters.from ||
    filters.to ||
    ["status", "assignedTo", d.insuranceOnly ? "verification" : "kind"].some(
      (k) => filters[k] && filters[k] !== "all",
    )
  );
  const reset = () => {
    clearTimeout(pending.current);
    pending.current = undefined;
    setQuery("");
    void navigate(base, { preventScrollReset: true });
  };
  const toggleOrder = () => update({ order: order === "asc" ? "desc" : "asc" });
  const heading = d.insuranceOnly ? "Insurance inquiry filters" : "Lead filters";
  const sortButton = (
    <button
      type="button"
      className="desk-sort"
      aria-label={"Sort by received date, " + (order === "asc" ? "newest" : "oldest") + " first"}
      onClick={toggleOrder}
    >
      Received <Icon name={order === "asc" ? "ArrowUp" : "ArrowDown"} />
    </button>
  );
  return (
    <section
      className="desk-directory"
      aria-label={d.insuranceOnly ? "Insurance requests" : "Inquiry directory"}
    >
      <div className="desk-head">
        <h1 tabIndex={-1}>{d.insuranceOnly ? "Insurance inquiries" : "Leads & inquiries"}</h1>
        {canExport && (
          <div className="desk-top-actions">
            {dirty || busy || d.dateError || d.leadsUnavailable || !d.count ? (
              <button className="desk-btn secondary" disabled>
                <Icon name="DownloadSimple" />
                Export CSV
              </button>
            ) : (
              <a
                href={"/admin/export?" + d.query}
                className="desk-btn secondary"
                download
                title={"Download " + d.count + " matching records"}
              >
                <Icon name="DownloadSimple" />
                Export CSV
              </a>
            )}
          </div>
        )}
      </div>
      {d.notice && <Notice>{d.notice}</Notice>}
      <div className="desk-panel desk-list-panel">
        <form
          ref={panel}
          autoComplete="off"
          method="get"
          action={base}
          aria-label={heading}
          className={"desk-filters" + (editableAssignment ? "" : " limited")}
          onSubmit={(event) => {
            event.preventDefault();
            if (!(event.target as HTMLElement).closest("dialog")) update();
          }}
        >
          <input type="hidden" name="from" value={filters.from || ""} />
          <input type="hidden" name="to" value={filters.to || ""} />
          {order === "asc" && <input type="hidden" name="order" value={order} />}
          <label className="desk-field">
            Search
            <span className="desk-search">
              <Icon name="MagnifyingGlass" />
              <input
                name="q"
                type="search"
                maxLength={256}
                placeholder={d.insuranceOnly ? "Name, provider or ID" : "Name, message or ID"}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  clearTimeout(pending.current);
                  pending.current = setTimeout(() => update({}, true), 350);
                }}
              />
            </span>
          </label>
          {d.insuranceOnly ? (
            <label className="desk-field">
              Verification
              <select
                key={filters.verification || "all"}
                name="verification"
                defaultValue={filters.verification || "all"}
                onChange={() => update()}
              >
                <option value="all">Any verification</option>
                <option value="to_review">To review</option>
                {Object.entries(verificationLabels).map(([id, title]) => (
                  <option value={id} key={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="desk-field">
              Source
              <select
                key={filters.kind || "all"}
                name="kind"
                defaultValue={filters.kind || "all"}
                onChange={() => update()}
              >
                <option value="all">All sources</option>
                <option value="inquiry">General inquiry</option>
                <option value="chat">Live chat</option>
              </select>
            </label>
          )}
          <label className="desk-field">
            Status
            <select
              name="status"
              key={filters.status || "all"}
              defaultValue={filters.status || "all"}
              onChange={() => update()}
            >
              <option value="all">All active</option>
              {Object.entries(leadStatusLabels).map(([id, name]) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {editableAssignment && (
            <label className="desk-field">
              Assigned to
              <select
                name="assignedTo"
                disabled={d.staffUnavailable}
                key={filters.assignedTo || "all"}
                defaultValue={filters.assignedTo || "all"}
                onChange={() => update()}
              >
                <option value="all">Everyone</option>
                <option value="unassigned">Unassigned</option>
                {filters.assignedTo &&
                  !["all", "unassigned"].includes(filters.assignedTo) &&
                  !d.staff.some((s) => s.id === filters.assignedTo) && (
                    <option value={filters.assignedTo}>Name unavailable</option>
                  )}
                {d.staff
                  .filter((s) => s.role !== "viewer" || s.id === filters.assignedTo)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.id === d.identity.id ? " (me)" : ""}
                      {!s.active ? " (inactive)" : ""}
                    </option>
                  ))}
              </select>
              {d.staffUnavailable && (
                <input type="hidden" name="assignedTo" value={filters.assignedTo || "all"} />
              )}
            </label>
          )}
          <AdminReceivedCalendar
            today={d.today}
            from={filters.from}
            to={filters.to}
            onApply={(from, to) => update({ from, to })}
          />
          <noscript>
            <button className="desk-btn" type="submit">
              Apply filters
            </button>
          </noscript>
        </form>
        {d.staffUnavailable || d.leadsUnavailable ? (
          <Notice error>
            {d.leadsUnavailable
              ? "Inquiries are temporarily unavailable. Your filters are still here."
              : "Staff names are temporarily unavailable. The current assignment filter is retained."}{" "}
            <button
              type="button"
              className="desk-link"
              disabled={busy || revalidator.state !== "idle"}
              onClick={() => void revalidator.revalidate()}
            >
              Retry loading
            </button>
          </Notice>
        ) : null}
        {d.dateError && <Notice error>{d.dateError}</Notice>}
        <div className="desk-list-count">
          <strong role="status">
            {d.leadsUnavailable
              ? "Unavailable"
              : busy || dirty
                ? "Updating…"
                : d.count + " " + (d.count === 1 ? "result" : "results")}
          </strong>
          {(filtered || dirty) && (
            <button className="desk-link" type="button" onClick={reset}>
              <Icon name="X" />
              Clear filters
            </button>
          )}
          <span>{d.identity.role === "agent" ? "Assigned to me · " : ""}Eastern time</span>
          {sortButton}
        </div>
        {!d.leadsUnavailable &&
          !d.dateError &&
          (d.leads.length ? (
            <div className="desk-directory-rows" aria-busy={busy}>
              <div className="desk-directory-header">
                <span>Name</span>
                <span>{d.insuranceOnly ? "Provider" : "Reason"}</span>
                <span>{d.insuranceOnly ? "Verification" : "Source"}</span>
                <span>Status</span>
                <span>Assigned to</span>
                {sortButton}
                <span />
              </div>
              <ul>
                {d.leads.map((l) => {
                  const assigned = d.staff.find((s) => s.id === l.assignedTo);
                  return (
                    <li key={l.id}>
                      <Link
                        className="desk-directory-row"
                        to={"/admin/leads/" + encodeURIComponent(l.id) + (d.query ? "?" + d.query : "")}
                      >
                        <span className="desk-person">
                          <Portrait name={l.name} small />
                          <strong>{l.name || "Website visitor"}</strong>
                        </span>
                        <span className="desk-origin">
                          {(d.insuranceOnly ? l.insurer : l.reason) || "Not provided"}
                        </span>
                        <span className="desk-source">
                          {d.insuranceOnly ? (
                            <span
                              className={
                                "desk-tag" + (l.verificationStatus === "verified" ? " positive" : "")
                              }
                            >
                              {verificationLabels[l.verificationStatus || "pending"]}
                            </span>
                          ) : (
                            leadKindLabels[l.kind]
                          )}
                        </span>
                        <span
                          className={
                            "desk-tag desk-record-status " + (l.status === "new" ? "positive" : "muted")
                          }
                        >
                          {leadStatusLabels[l.status]}
                        </span>
                        <span className="desk-owner">
                          {!l.assignedTo ? (
                            <>
                              <Icon name="User" />
                              Unassigned
                            </>
                          ) : (
                            <>
                              <Portrait name={assigned?.name || "Staff"} small />
                              {assigned?.name || "Assigned"}
                            </>
                          )}
                        </span>
                        <time dateTime={l.createdAt}>{formatFacilityDate(l.createdAt)}</time>
                        <Icon name="CaretRight" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <Blank
              title={filtered ? "No matching records" : "No records yet"}
              icon={filtered ? "MagnifyingGlass" : "Tray"}
            >
              {filtered
                ? "Change your search or clear filters to try again."
                : "New submissions will appear here."}
            </Blank>
          ))}
        {!d.leadsUnavailable && pageCount > 1 && (
          <nav className="desk-pagination" aria-label="Result pages">
            <span>
              {(d.page - 1) * LEADS_PAGE_SIZE + 1}–{Math.min(d.page * LEADS_PAGE_SIZE, d.count)} of{" "}
              {d.count}
            </span>
            <div>
              {d.page > 1 && (
                <Link to={pageUrl(d.page - 1)} aria-label="Previous page">
                  <Icon name="CaretLeft" />
                </Link>
              )}
              {leadPageLinks(d.page, d.count).map((page, i) =>
                page === null ? (
                  <span key={"gap" + i}>…</span>
                ) : page === d.page ? (
                  <span key={page} aria-current="page" aria-label={"Page " + page + ", current page"}>
                    {page}
                  </span>
                ) : (
                  <Link key={page} to={pageUrl(page)} aria-label={"Go to page " + page}>
                    {page}
                  </Link>
                ),
              )}
              {d.page < pageCount && (
                <Link to={pageUrl(d.page + 1)} aria-label="Next page">
                  <Icon name="CaretRight" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
