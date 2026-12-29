import { articleSlug, insertArticleLink, sectionFieldError } from "../lib/editor-workflow";
import { Icon } from "./workspace/icon";
import { Sheet, Notice, Blank, IconButton } from "./workspace/ui";
import { formatFacilityTimestamp } from "../lib/calendar";
import { contentPendingMessage, contentSaveMessage } from "../lib/content-feedback";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { contentPreviewUrl, sanitizeLibrarySearch } from "../lib/admin-navigation";
import { designedPageIds, pageBlockLimit } from "../lib/page-copy";
import { pageSeeds } from "../data/content-seeds";
import { experienceFields } from "../data/treatment-experience";
import {
  callSectionLabel,
  galleryFieldPhoto,
  pageEditorSections,
  pageFieldLabel,
  savedPreviewAnchor,
} from "../lib/page-editor-sections";
import { hasStaffProfile, team } from "../data/team";
import { useRef, useState, useEffect, useMemo } from "react";
import { Form, Link, useLocation, useNavigation, useOutletContext, useSearchParams } from "react-router";
import type { ContentRecord, ContentBlock } from "../lib/content.types";
import { BLOCK_TYPES, blockLabels, matchesPublished } from "../lib/content.types";
import { ContentBlocks } from "./content-blocks";
/** Keep one record per topic/day in storage, with an individual control for
 * each value. A pasted newline must not move the remaining time slots. */
function ExperienceEntry({
  index,
  label,
  lines,
  text,
  error,
  limit,
  update,
}: {
  index: number;
  label: string;
  lines: readonly string[];
  text: string;
  error: string;
  limit: number;
  update: (value: string) => void;
}) {
  const values = text.split("\n");
  return (
    <fieldset className="desk-experience-entry">
      <legend>{label}</legend>
      <div>
        {lines.map((caption, position) => {
          const value = values[position] ?? "";
          const id = `page-field-${index}${position ? "-" + position : ""}`;
          return (
            <label key={caption} htmlFor={id}>
              {caption}
              <textarea
                id={id}
                className="desk-input"
                rows={position === 0 && lines.length <= 3 ? 1 : 2}
                value={value}
                maxLength={Math.max(value.length, limit - text.length + value.length)}
                aria-invalid={!!error && !value.trim()}
                aria-describedby={`page-limit-${index}`}
                onChange={(event) => {
                  const next = event.target.value.replace(/[\r\n]+/g, " ");
                  update(lines.map((_, i) => (i === position ? next : (values[i] ?? ""))).join("\n"));
                }}
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ContentEditor({
  record,
  staffId,
  errors = [],
  sessionExpired = false,
  conflict = false,
  saved = false,
  savedAction = null,
}: {
  record: ContentRecord;
  staffId: string;
  errors?: string[];
  sessionExpired?: boolean;
  conflict?: boolean;
  saved?: boolean;
  savedAction?: string | null;
}) {
  const [params] = useSearchParams(),
    location = useLocation(),
    navigation = useNavigation();
  const workspace = useOutletContext<{ sessionExpired?: boolean } | undefined>();
  const post = record.kind === "post",
    fresh = record.updatedAt === "new";
  const fixed = designedPageIds.has(record.id);
  const seed = fixed ? pageSeeds.find((page) => page.id === record.id) : undefined;
  const sections = useMemo(() => (fixed ? pageEditorSections(record.id) : []), [fixed, record.id]);
  const [sectionId, choose] = useState(params.get("section") || "");
  const section = sections.find((s) => s.id === sectionId) ?? sections[0];
  const member =
    record.id === "page-team" && team.members.find((m) => hasStaffProfile(m) && m.id === section?.id);
  const initial = useMemo(
    () => ({
      ...record.draft,
      body: record.draft.body.map((block, i) =>
        fixed ? { ...block, slot: block.slot ?? `${record.id}:${i}` } : block,
      ),
    }),
    [fixed, record],
  );
  const [doc, setDoc] = useState(initial);
  const { title, summary, body: blocks } = doc;
  const [slugEdited, setSlugEdited] = useState(!fresh);
  const slug = post
    ? fresh && !slugEdited
      ? articleSlug(title)
      : doc.path.replace(/^\/resources\//, "")
    : "";
  const path = post ? "/resources/" + slug : record.path;
  const library = sanitizeLibrarySearch(params.get("library") || "");
  const anchor = savedPreviewAnchor(record.id, section?.id);
  const previewUrl =
    contentPreviewUrl(record.id, section?.id, library, member ? member.id : undefined) +
    (anchor ? "#" + anchor : "");
  const [query, search] = useState("");
  const [dayIndex, selectDay] = useState<number>();
  const [view, selectView] = useState(
    ["details", "seo"].includes(params.get("pane") || "") ? params.get("pane")! : "write",
  );
  const [pending, setPending] = useState<"publish" | "unpublish" | "archive" | "restore" | null>(null);
  const [preview, setPreview] = useState(false);
  const [link, setLink] = useState<{
    index: number;
    start: number;
    end: number;
    label: string;
    url: string;
    error: string;
  } | null>(null);
  const keys = useRef(doc.body.map((_, i) => i));
  const nextKey = useRef(doc.body.length);
  const [removed, undo] = useState<{ index: number; key: number; block: ContentBlock } | null>(null);
  const [announcement, announce] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [showResult, setShowResult] = useState(true);
  const [checked, confirm] = useState(false);
  const snapshot = useMemo(
    () => JSON.stringify({ ...initial, path: fresh ? "/resources/" : record.path }),
    [initial, fresh, record.path],
  );
  const dirty = useMemo(() => JSON.stringify({ ...doc, path }) !== snapshot, [doc, path, snapshot]);
  const busy = navigation.state !== "idle";
  const locked = busy || sessionExpired || !!workspace?.sessionExpired;
  const intent = navigation.formMethod === "POST" ? navigation.formData?.get("intent") : null;
  const errorRef = useRef<HTMLDivElement>(null);
  const work = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const edited = blocks.flatMap((b, i) => (b.text !== record.draft.body[i]?.text ? [i] : []));
  const fields = useMemo(
    () =>
      seed
        ? blocks.map((block, index) => {
            const original = seed.body[index] ?? block;
            const group = sections.find((s) => s.start <= index && s.end > index);
            const label = pageFieldLabel(record.id, original, index);
            const limit = pageBlockLimit(original, record.draft.body[index]);
            return {
              block,
              index,
              group,
              label,
              original,
              limit,
              lines: record.id === "page-treatment-experience" ? experienceFields[index]?.lines : undefined,
              photo: galleryFieldPhoto(record.id, index),
              error: sectionFieldError(record.id, index, block, original, record.draft.body[index]),
            };
          })
        : [],
    [record, sections, seed, blocks],
  );
  const term = query.toLowerCase().trim();
  const matches = fields.filter(({ block, original, group, label, lines }) =>
    term
      ? [block.text, original.text, group?.label, label, ...(lines ?? [])].some((s) =>
          s?.toLowerCase().includes(term),
        )
      : group?.id === section?.id,
  );
  // Search across the entire week. Within the section, edit just the selected day.
  const days =
    !term && record.id === "page-treatment-experience" && section?.id === "week"
      ? matches.filter((field) => field.lines)
      : [];
  const currentDay = days.find((field) => field.index === dayIndex) ?? days[0];
  const visibleFields = currentDay
    ? matches.filter((field) => !field.lines || field === currentDay)
    : matches;
  const fieldIssues = fields.filter((f) => f.error);
  const missing = [
    !title.trim() && "a title",
    post && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && "a valid URL slug",
    !summary.trim() && "an introduction",
    !blocks.some((b) => b.text.trim()) && "body text",
    post && !doc.author.trim() && "an author",
  ].filter(Boolean);
  useUnsavedChanges(dirty || !!(link && (link.label.trim() || link.url.trim())));
  useEffect(() => {
    if (errors.length) {
      setShowResult(true);
      setPending(null);
      confirm(false);
      requestAnimationFrame(() => errorRef.current?.focus());
    }
  }, [errors]);
  const first = fieldIssues[0];
  const feedback = issues.length ? issues : showResult || conflict || sessionExpired ? errors : [];
  const unchanged = matchesPublished(record);
  const visible = !!record.published && !record.archived;
  const status = record.archived
    ? "Archived"
    : !record.published
      ? "Private draft"
      : unchanged
        ? "Published"
        : "Unpublished edits";
  const paneLabels = [
    ["write", post ? "Write article" : "Page text"],
    ["details", post ? "Details & review" : "Page details"],
    ["seo", "Search & sharing"],
  ];
  function change(patch: Partial<typeof doc>) {
    setShowResult(false);
    setIssues([]);
    setDoc((old) => ({ ...old, ...patch }));
  }
  function updateBlock(index: number, patch: Partial<ContentBlock>) {
    change({ body: blocks.map((block, i) => (i === index ? { ...block, ...patch } : block)) });
  }
  function showSection(id: string, field?: number) {
    choose(id);
    if (id === "week" && field !== undefined && fields[field]?.lines) selectDay(field);
    selectView("write");
    search("");
    requestAnimationFrame(() => {
      const el =
        field === undefined
          ? work.current
          : (document.querySelector<HTMLElement>(
              `[aria-describedby="page-limit-${field}"][aria-invalid="true"]`,
            ) ?? document.getElementById("page-field-" + field));
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: field === undefined ? "start" : "center" });
      }
    });
  }
  function focusBlock(index: number, caret?: number) {
    requestAnimationFrame(() => {
      const field = form.current?.querySelector<HTMLTextAreaElement>("#block-" + index);
      if (field) {
        field.focus();
        if (caret !== undefined) field.setSelectionRange(caret, caret);
      }
    });
  }
  function shift(index: number, offset: number) {
    const body = blocks.slice(),
      next = index + offset;
    [body[index], body[next]] = [body[next], body[index]];
    [keys.current[index], keys.current[next]] = [keys.current[next], keys.current[index]];
    change({ body });
    announce(`Moved to position ${next + 1} of ${body.length}.`);
    requestAnimationFrame(() => {
      const target = form.current?.querySelector<HTMLButtonElement>(
        `[data-blocks="${next}"] button[data-move="${offset}"]:not(:disabled)`,
      );
      if (target) target.focus();
      else focusBlock(next);
    });
  }
  function addBlock(type: ContentBlock["type"] = "paragraph") {
    if (blocks.length >= 80) return;
    keys.current.push(nextKey.current++);
    change({ body: [...blocks, { type, text: "" }] });
    announce(`${blockLabels[type]} added.`);
    focusBlock(blocks.length);
  }
  function removeBlock(index: number) {
    undo({ index, key: keys.current[index], block: blocks[index] });
    keys.current.splice(index, 1);
    change({ body: blocks.filter((_, i) => i !== index) });
    announce(`Block ${index + 1} removed. You can undo the removal.`);
    requestAnimationFrame(() => form.current?.querySelector<HTMLButtonElement>("#desk-undo-block")?.focus());
  }
  function insertLink() {
    if (!link) return;
    const result = insertArticleLink(blocks[link.index].text, link.start, link.end, link.label, link.url);
    if (result.error || result.text === undefined) {
      setLink({ ...link, error: result.error || "Check the link." });
      return;
    }
    updateBlock(link.index, { text: result.text });
    setLink(null);
    focusBlock(link.index, result.caret);
  }
  function review(action: NonNullable<typeof pending>) {
    setIssues([]);
    confirm(false);
    setPending(action);
  }
  const actionName =
    pending === "unpublish"
      ? "Unpublish article"
      : pending === "archive"
        ? "Archive article"
        : pending === "restore"
          ? "Restore article"
          : post
            ? "Publish article"
            : "Publish changes";
  const articleWordCount = blocks.reduce(
    (n, b) => n + (b.text.trim() ? b.text.trim().split(/\s+/).length : 0),
    0,
  );

  const liveValues = {
    title,
    summary,
    slug,
    eyebrow: doc.eyebrow,
    metaDescription: doc.metaDescription,
    seoTitle: doc.seoTitle || "",
    author: doc.author,
    reviewer: doc.reviewer,
    category: doc.category,
    sources: doc.sources,
    reviewNotes: doc.reviewNotes,
    editorSection: section?.id || "",
    editorPane: view,
    revision: record.updatedAt,
    body: JSON.stringify(blocks),
    library,
    staffId,
  };
  const intro = (
    <section className="desk-panel desk-stack">
      <h2>{post ? "Article introduction" : "Page introduction"}</h2>
      <label className="desk-field">
        {post ? "Article title" : "Page title"}
        <input
          id="doc-title"
          value={title}
          aria-required="true"
          maxLength={180}
          onChange={(e) => change({ title: e.target.value })}
        />
        <small>{title.length} / 180</small>
      </label>
      {post && (
        <label className="desk-field">
          URL slug
          <input
            value={slug}
            maxLength={169}
            readOnly={!!record.published}
            id="doc-slug"
            autoComplete="off"
            aria-required="true"
            spellCheck={false}
            onChange={(e) => {
              setSlugEdited(true);
              change({ path: "/resources/" + e.target.value });
            }}
          />
          <small>
            {record.published
              ? "Published URLs are locked to preserve links."
              : "Use lowercase words separated by hyphens."}{" "}
            {path}
          </small>
        </label>
      )}
      <label className="desk-field">
        {post ? "Article excerpt" : "Introduction"}
        <textarea
          value={summary}
          id="doc-summary"
          rows={3}
          maxLength={1000}
          onChange={(e) => change({ summary: e.target.value })}
        />
        <small>{summary.length.toLocaleString("en-US")} / 1,000</small>
      </label>
      {record.id !== "page-home" && (
        <label className="desk-field">
          Section label
          <input value={doc.eyebrow} maxLength={100} onChange={(e) => change({ eyebrow: e.target.value })} />
        </label>
      )}
    </section>
  );
  const menu = (
    <div className="desk-outline desk-panel">
      {fixed ? (
        <>
          <h2>Sections</h2>
          <label className="desk-search">
            <Icon name="MagnifyingGlass" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                selectView("write");
                search(e.target.value);
              }}
              placeholder="Find text on this page"
              aria-label="Find text on this page"
            />
          </label>
          <label className="desk-field desk-outline-jump">
            Page section
            <select value={section?.id || ""} onChange={(e) => showSection(e.target.value)}>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <nav aria-label="Page sections">
            {sections.map((s) => {
              const count = edited.filter((i) => i >= s.start && i < s.end).length;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-current={s.id === section?.id && !term && view === "write" ? "true" : undefined}
                  onClick={() => showSection(s.id)}
                >
                  <span>{s.label}</span>
                  {count ? <b aria-label={count + " changed"}>{count}</b> : <Icon name="CaretRight" />}
                </button>
              );
            })}
          </nav>
        </>
      ) : (
        <>
          <h2>Article outline</h2>
          <p>
            {articleWordCount.toLocaleString("en-US")} {articleWordCount === 1 ? "word" : "words"} ·{" "}
            {blocks.length} of 80 blocks
          </p>
          <nav aria-label="Article blocks">
            {blocks.map((block, i) => (
              <button
                type="button"
                key={keys.current[i]}
                onClick={() => {
                  selectView("write");
                  focusBlock(i);
                }}
              >
                <span>
                  {i + 1}. {block.text.trim().slice(0, 48) || blockLabels[block.type]}
                </span>
                <Icon name="CaretRight" />
              </button>
            ))}
          </nav>
          <button type="button" className="desk-btn secondary" onClick={() => setPreview(true)}>
            <Icon name="Eye" />
            Preview unsaved text
          </button>
        </>
      )}
    </div>
  );
  const heading = member
    ? member.name
    : fresh
      ? "New article"
      : record.path === "/"
        ? "Home"
        : record.draft.title || "Edit content";
  return (
    <div className="desk-editor">
      <div className="desk-edit-top">
        <div>
          <h1 tabIndex={-1}>{heading}</h1>
          <div className="desk-actions">
            <span className={"desk-tag" + (visible && unchanged ? " positive" : "")}>{status}</span>
            <span>{member ? "/team/" + member.id : path}</span>
            {dirty ? (
              <span role="status" className="desk-tag">
                Unsaved changes
              </span>
            ) : Number.isFinite(Date.parse(record.updatedAt)) ? (
              <small>Saved {formatFacilityTimestamp(record.updatedAt)}</small>
            ) : null}
          </div>
        </div>
        <div className="desk-actions">
          {!fresh && (
            <Link className="desk-link" to={previewUrl} target="_blank" rel="noreferrer">
              Saved preview <Icon name="ArrowUpRight" />
              <span className="desk-visually-hidden"> in a new tab</span>
            </Link>
          )}
          <button
            className="desk-btn secondary"
            form="edit-document"
            type="submit"
            name="intent"
            value="save"
            disabled={locked || !dirty}
          >
            {intent === "save" ? "Saving…" : "Save draft"}
          </button>
          <button
            type="button"
            className="desk-btn"
            disabled={locked}
            onClick={() => review(record.archived ? "restore" : "publish")}
          >
            {record.archived ? "Review & restore" : "Review & publish"}
          </button>
        </div>
      </div>
      {feedback.length > 0 && (
        <div tabIndex={-1} ref={errorRef}>
          <Notice error>
            {feedback.map((e, i) => (
              <p key={i}>
                {sessionExpired && workspace?.sessionExpired
                  ? "Your edits are still here. Sign in again before saving."
                  : e}
              </p>
            ))}
            {sessionExpired && !workspace?.sessionExpired && (
              <Link
                className="desk-link"
                to={`/admin/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`}
              >
                Sign in again
              </Link>
            )}
            {conflict && !fresh && (
              <Link to={previewUrl} className="desk-link" target="_blank" rel="noopener noreferrer">
                Review latest draft in a new tab <Icon name="ArrowUpRight" />
              </Link>
            )}
            {first && (
              <button
                className="desk-link"
                type="button"
                onClick={() => showSection(first.group?.id || "", first.index)}
              >
                Go to {first.label}
              </button>
            )}
          </Notice>
        </div>
      )}
      {intent && <p role="status">{contentPendingMessage(intent)}</p>}
      {saved && showResult && !dirty && !feedback.length && (
        <Notice>{contentSaveMessage(savedAction, !!record.published)}</Notice>
      )}
      <nav className="desk-switcher" aria-label="Editor sections">
        {paneLabels.map(([id, title]) => (
          <button type="button" key={id} aria-pressed={view === id} onClick={() => selectView(id)}>
            {title}
          </button>
        ))}
      </nav>
      <Form
        method="post"
        id="edit-document"
        ref={form}
        className="desk-edit-grid"
        aria-busy={busy}
        onSubmit={(event) => {
          const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
          const messages = [];
          if (link || !action || locked || (action !== "save" && (!checked || action !== pending))) {
            event.preventDefault();
            return;
          }
          if (!title.trim()) messages.push("Enter a title before saving.");
          if (post && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
            messages.push("Use lowercase words and hyphens for the URL slug.");
          if (first)
            messages.push((first.group?.label || "Page text") + " · " + first.label + ". " + first.error);
          if (messages.length) {
            event.preventDefault();
            setPending(null);
            setIssues(messages);
            if (!title.trim() || (post && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)))
              selectView(post ? "write" : "details");
            requestAnimationFrame(() => errorRef.current?.focus());
            return;
          }
          setPending(null);
          setIssues([]);
          setShowResult(false);
        }}
      >
        {Object.entries(liveValues).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value ?? ""} />
        ))}
        {post && doc.reviewRequired && <input type="hidden" name="reviewRequired" value="on" />}
        {view === "write" && menu}
        <div className="desk-stack desk-edit-work" tabIndex={-1} ref={work} inert={busy}>
          {view === "write" ? (
            <>
              {post && intro}
              {fixed ? (
                <section className="desk-panel desk-stack">
                  <header className="desk-row-title">
                    <h2>{term ? "Search results" : section?.label}</h2>
                    <small>
                      {currentDay
                        ? `${days.length} days · ${currentDay.lines?.length} sessions per day`
                        : `${matches.length} ${matches.length === 1 ? "field" : "fields"}`}
                    </small>
                  </header>
                  {member && !term && (
                    <p>Publishing updates the team directory, homepage card and individual profile.</p>
                  )}
                  {record.id === "page-home" && section?.id === "clinical-team" && !term && (
                    <p>
                      Edit biographies and credentials on the{" "}
                      <Link className="desk-link" to="/admin/content/page-team">Team page</Link>.
                      Name and role changes made here apply to the homepage only.
                    </p>
                  )}
                  {!matches.length ? (
                    <Blank icon="MagnifyingGlass" title="No matching text">
                      <button type="button" className="desk-link" onClick={() => search("")}>
                        Clear search
                      </button>
                    </Blank>
                  ) : (
                    <div
                      className={
                        !term && section?.label === callSectionLabel ? "cms-step-pairs" : "desk-field-grid"
                      }
                    >
                      {visibleFields.map(
                        ({ block, index, group, label, original, photo, lines, limit, error }) => (
                          <div
                            className={"desk-fixed-field" + (photo ? " desk-fixed-photo" : "")}
                            key={currentDay?.index === index ? "schedule" : block.slot || index}
                          >
                            {currentDay?.index === index && (
                              <div className="desk-edit-week" role="group" aria-label="Edit a weekday">
                                {days.map((day) => (
                                  <button
                                    type="button"
                                    key={day.index}
                                    aria-pressed={day.index === index}
                                    onClick={() => selectDay(day.index)}
                                  >
                                    {day.label.slice(0, 3)}
                                    <span>{day.label.slice(3)}</span>
                                    {day.error && <strong aria-label="Needs attention"> !</strong>}
                                  </button>
                                ))}
                              </div>
                            )}
                            {photo && (
                              <img
                                src={photo.src}
                                srcSet={photo.srcSet}
                                sizes="(max-width:600px) 92px, 148px"
                                width={photo.width}
                                height={photo.height}
                                loading="lazy"
                                decoding="async"
                                alt={original.text}
                              />
                            )}
                            {lines ? (
                              <ExperienceEntry
                                label={term && group ? group.label + " · " + label : label}
                                index={index}
                                lines={lines}
                                text={block.text}
                                error={error}
                                limit={limit}
                                update={(text) => updateBlock(index, { text })}
                              />
                            ) : (
                              <>
                                <label htmlFor={`page-field-${index}`}>
                                  {term && group ? group.label + " · " : ""}
                                  {label}
                                </label>
                                <textarea
                                  id={`page-field-${index}`}
                                  className="desk-input"
                                  value={block.text}
                                  maxLength={limit}
                                  aria-invalid={!!error}
                                  aria-describedby={`page-limit-${index}`}
                                  rows={
                                    photo
                                      ? 3
                                      : limit <= 240
                                        ? 2
                                        : Math.max(2, Math.min(9, Math.ceil(block.text.length / 73) + 1))
                                  }
                                  onChange={(e) => updateBlock(index, { text: e.target.value })}
                                />
                              </>
                            )}
                            <div className="desk-row-title">
                              <small id={`page-limit-${index}`}>
                                {error
                                  ? error + " "
                                  : record.id === "page-team" && label === "Biography"
                                    ? "Separate paragraphs with a blank line · "
                                  : !lines && original.text.includes("\n")
                                    ? `Keep ${original.text.split("\n").length} lines · `
                                    : ""}
                                {block.text.length} / {limit}
                              </small>
                              {edited.includes(index) && (
                                <button
                                  type="button"
                                  className="desk-link"
                                  aria-label={"Undo changes to " + label}
                                  onClick={() => updateBlock(index, { text: record.draft.body[index].text })}
                                >
                                  <Icon name="ArrowBendUpLeft" />
                                  Revert field
                                </button>
                              )}
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                  {!term && sections.length > 1 && (
                    <div className="desk-row-title desk-section-steps">
                      <button
                        type="button"
                        className="desk-btn secondary"
                        disabled={section === sections[0]}
                        onClick={() => showSection(sections[sections.indexOf(section) - 1].id)}
                      >
                        <Icon name="CaretLeft" />
                        Previous
                      </button>
                      <small>
                        {sections.indexOf(section) + 1} of {sections.length}
                      </small>
                      <button
                        type="button"
                        className="desk-btn secondary"
                        disabled={section === sections.at(-1)}
                        onClick={() => showSection(sections[sections.indexOf(section) + 1].id)}
                      >
                        Next
                        <Icon name="CaretRight" />
                      </button>
                    </div>
                  )}
                </section>
              ) : (
                <>
                  <section className="desk-stack desk-article-body">
                    <h2>Article body</h2>
                    <span className="desk-visually-hidden" role="status">
                      {announcement}
                    </span>
                    {removed && (
                      <Notice>
                        Block removed.{" "}
                        <button
                          className="desk-link"
                          type="button"
                          disabled={blocks.length >= 80}
                          id="desk-undo-block"
                          onClick={() => {
                            const body = blocks.slice(),
                              index = Math.min(removed.index, body.length);
                            body.splice(index, 0, removed.block);
                            keys.current.splice(index, 0, removed.key);
                            change({ body });
                            undo(null);
                            announce("Block restored.");
                            focusBlock(index);
                          }}
                        >
                          Undo removal
                        </button>
                      </Notice>
                    )}
                    {blocks.map((block, i) => (
                      <div className="desk-panel desk-stack" key={keys.current[i]} data-blocks={i}>
                        <header className="desk-row-title">
                          <span className="desk-actions">
                            <b>{i + 1}</b>
                            <select
                              className="desk-compact-select"
                              aria-label={`Block ${i + 1} type`}
                              value={block.type}
                              onChange={(e) =>
                                updateBlock(i, { type: e.target.value as ContentBlock["type"] })
                              }
                            >
                              {BLOCK_TYPES.map((type) => (
                                <option key={type} value={type}>
                                  {blockLabels[type]}
                                </option>
                              ))}
                            </select>
                          </span>
                          <span className="desk-actions">
                            <button
                              type="button"
                              className="desk-link"
                              onClick={() => {
                                const field = form.current?.querySelector<HTMLTextAreaElement>("#block-" + i);
                                const selected = field && field.selectionEnd > field.selectionStart;
                                const start = selected ? field.selectionStart : block.text.length,
                                  end = selected ? field.selectionEnd : start;
                                setLink({
                                  index: i,
                                  start,
                                  end,
                                  label: block.text.slice(start, end),
                                  url: "",
                                  error: "",
                                });
                              }}
                            >
                              Insert link
                            </button>
                            <IconButton
                              label={`Move block ${i + 1} up`}
                              icon="ArrowUp"
                              data-move="-1"
                              disabled={!i}
                              onClick={() => shift(i, -1)}
                            />
                            <IconButton
                              label={`Move block ${i + 1} down`}
                              icon="ArrowDown"
                              data-move="1"
                              disabled={i === blocks.length - 1}
                              onClick={() => shift(i, 1)}
                            />
                            <IconButton
                              label={`Remove block ${i + 1}`}
                              icon="Trash"
                              onClick={() => removeBlock(i)}
                            />
                          </span>
                        </header>
                        <textarea
                          id={"block-" + i}
                          aria-label={`Block ${i + 1}, ${blockLabels[block.type]}`}
                          className="desk-input"
                          value={block.text}
                          rows={
                            block.type === "heading"
                              ? 2
                              : Math.max(3, Math.min(10, Math.ceil(block.text.length / 72) + 1))
                          }
                          maxLength={6000}
                          placeholder={
                            block.type === "list"
                              ? "One item per line"
                              : "Write " + blockLabels[block.type].toLowerCase() + "…"
                          }
                          onChange={(e) => updateBlock(i, { text: e.target.value })}
                        />
                        {block.text.length > 5300 && <small>{block.text.length} / 6,000</small>}
                      </div>
                    ))}
                    {blocks.length < 80 ? (
                      <div className="desk-actions">
                        <button type="button" className="desk-btn secondary" onClick={() => addBlock()}>
                          <Icon name="Plus" />
                          Add paragraph
                        </button>
                        <button type="button" className="desk-link" onClick={() => addBlock("heading")}>
                          <Icon name="Plus" />
                          Add heading
                        </button>
                      </div>
                    ) : (
                      <p>All 80 blocks are in use.</p>
                    )}
                  </section>
                </>
              )}
            </>
          ) : view === "details" ? (
            post ? (
              <>
                <section className="desk-panel desk-stack">
                  <h2>Article details</h2>
                  <div className="desk-fields">
                    <label className="desk-field">
                      Author
                      <input
                        value={doc.author}
                        maxLength={150}
                        onChange={(e) => change({ author: e.target.value })}
                      />
                      <small>Required for publication</small>
                    </label>
                    <label className="desk-field">
                      Category
                      <input
                        value={doc.category}
                        maxLength={80}
                        onChange={(e) => change({ category: e.target.value })}
                      />
                    </label>
                  </div>
                  <label className="desk-field">
                    Reviewed by (optional)
                    <input
                      value={doc.reviewer}
                      maxLength={150}
                      onChange={(e) => change({ reviewer: e.target.value })}
                    />
                  </label>
                  <label className="desk-field">
                    Sources and further reading
                    <textarea
                      value={doc.sources}
                      maxLength={3000}
                      rows={4}
                      onChange={(e) => change({ sources: e.target.value })}
                    />
                  </label>
                </section>
                <section className="desk-panel desk-stack">
                  <h2>Internal review</h2>
                  <label className="desk-check">
                    <input
                      type="checkbox"
                      checked={doc.reviewRequired}
                      onChange={(e) => change({ reviewRequired: e.target.checked })}
                    />
                    Hold publication until review is complete
                  </label>
                  <label className="desk-field">
                    Review notes
                    <textarea
                      value={doc.reviewNotes}
                      maxLength={3000}
                      rows={4}
                      onChange={(e) => change({ reviewNotes: e.target.value })}
                    />
                    <small>For website editors only</small>
                  </label>
                </section>
              </>
            ) : (
              intro
            )
          ) : (
            <section className="desk-panel desk-stack">
              <h2>Search & sharing</h2>
              <p>Leave a field blank to use the {post ? "article" : "page"} title or introduction.</p>
              <label className="desk-field">
                SEO title
                <input
                  value={doc.seoTitle || ""}
                  maxLength={180}
                  onChange={(e) => change({ seoTitle: e.target.value })}
                  placeholder={title}
                />
                <small>{doc.seoTitle?.length || 0} / 180</small>
              </label>
              <label className="desk-field">
                SEO description
                <textarea
                  rows={4}
                  value={doc.metaDescription}
                  maxLength={300}
                  onChange={(e) => change({ metaDescription: e.target.value })}
                  placeholder={summary.slice(0, 120)}
                />
                <small>{doc.metaDescription.length} / 300</small>
              </label>
            </section>
          )}
        </div>
        {view !== "write" && (
          <aside className="desk-stack desk-inspect">
            {view === "seo" ? (
              <section className="desk-panel desk-stack">
                <h2>Search result preview</h2>
                <div className="desk-search-result">
                  <small>www.swissbehavioralhealth.com{path}</small>
                  <strong>
                    {doc.seoTitle?.trim() || (title ? title + " | Swiss Behavioral Health" : "Article title")}
                  </strong>
                  <p>{doc.metaDescription.trim() || summary || "Add a description or introduction."}</p>
                </div>
                <small>Search engines may choose different text.</small>
              </section>
            ) : (
              <section className="desk-panel desk-stack">
                <h2>Before publishing</h2>
                {missing.length ? <p>Add {missing.join(", ")}.</p> : <p>Required details complete.</p>}
                {post && doc.reviewRequired && <p>Publication is on hold for editorial review.</p>}
                {!post && (
                  <p>These details apply to the entire page, including any individual team profiles.</p>
                )}
                <button type="button" className="desk-link" onClick={() => selectView("write")}>
                  Back to {post ? "article" : "page text"} <Icon name="ArrowRight" />
                </button>
              </section>
            )}
            {post && !fresh && (
              <section className="desk-panel desk-stack">
                <h2>Article visibility</h2>
                <p>
                  {record.archived
                    ? "Archived articles stay hidden from visitors."
                    : visible
                      ? "The published article is visible in Resources."
                      : "This draft is private."}
                </p>
                <div className="desk-actions">
                  {visible && (
                    <button
                      type="button"
                      className="desk-btn secondary"
                      onClick={() => review("unpublish")}
                      disabled={locked}
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    className="desk-link"
                    type="button"
                    disabled={locked}
                    onClick={() => review(record.archived ? "restore" : "archive")}
                  >
                    {record.archived ? "Restore" : "Archive"}
                  </button>
                </div>
              </section>
            )}
          </aside>
        )}
        {pending && (
          <Sheet title={actionName} onClose={() => setPending(null)}>
            <div className="desk-stack">
              <div>
                <h3>{title || "Untitled article"}</h3>
                <p>{path}</p>
              </div>
              {pending === "publish" ? (
                <>
                  <p>
                    {post
                      ? "The article will appear in Resources."
                      : record.id === "page-team"
                        ? "Publishing replaces the team page and all linked staff profiles together."
                        : "Publishing replaces the text on the live page."}{" "}
                    {dirty && "Your unsaved edits will be included."}
                  </p>
                  {missing.length > 0 && <Notice error>Add {missing.join(", ")} before publishing.</Notice>}
                  {post && doc.reviewRequired && (
                    <Notice error>Complete editorial review under Details & review first.</Notice>
                  )}
                  {first && (
                    <Notice error>
                      {first.group?.label} · {first.label}. {first.error}
                    </Notice>
                  )}
                </>
              ) : (
                <p>
                  {pending === "unpublish"
                    ? "Visitors will lose access to this article. You can still edit the saved draft."
                    : pending === "archive"
                      ? "The article will be hidden from visitors and kept in the archive."
                      : record.published
                        ? "Restoring this article makes its last published version visible to visitors."
                        : "This article will return to your draft list."}{" "}
                  {dirty && "Current edits will be saved."}
                </p>
              )}
              <label className="desk-check">
                <input
                  type="checkbox"
                  checked={checked}
                  name={pending === "publish" ? "confirmPublish" : "confirmVisibility"}
                  onChange={(e) => confirm(e.target.checked)}
                />
                {pending === "publish"
                  ? "I’ve reviewed this content for publication."
                  : "I understand how this changes public visibility."}
              </label>
              <div className="desk-actions">
                <button
                  data-initial-focus
                  type="button"
                  className="desk-btn secondary"
                  onClick={() => setPending(null)}
                >
                  Back to editor
                </button>
                <button
                  type="submit"
                  name="intent"
                  value={pending}
                  className="desk-btn"
                  disabled={
                    !checked ||
                    locked ||
                    !!first ||
                    (pending === "publish" && (!!missing.length || (post && doc.reviewRequired)))
                  }
                >
                  {actionName}
                </button>
              </div>
            </div>
          </Sheet>
        )}
      </Form>
      {link && (
        <Sheet title="Insert a link" onClose={() => setLink(null)}>
          <form
            className="desk-stack"
            onSubmit={(e) => {
              e.preventDefault();
              insertLink();
            }}
          >
            <label className="desk-field">
              Link text
              <input
                required
                data-initial-focus
                value={link.label}
                onChange={(e) => setLink({ ...link, label: e.target.value, error: "" })}
              />
            </label>
            <label className="desk-field">
              Destination URL
              <input
                required
                inputMode="url"
                value={link.url}
                placeholder="https://… or /page"
                onChange={(e) => setLink({ ...link, url: e.target.value, error: "" })}
              />
            </label>
            {link.error && <Notice error>{link.error}</Notice>}
            <div className="desk-actions">
              <button className="desk-btn" type="submit">
                Add link
              </button>
              <button type="button" className="desk-btn secondary" onClick={() => setLink(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Sheet>
      )}
      {preview && (
        <Sheet title="Article preview" variant="drawer" onClose={() => setPreview(false)}>
          <div className="desk-stack desk-article-preview">
            <small>Current text, including unsaved edits</small>
            <h2>{title || "Untitled article"}</h2>
            <p>{summary}</p>
            <ContentBlocks blocks={blocks} />
          </div>
        </Sheet>
      )}
    </div>
  );
}
