import type { ShouldRevalidateFunctionArgs } from "react-router";
import { Link, data, useRevalidator, useSearchParams } from "react-router";
import { sortLibraryEntries } from "../lib/content-library";
import { formatFacilityDate } from "../lib/calendar";
import { team } from "../data/team";
import { getStaffProfile } from "../lib/staff-profile";
import { requirePermission } from "../lib/auth.server";
import { listContentRecords } from "../lib/content.server";
import { matchesPublished, type ContentRecord } from "../lib/content.types";
import { privateHeaders } from "../lib/security.server";
import { withLibraryContext } from "../lib/admin-navigation";
import type { Route } from "./+types/admin.content";

const categories = [
  "Main pages",
  "Treatment & care",
  "Admissions & insurance",
  "Team & facility",
  "Resources & policies",
] as const;

function pageCategory(path: string) {
  if (/^\/(treatment|treatment-experience|what-we-treat|support-beyond-treatment)(\/|$)/.test(path)) return "Treatment & care";
  if (/^\/(admissions|speak-with-admissions|insurance|verify-insurance|contact)$/.test(path))
    return "Admissions & insurance";
  if (/^\/(team|gallery)(\/|$)/.test(path)) return "Team & facility";
  if (/^\/(resources|privacy|terms|licensing|faq)$/.test(path)) return "Resources & policies";
  return "Main pages";
}

function recordStatus(record: ContentRecord) {
  if (record.archived) return "Archived";
  if (!record.published) return "Draft";
  return matchesPublished(record) ? "Published" : "Unpublished edits";
}

import { Icon } from "../components/workspace/icon";
import { Blank, Notice } from "../components/workspace/ui";

export function headers() {
  return privateHeaders;
}
export async function loader({ request }: Route.LoaderArgs) {
  await requirePermission(request, "content");
  const records = await listContentRecords().catch(() => null);
  // Keep the directory payload small. Only the dedicated editor needs the document and review notes.
  const entries = (records ?? []).flatMap((record) => {
    const entry = {
      kind: record.kind,
      id: record.id,
      title: record.path === "/" ? "Home" : record.draft.title || "Untitled article",
      path: record.path,
      edit: `/admin/content/${record.id}`,
      category:
        record.kind === "page" ? pageCategory(record.path) : record.draft.category || "Uncategorized",
      author: record.kind === "post" ? record.draft.author : "",
      status: recordStatus(record),
      review: record.kind === "post" && record.draft.reviewRequired,
      updatedAt: record.updatedAt,
      live: !!record.published && !record.archived,
    };
    if (record.id !== "page-team") return [entry];
    return [
      entry,
      ...team.members.flatMap((member) => {
        const profile = getStaffProfile(record.draft, member.id);
        return profile
          ? [
              {
                ...entry,
                id: "staff-" + profile.id,
                title: profile.name,
                path: "/team/" + profile.id,
                edit: entry.edit + "?section=" + profile.id,
              },
            ]
          : [];
      }),
    ];
  });
  return data({ entries, unavailable: records === null }, { headers: privateHeaders });
}

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search
    ? false
    : defaultShouldRevalidate;
}
export function meta({ location }: Route.MetaArgs) {
  return [
    {
      title:
        (new URLSearchParams(location.search).get("view") === "blog" ? "Blog articles" : "Website pages") +
        " | SBH Admin",
    },
  ];
}

export default function Content({ loaderData: { entries, unavailable } }: Route.ComponentProps) {
  const [params, setParams] = useSearchParams(),
    reload = useRevalidator();
  const blog = params.get("view") === "blog",
    q = params.get("q") || "",
    category = params.get("category") || "",
    status = params.get("status") || "";
  const sort = params.get("sort") === "title" ? "title" : "recent",
    filtered = !!(q || category || status);
  const library = entries.filter((entry) => entry.kind === (blog ? "post" : "page"));
  const groups = blog ? [...new Set(library.map((entry) => entry.category))].sort() : categories;
  const results = sortLibraryEntries(
    library.filter(
      (entry) =>
        [entry.title, entry.path, entry.category, entry.author]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()) &&
        (!category || entry.category === category) &&
        (!status || (status === "Review" ? entry.review : status === entry.status)),
    ),
    sort,
  );
  const pageCount = Math.max(1, Math.ceil(results.length / 12));
  const requestedPage = Number(params.get("page"));
  const page = Number.isInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, pageCount)) : 1;
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    // Commit the controlled inputs together with the URL. A second filter
    // can change before a deferred render has picked up the search text.
    setParams(next, { replace: key !== "page", preventScrollReset: key !== "page", flushSync: true });
  }
  const reset = blog ? "/admin/content?view=blog" : "/admin/content";
  const create = withLibraryContext("/admin/content/new", params.toString());
  return (
    <>
      <div className="desk-head">
        <h1 tabIndex={-1}>{blog ? "Blog articles" : "Website pages"}</h1>
        {blog && !unavailable && (
          <Link to={create} className="desk-btn">
            <Icon name="Plus" />
            Write article
          </Link>
        )}
      </div>
      {unavailable ? (
        <Notice error>
          The content library is unavailable.{" "}
          <button
            type="button"
            className="desk-link"
            disabled={reload.state !== "idle"}
            onClick={() => void reload.revalidate()}
          >
            Try again
          </button>
        </Notice>
      ) : (
        <section className="desk-panel desk-library" aria-label={blog ? "Article library" : "Page library"}>
          <div className="desk-library-controls">
            <label className="desk-search">
              <Icon name="MagnifyingGlass" />
              <input
                type="search"
                maxLength={256}
                aria-label={blog ? "Search articles" : "Search pages"}
                value={q}
                onChange={(e) => change("q", e.target.value)}
                placeholder={blog ? "Title, author or URL" : "Page title or URL"}
              />
            </label>
            {groups.length > 0 && (
              <select
                aria-label={blog ? "Category" : "Page area"}
                className="desk-compact-select"
                value={category}
                onChange={(e) => change("category", e.target.value)}
              >
                <option value="">{blog ? "All categories" : "All areas"}</option>
                {groups.map((area) => (
                  <option key={area}>{area}</option>
                ))}
              </select>
            )}
            <select
              className="desk-compact-select"
              aria-label="Publication status"
              value={status}
              onChange={(e) => change("status", e.target.value)}
            >
              <option value="">All statuses</option>
              <option>Published</option>
              <option>Unpublished edits</option>
              {blog && (
                <>
                  <option>Draft</option>
                  <option value="Review">Held for review</option>
                  <option>Archived</option>
                </>
              )}
            </select>
            <select
              className="desk-compact-select"
              aria-label="Sort by"
              value={sort}
              onChange={(e) => change("sort", e.target.value)}
            >
              <option value="recent">Recently updated</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>
          <div className="desk-pair">
            <p role="status">
              {filtered
                ? `${results.length} of ${library.length} results`
                : blog
                  ? `${library.length} ${library.length === 1 ? "article" : "articles"}`
                  : `${library.filter((e) => !e.id.startsWith("staff-")).length} pages · ${library.filter((e) => e.id.startsWith("staff-")).length} team profiles`}
            </p>
            {filtered && (
              <Link to={reset} className="desk-link" replace>
                Clear filters
              </Link>
            )}
          </div>
          {results.length ? (
            <>
              <div className="desk-doc-row desk-doc-heading" aria-hidden="true">
                <span>{blog ? "Article" : "Page"}</span>
                <span>{blog ? "Category" : "Area"}</span>
                <span>Visibility</span>
                <span>Last edit</span>
              </div>
              <ul>
                {results.slice((page - 1) * 12, page * 12).map((entry) => (
                  <li key={entry.id}>
                    <Link className="desk-doc-row" to={withLibraryContext(entry.edit, params.toString())}>
                      <span className="desk-person">
                        <Icon
                          name={
                            blog ? "Article" : entry.id.startsWith("staff-") ? "UserCircle" : "FileText"
                          }
                        />
                        <span>
                          <strong>{entry.title}</strong>
                          <small>
                            {blog && entry.author ? entry.author + " · " : ""}
                            {entry.path}
                          </small>
                        </span>
                      </span>
                      <span className="desk-doc-category">{entry.category}</span>
                      <span
                        className={
                          "desk-tag" +
                          (entry.status === "Published"
                            ? " positive"
                            : entry.status === "Archived"
                              ? " muted"
                              : "")
                        }
                      >
                        {entry.review && !entry.live && entry.status !== "Archived"
                          ? "Held for review"
                          : entry.status}
                      </span>
                      <span className="desk-doc-date">
                        {Number.isFinite(Date.parse(entry.updatedAt)) ? (
                          <time dateTime={entry.updatedAt}>{formatFacilityDate(entry.updatedAt)}</time>
                        ) : (
                          "Original"
                        )}
                      </span>
                      <span className="desk-doc-edit">
                        <span>Edit</span>
                        <Icon name="CaretRight" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {pageCount > 1 && (
                <nav className="desk-pagination" aria-label="Library pages">
                  <span>
                    Page {page} of {pageCount}
                  </span>
                  <div>
                    <button
                      className="desk-btn secondary"
                      disabled={page === 1}
                      onClick={() => change("page", String(page - 1))}
                    >
                      <Icon name="CaretLeft" />
                      Previous
                    </button>
                    <button
                      className="desk-btn secondary"
                      disabled={page === pageCount}
                      onClick={() => change("page", String(page + 1))}
                    >
                      Next
                      <Icon name="CaretRight" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          ) : (
            <Blank
              icon={blog ? "Article" : "Files"}
              title={filtered ? "No matches" : blog ? "No articles yet" : "No pages available"}
            >
              {filtered
                ? "Try another search term or clear your filters."
                : blog
                  ? "Choose Write article to start a private draft."
                  : "Try refreshing the page."}
            </Blank>
          )}
        </section>
      )}
    </>
  );
}
