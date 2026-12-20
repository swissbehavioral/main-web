import type { ShouldRevalidateFunctionArgs } from "react-router";
import { Link, data, useRevalidator, useSearchParams } from "react-router";
import { sortLibraryEntries } from "../lib/content-library";
import { formatFacilityDate } from "../lib/calendar";
import { team } from "../data/team";
import { getStaffProfile } from "../lib/staff-profile";
import { requirePermission } from "../lib/auth.server";
import { listContentRecords } from "../lib/content.server";
import type { ContentRecord } from "../lib/content.types";
import { privateHeaders } from "../lib/security.server";
import { withLibraryContext } from "../lib/admin-navigation";
import type { Route } from "./+types/admin.content";

const categories = ["Main pages", "Treatment & care", "Admissions & insurance", "Team & facility", "Resources & policies"] as const;

function pageCategory(path: string) {
  if (/^\/(treatment|what-we-treat|support-beyond-treatment)(\/|$)/.test(path)) return "Treatment & care";
  if (/^\/(admissions|speak-with-admissions|insurance|verify-insurance|contact)$/.test(path)) return "Admissions & insurance";
  if (/^\/(team|gallery)(\/|$)/.test(path)) return "Team & facility";
  if (/^\/(resources|privacy|terms|licensing|faq)$/.test(path)) return "Resources & policies";
  return "Main pages";
}

function recordStatus(record: ContentRecord) {
  if (record.archived) return "Archived";
  if (!record.published) return "Draft";
  return JSON.stringify(record.draft) === JSON.stringify(record.published) ? "Published" : "Unpublished edits";
}

export async function loader({ request }: Route.LoaderArgs) {
  await requirePermission(request, "content");
  const records = await listContentRecords().catch(() => null);
  const pages = (records ?? []).filter(record => record.kind === "page");
  const teamPage = pages.find(page => page.id === "page-team");
  const profiles = teamPage ? team.members.flatMap(member => {
    const profile = getStaffProfile(teamPage.draft, member.id);
    return profile ? [{ id: profile.id, name: profile.name }] : [];
  }) : [];
  return data({ pages, posts: (records ?? []).filter(record => record.kind === "post"), profiles, unavailable: records === null }, { headers: privateHeaders });
}

export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search ? false : defaultShouldRevalidate;
}

export function meta() {
  return [{ title: "Pages & blog | SBH Admin" }];
}

export default function Content({ loaderData: { pages, posts, profiles, unavailable } }: Route.ComponentProps) {
  const [params, setParams] = useSearchParams();
  const revalidator = useRevalidator();
  const blog = params.get("view") === "blog";
  const query = params.get("q") || "";
  const category = params.get("category") || "";
  const status = params.get("status") || "";
  const sort = params.get("sort") === "title" ? "title" : "recent";
  const filtered = !!(query || status || (!blog && category));
  const entries = (blog ? posts : pages).flatMap(record => {
    const entry = {
      id: record.id,
      title: record.path === "/" ? "Home" : record.draft.title || "Untitled article",
      path: record.path,
      publicPath: record.published?.path,
      edit: `/admin/content/${record.id}`,
      category: pageCategory(record.path),
      status: recordStatus(record),
      updatedAt: record.updatedAt,
      live: !!record.published && !record.archived,
    };
    return record.id === "page-team" ? [entry, ...profiles.map(profile => ({
      ...entry,
      id: `staff-${profile.id}`,
      title: profile.name,
      path: `/team/${profile.id}`,
      publicPath: `/team/${profile.id}`,
      edit: `${entry.edit}?section=${profile.id}`,
    }))] : [entry];
  });
  const results = sortLibraryEntries(entries.filter(entry =>
    `${entry.title} ${entry.path} ${entry.category}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (blog || !category || category === entry.category) &&
    (!status || status === entry.status),
  ), sort);
  const pageCount = Math.max(1, Math.ceil(results.length / 12));
  const requestedPage = Number(params.get("page"));
  const page = Number.isInteger(requestedPage) ? Math.max(1, Math.min(pageCount, requestedPage)) : 1;

  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true, preventScrollReset: true });
  }

  if (unavailable) return <div className="management content-library"><h2>Pages &amp; blog</h2><div className="management-error" role="status"><p>The content library is temporarily unavailable. Please try again.</p><button type="button" className="admin-button secondary" disabled={revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Retry loading" : "Retrying…"}</button></div></div>;

  return (
    <div className="management content-library">
      <div className="management-heading">
        <div><h2>{blog ? "Blog articles" : "Website pages"}</h2><p>{blog ? "Write, preview and publish articles in Resources." : "Search by name or filter by area to find the page you want to update."}</p></div>
        {blog && <Link className="admin-button" to={withLibraryContext("/admin/content/new", params.toString())}>Write an article +</Link>}
      </div>
      <nav className="workspace-tabs" aria-label="Content library">
        <Link to="/admin/content?view=pages" aria-current={!blog ? "page" : undefined}>Website pages <span>{pages.length + profiles.length}</span></Link>
        <Link to="/admin/content?view=blog" aria-current={blog ? "page" : undefined}>Blog articles <span>{posts.length}</span></Link>
      </nav>
      <div className="library-toolbar">
        <label>{blog ? "Find an article" : "Find a page"}<input type="search" value={query} onChange={event => change("q", event.target.value)} placeholder="Search by title or URL" /></label>
        {!blog && <label>Page area<select value={category} onChange={event => change("category", event.target.value)}><option value="">All areas</option>{categories.map(area => <option key={area}>{area}</option>)}</select></label>}
        <label>Sort by<select value={sort} onChange={event => change("sort", event.target.value)}><option value="recent">Recently updated</option><option value="title">Title A–Z</option></select></label>
        <label>Status<select value={status} onChange={event => change("status", event.target.value)}><option value="">All statuses</option><option>Published</option><option>Unpublished edits</option><option>Draft</option><option>Archived</option></select></label>
        <div className="library-results-summary">
          <span role="status">{results.length} {results.length === 1 ? "result" : "results"}</span>
          {filtered && <Link to={blog ? "/admin/content?view=blog" : "/admin/content"}>Clear filters</Link>}
        </div>
      </div>
      <ul className="page-library-list" aria-label={blog ? "Blog articles" : "Website pages"}>
        {results.slice((page - 1) * 12, page * 12).map(entry => (
          <li key={entry.id}>
            <div className="page-library-title">
              {!blog && <span>{entry.category}</span>}
              <h3><Link to={withLibraryContext(entry.edit, params.toString())}>{entry.title}</Link></h3>
              <small>{entry.path}{Number.isFinite(Date.parse(entry.updatedAt)) && <> · Updated <time dateTime={entry.updatedAt}>{formatFacilityDate(entry.updatedAt)}</time></>}</small>
            </div>
            <span className="management-badge">{entry.status}</span>
            <div className="page-library-actions">
              {entry.live && <a href={entry.publicPath} target="_blank" rel="noopener noreferrer" aria-label={`View ${entry.title} live in a new tab`}>View live ↗</a>}
              <Link className="admin-button secondary" to={withLibraryContext(entry.edit, params.toString())} aria-label={`Edit ${entry.title}`}>Edit →</Link>
            </div>
          </li>
        ))}
      </ul>
      {!results.length && <p className="management-empty">{filtered ? "No matches. Try a different search or clear the filters." : blog ? "No blog articles yet. Write an article to get started." : "No website pages are available."}</p>}
      {pageCount > 1 && <nav className="library-pagination" aria-label="Content result pages">
        <button className="admin-button secondary" disabled={page === 1} onClick={() => change("page", String(page - 1))}>Previous</button>
        <span role="status">Showing {(page - 1) * 12 + 1}–{Math.min(page * 12, results.length)} of {results.length} · Page {page} of {pageCount}</span>
        <button className="admin-button secondary" disabled={page === pageCount} onClick={() => change("page", String(page + 1))}>Next</button>
      </nav>}
    </div>
  );
}
