import { safeArticleUrl } from "../lib/article-links";
import { contentPendingMessage, contentSaveMessage, isContentEditField } from "../lib/content-feedback";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { contentPreviewUrl, sanitizeLibrarySearch } from "../lib/admin-navigation";
import { designedPageIds, pageBlockLimit } from "../lib/page-copy";
import { pageSeeds } from "../data/content-seeds";
import { callSectionLabel, galleryFieldPhoto, pageEditorSections, pageFieldLabel, savedPreviewAnchor } from "../lib/page-editor-sections";
import { hasStaffProfile, team } from "../data/team";
import { useRef, useState } from "react";
import { Form, Link, useLocation, useNavigation, useOutletContext, useSearchParams } from "react-router";
import type { ContentRecord, ContentBlock } from "../lib/content.types";
import { BLOCK_TYPES, blockLabels } from "../lib/content.types";
import { ContentBlocks } from "./content-blocks";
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
  const [invalidMessage,setInvalidMessage]=useState("");
  const [editorView,setEditorView] = useState("write");
  const [blockQuery, setBlockQuery] = useState("");
  const [linkTarget, setLinkTarget] = useState<number | null>(null), [linkLabel,setLinkLabel] = useState(""), [linkUrl,setLinkUrl] = useState(""), [linkError,setLinkError]=useState("");
  const [seoTitle,setSeoTitle]=useState(record.draft.seoTitle || ""), [seoDescription,setSeoDescription]=useState(record.draft.metaDescription || ""), [slug,setSlug]=useState(record.path.replace("/resources/", ""));
  const [title, setTitle] = useState(record.draft.title || ""), [summary, setSummary] = useState(record.draft.summary || "");
  const fixedLayout = designedPageIds.has(record.id);
  const seed = fixedLayout ? pageSeeds.find(page => page.id === record.id) : undefined;
  const sections = fixedLayout ? pageEditorSections(record.id) : [];
  const [params] = useSearchParams();
  const location = useLocation();
  const workspace = useOutletContext<{ sessionExpired: boolean } | undefined>();
  const [sectionId, setSectionId] = useState(params.get("section") || "");
  const selectedSection = sections.find(section => section.id === sectionId) ?? sections[0];
  const profile = record.id === "page-team" && team.members.find(member => hasStaffProfile(member) && member.id === selectedSection?.id);
  const editingSteps = selectedSection?.label === callSectionLabel;
  const previewAnchor = savedPreviewAnchor(record.id, selectedSection?.id);
  const previewUrl = contentPreviewUrl(record.id, selectedSection?.id, params.get("library") || "", profile ? profile.id : undefined)
    + (previewAnchor ? "#" + previewAnchor : "");
  const query = blockQuery.trim().toLowerCase();
  const [blocks, setBlocks] = useState<ContentBlock[]>(
      record.draft.body.map((block, index) =>
        fixedLayout
          ? { ...block, slot: block.slot ?? `${record.id}:${index}` }
          : block,
      ),
    ),
    [preview, setPreview] = useState(false),
    [dirty, setDirty] = useState(false);
  const navigation = useNavigation();
  const blockKeys = useRef(record.draft.body.map((_, index) => index));
  const nextBlockKey = useRef(record.draft.body.length);
  const [blockAnnouncement, setBlockAnnouncement] = useState("");
  const [removedBlock, setRemovedBlock] = useState<{ block: ContentBlock; key: number; index: number } | null>(null);
  const busy = navigation.state !== "idle";
  const pendingIntent = navigation.formMethod === "POST" ? navigation.formData?.get("intent") : null;
  useUnsavedChanges(dirty || (linkTarget !== null && !!(linkLabel.trim() || linkUrl.trim())));
  const form = useRef<HTMLFormElement>(null);
  const focusingInvalid = useRef(false);
  function update(index: number, patch: Partial<ContentBlock>) {
    setDirty(true);
    setBlocks((items) =>
      items.map((b, i) => (i === index ? { ...b, ...patch } : b)),
    );
  }
  function move(index: number, offset: number) {
    setDirty(true);
    const key = blockKeys.current[index];
    [blockKeys.current[index], blockKeys.current[index + offset]] = [blockKeys.current[index + offset], blockKeys.current[index]];
    setBlockAnnouncement(`Block moved to position ${index + offset + 1} of ${blocks.length}.`);
    setBlocks((items) => {
      const next = [...items];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
    requestAnimationFrame(() => {
      const block = form.current?.querySelector<HTMLElement>(`[data-block-key="${key}"]`);
      const direction = offset < 0 ? "up" : "down";
      (block?.querySelector<HTMLButtonElement>(`[data-move="${direction}"]:not(:disabled)`) ?? block?.querySelector<HTMLElement>("summary"))?.focus();
    });
  }
  const matchingFields = blocks.flatMap((block, index) => {
    if (!seed) return [];
    const section = sections.find(group => index >= group.start && index < group.end);
    const original = seed.body[index] ?? block;
    const label = pageFieldLabel(record.id, original, index);
    const match = query
      ? [block.text, original.text, section?.label, label].some(text => text?.toLowerCase().includes(query))
      : section?.id === selectedSection?.id;
    return match ? [{ block, original, label, section, index }] : [];
  });
  return (
    <div className="management">
      <div className="management-heading">
        <div>
          <h2>
            {record.kind === "page" ? profile ? `Edit profile · ${profile.name}` : record.draft.title : "Blog editor"}
          </h2>
          <p>
            {record.kind === "page"
              ? "Update page text, preview your draft, and publish when ready."
              : "Compose an article using headings, paragraphs, lists, quotations, and notices."}
          </p>
        </div>
        <div className="management-actions">
          {!fixedLayout && (
            <button
              className="admin-button secondary"
              type="button"
              aria-expanded={preview}
              aria-controls={preview ? "current-block-preview" : undefined}
              onClick={() => { if (!preview) setEditorView("write"); setPreview(!preview); }}
            >
              {preview ? "Hide block preview" : "Preview current blocks"}
            </button>
          )}
          {record.updatedAt !== "new" && (
            <Link
              to={previewUrl}
              target="_blank"
              rel="noreferrer"
            >
              Preview saved draft <span className="sr-only">(opens in a new tab)</span>↗
            </Link>
          )}
        </div>
      </div>
      {invalidMessage && <p role="alert" className="management-error">{invalidMessage}</p>}
      {pendingIntent && <p role="status" className="management-help">{contentPendingMessage(pendingIntent)}</p>}
      {dirty && record.updatedAt !== "new" && <p className="management-help">The saved draft preview does not include your unsaved changes.</p>}
      {errors.length > 0 && (
        <div role="alert" className="management-error">
          {errors.map((e) => (
            <p key={e}>{sessionExpired && workspace?.sessionExpired ? "Your changes were not saved. Your edits are still here." : e}</p>
          ))}
          {sessionExpired && !workspace?.sessionExpired && <p><Link to={`/admin/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`}>Sign in again</Link></p>}
          {conflict && record.updatedAt !== "new" && <p><Link to={previewUrl} target="_blank" rel="noopener noreferrer">Review the latest saved draft in a new tab ↗<span className="sr-only"> (opens in a new tab)</span></Link></p>}
        </div>
      )}
      {saved && !dirty && (
        <p role="status" className="management-success">
          {contentSaveMessage(savedAction, !!record.published)}
        </p>
      )}
      <nav className="editor-workflow" aria-label="Editor sections"><button type="button" aria-pressed={editorView==="write"} onClick={()=>setEditorView("write")}>{record.kind==="post"?"Write article":"Page text"}</button><button type="button" aria-pressed={editorView==="settings"} onClick={()=>setEditorView("settings")}>{record.kind==="post"?"Article details & SEO":"Search settings"}</button></nav>
      <Form
        method="post"
        ref={form}
        className="cms-editor"
        aria-busy={busy}
        onSubmit={event => {
          if (linkTarget !== null) {
            event.preventDefault();
            setEditorView("write");
            setInvalidMessage("Add or cancel the pending link before saving or publishing.");
            requestAnimationFrame(() => {
              const field = form.current?.querySelector<HTMLInputElement>(".cms-link-controls input");
              const panel = field?.closest("details");
              if (panel) panel.open = true;
              field?.focus();
            });
          }
        }}
        onInvalidCapture={(event) => {
          event.preventDefault();
          if (focusingInvalid.current) return;
          focusingInvalid.current = true;
          const field = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
          const panel = field.closest("details");
          if (panel) panel.open = true;
          setEditorView(field.closest(".cms-edit-details") ? "settings" : "write");
          setInvalidMessage(field.validationMessage || "Check the highlighted field before saving or publishing.");
          requestAnimationFrame(() => {
            field.focus();
            focusingInvalid.current = false;
          });
        }}
        onChange={event => {if (isContentEditField((event.target as Element).getAttribute("name") || "")) setDirty(true);setInvalidMessage("");}}
      >
        <input type="hidden" name="editorSection" value={selectedSection?.id ?? ""} />
        <input type="hidden" name="library" value={sanitizeLibrarySearch(params.get("library") || "")} />
        <input type="hidden" name="revision" value={record.updatedAt} />
        <input type="hidden" name="staffId" value={staffId} />
        <input type="hidden" name="body" value={JSON.stringify(blocks)} />
        <div className="cms-editor-main" inert={busy}>
          <div hidden={editorView!=="write"}>
          <details className="cms-page-intro" open={!fixedLayout}>
            <summary>{fixedLayout ? "Page title & introduction" : "Article title & introduction"}</summary>
            <section className="management-form">
            <label>
              {record.kind === "post" ? "Article title" : "Page title"}
              <input
                name="title"
                required
                maxLength={180}
                aria-describedby="content-title-count"
                value={title} onChange={event => setTitle(event.target.value)}
              />
              <small id="content-title-count">{title.length} / 180 characters</small>
            </label>
            <label>
              Introduction / excerpt
              <textarea
                name="summary"
                rows={3}
                maxLength={1000}
                aria-describedby="content-summary-count"
                value={summary} onChange={event => setSummary(event.target.value)}
              />
              <small id="content-summary-count">{summary.length} / 1,000 characters</small>
            </label>
            <div className="cms-fields">
              <label>
                Section label
                <input
                  name="eyebrow"
                  maxLength={100}
                  defaultValue={record.draft.eyebrow}
                />
              </label>
              {record.kind === "post" ? (
                <label>
                  URL slug
                  <input
                    name="slug"
                    required
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    aria-describedby="article-slug-help"
                    value={slug} onChange={e=>setSlug(e.target.value)}
                    readOnly={!!record.published}
                  />
                  <small id="article-slug-help">
                    Lowercase words separated by hyphens. Published URLs are
                    protected.
                  </small>
                </label>
              ) : (
                <label>
                  Public URL
                  <input value={record.path} readOnly />
                </label>
              )}
            </div>
            </section>
          </details>
          {fixedLayout ? (
            <section className="cms-section-editor" aria-labelledby="cms-section-heading">
              <header className="cms-section-controls">
                <label>Page section
                  <select value={selectedSection?.id ?? ""} onChange={event => { setSectionId(event.target.value); setBlockQuery(""); }}>
                    {sections.map(section => <option key={section.id} value={section.id}>{section.label}</option>)}
                  </select>
                </label>
                <label>Find text across this page
                  <input type="search" value={blockQuery} onChange={event => setBlockQuery(event.target.value)} placeholder="Search headings and copy" />
                </label>
              </header>
              <div className="cms-section-heading">
                <h3 id="cms-section-heading">{query ? "Search results" : selectedSection?.label}</h3>
                <span>{matchingFields.length} {matchingFields.length === 1 ? "field" : "fields"}</span>
              </div>
              {matchingFields.length === 0 && <p className="management-empty">No matching text. Try a different search.</p>}
              <div className={!query && editingSteps ? "cms-step-pairs" : undefined}>
                {matchingFields.map(({ block, original, label, section, index }) => {
                  const limit = pageBlockLimit(original, record.draft.body[index]);
                  const photo = galleryFieldPhoto(record.id, index);
                  return (
                    <div className={photo ? "cms-section-field cms-photo-field" : "cms-section-field"} key={block.slot ?? index}>
                      {photo && (
                        <img src={photo.src} srcSet={photo.srcSet} sizes="(max-width: 600px) 92px, 148px"
                          width={photo.width} height={photo.height} loading="lazy" decoding="async"
                          alt={original.text} />
                      )}
                      <label htmlFor={`page-field-${index}`}>{query && section ? `${section.label} · ` : ""}{label}</label>
                      <textarea id={`page-field-${index}`} value={block.text} maxLength={limit}
                        rows={photo ? 3 : limit <= 240 ? 2 : 4}
                        aria-describedby={`page-limit-${index}`}
                        onChange={event => update(index, { text: event.target.value })} />
                      <small id={`page-limit-${index}`}>{original.text.includes("\n") ? `Keep ${original.text.split("\n").length} lines · ` : ""}{block.text.length} / {limit}</small>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : <div className="management-heading"><h3>Content blocks</h3><span>{blocks.length} / 80 blocks</span></div>}
          {!fixedLayout && <p className="sr-only" role="status" aria-live="polite">{blockAnnouncement}</p>}
          {!fixedLayout && removedBlock && <div className="management-help" role="status">
            <span>Block removed. You can restore the most recently removed block before leaving this editor.</span>{" "}
            <button type="button" className="admin-button secondary" disabled={busy || linkTarget !== null || blocks.length >= 80} onClick={() => {
              const index = Math.min(removedBlock.index, blocks.length);
              blockKeys.current.splice(index, 0, removedBlock.key);
              setBlocks(items => [...items.slice(0, index), removedBlock.block, ...items.slice(index)]);
              setBlockAnnouncement(`Block restored at position ${index + 1} of ${blocks.length + 1}.`);
              setRemovedBlock(null);
              requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[data-block-key="${removedBlock.key}"] summary`)?.focus());
            }}>Undo removal</button>
            {blocks.length >= 80 && <span> The article is at the 80-block limit.</span>}
            {linkTarget !== null && <span> Finish or cancel the pending link first.</span>}
          </div>}
          {!fixedLayout && blocks.map((block, index) => (
            <details className="cms-block" key={blockKeys.current[index]} data-block-key={blockKeys.current[index]} open>
              <summary className="cms-block-summary"><span>{String(index+1).padStart(2,"0")} · {blockLabels[block.type]}</span><strong>{block.text.slice(0,100) || "Empty block"}</strong></summary>
              <div className="cms-block-toolbar">
                <label>
                  <span className="sr-only">Block {index + 1} type</span>
                  <select
                    disabled={fixedLayout}
                    value={block.type}
                    onChange={(e) =>
                      update(index, {
                        type: e.target.value as ContentBlock["type"],
                      })
                    }
                  >
                    {BLOCK_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {blockLabels[t]}
                      </option>
                    ))}
                  </select>
                </label>
                <span>{String(index + 1).padStart(2, "0")}</span>
                {!fixedLayout && <div>
                  <button
                    type="button"
                    data-move="up"
                    aria-label={`Move block ${index + 1} up`}
                    disabled={fixedLayout || linkTarget !== null || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    data-move="down"
                    aria-label={`Move block ${index + 1} down`}
                    disabled={fixedLayout || linkTarget !== null || index === blocks.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove block ${index + 1}`}
                    disabled={fixedLayout || linkTarget !== null}
                    onClick={() => {
                      if (block.text.trim() && !window.confirm("Remove this content block?")) return;
                      setDirty(true);
                      const nextKey = blockKeys.current[index + 1] ?? blockKeys.current[index - 1];
                      setRemovedBlock({ block, key: blockKeys.current[index], index });
                      blockKeys.current.splice(index, 1);
                      setBlockAnnouncement(`Block ${index + 1} removed. ${blocks.length - 1} blocks remain.`);
                      setBlocks((items) => items.filter((_, i) => i !== index));
                      requestAnimationFrame(() => {
                        const target = nextKey === undefined ? form.current?.querySelector<HTMLElement>(".cms-add-block") : form.current?.querySelector<HTMLElement>(`[data-block-key="${nextKey}"] summary`);
                        target?.focus();
                      });
                    }}
                  >
                    Remove
                  </button>
                </div>}
              </div>
              {!fixedLayout && <button className="admin-button secondary" type="button" disabled={linkTarget !== null} onClick={()=>{setLinkTarget(index);setLinkError("");}}>Insert a link</button>}
              {linkTarget===index && <p className="management-help">Add or cancel this link before moving or removing blocks, saving, or publishing.</p>}
              {linkTarget===index && <div className="cms-link-controls"><label>Link text<input aria-invalid={!!linkError} aria-describedby={linkError ? "link-error" : undefined} value={linkLabel} onChange={e=>{setLinkLabel(e.target.value);setLinkError("");}} /></label><label>Destination URL<input aria-invalid={!!linkError} aria-describedby={linkError ? "link-error" : undefined} type="text" inputMode="url" value={linkUrl} onChange={e=>{setLinkUrl(e.target.value);setLinkError("");}} placeholder="https://… or /page" /></label><button type="button" className="admin-button secondary" onClick={()=>{const url=safeArticleUrl(linkUrl.trim());if(!url || !linkLabel.trim() || /[\[\]\n]/.test(linkLabel) || /[()\s]/.test(url)){setLinkError("Enter link text and a valid website URL or page path.");return;}update(index,{text:`${block.text} [${linkLabel.trim()}](${url})`});setLinkTarget(null);setInvalidMessage("");setLinkLabel("");setLinkUrl("");}}>Add link</button><button type="button" onClick={()=>{setLinkTarget(null);setInvalidMessage("");setLinkLabel("");setLinkUrl("");setLinkError("");}}>Cancel</button>{linkError&&<p id="link-error" role="alert">{linkError}</p>}</div>}
              <label className="sr-only" htmlFor={`block-${index}`}>
                Block {index + 1} text
              </label>
              <textarea
                id={`block-${index}`}
                rows={block.type === "heading" ? 2 : 5}
                maxLength={6000}
                value={block.text}
                onChange={(e) => update(index, { text: e.target.value })}
                placeholder={
                  block.type === "list"
                    ? "One bullet per line…"
                    : "Write your content…"
                }
              />
            </details>
          ))}
          {!fixedLayout && <button
            type="button"
            className="cms-add-block"
            disabled={fixedLayout || blocks.length >= 80}
            onClick={() => {
              setDirty(true);
              const key = nextBlockKey.current++;
              blockKeys.current.push(key);
              setBlockAnnouncement(`Block ${blocks.length + 1} added.`);
              setBlocks((items) => [...items, { type: "paragraph", text: "" }]);
              requestAnimationFrame(() => form.current?.querySelector<HTMLTextAreaElement>(`[data-block-key="${key}"] textarea`)?.focus());
            }}
          >
            + Add content block
          </button>}
          {!fixedLayout && blocks.length >= 80 && <p className="management-help">This article has reached the limit of 80 content blocks.</p>}
          {preview && (
            <section id="current-block-preview" className="management-card cms-live-preview">
              <h3>Current block preview</h3>
              <p className="management-help">
                This preview renders your unsaved blocks. Use “Preview saved
                draft” to see the whole page after saving.
              </p>
              <ContentBlocks blocks={blocks} />
            </section>
          )}
          </div>
          <div className="cms-edit-details" hidden={editorView!=="settings"}>
          {record.kind === "post" && <>
          <details className="management-card management-form">
            <summary>Editorial review (optional)</summary>
            <label className="check-label">
              <input
                type="checkbox"
                name="reviewRequired"
                defaultChecked={record.draft.reviewRequired}
              />
              Hold for editorial review
            </label>
            <label>
              Review notes
              <textarea
                name="reviewNotes"
                rows={5}
                maxLength={3000}
                defaultValue={record.draft.reviewNotes}
              />
            </label>

          </details>
          </>}
          {record.kind === "post" && (
            <section className="management-card management-form">
              <h3>Article details</h3>
              <label>
                Author
                <input
                  name="author"
                  maxLength={150}
                  defaultValue={record.draft.author}
                />
              </label>
              <label>
                Reviewed by (optional)
                <input
                  name="reviewer"
                  maxLength={150}
                  defaultValue={record.draft.reviewer}
                />
              </label>
              <label>
                Category
                <input
                  name="category"
                  maxLength={80}
                  defaultValue={record.draft.category}
                  placeholder="e.g. Family, Recovery, Insurance"
                />
              </label>
              <label>
                Sources and further reading
                <textarea
                  name="sources"
                  maxLength={3000}
                  rows={4}
                  defaultValue={record.draft.sources}
                />
              </label>
            </section>
          )}
          <section className="management-card management-form seo-settings">
            <h3>Search & sharing</h3>
            <p id="seo-fallback-help" className="management-help">Leave these fields blank to use the {record.kind === "post" ? "article" : "page"} title and introduction.</p>
            <label>SEO title<input name="seoTitle" maxLength={180} value={seoTitle} onChange={e=>setSeoTitle(e.target.value)} placeholder={title || "Article title"} aria-describedby="seo-fallback-help seo-title-count" /><small id="seo-title-count">{seoTitle.length} / 180 characters</small></label>
            <p className="management-help">Search preview; search engines may display it differently.</p>
            <div className="search-result-preview" role="group" aria-label="Search result preview"><small>www.swissbehavioralhealth.com{record.kind==="post"?`/resources/${slug}`:record.path}</small><strong>{seoTitle || (title ? `${title} | Swiss Behavioral Health` : "Article title")}</strong><p>{seoDescription || summary || "Add a search description."}</p></div>
            <label>
              SEO description
              <textarea
                name="metaDescription"
                maxLength={300}
                rows={4}
                aria-describedby="seo-fallback-help seo-description-count"
                value={seoDescription} onChange={e=>setSeoDescription(e.target.value)}
              />
              <small id="seo-description-count">{seoDescription.length} / 300 characters</small>
            </label>
          </section>
          </div>
        </div>
        <aside className="cms-settings" inert={busy}>
          <section className="management-card management-form">
            <h3>Publishing</h3>
            <p className="management-help">
              {record.archived
                ? "Archived"
                : record.published
                  ? "Published version available"
                  : "Private draft"}
              {dirty ? " · Unsaved changes" : ""}
            </p>
            <button
              className="admin-button secondary"
              name="intent"
              value="save"
              disabled={busy}
            >
              {pendingIntent === "save" ? "Saving…" : "Save draft"}
            </button>
            <label className="check-label">
              <input type="checkbox" name="confirmPublish" />I have reviewed
              this content for publication.
            </label>
            <button
              className="admin-button"
              name="intent"
              value="publish"
              disabled={busy || record.archived}
            >
              {pendingIntent === "publish" ? "Publishing…" : "Publish changes"}
            </button>
            {record.archived && <p className="management-help">Restore this article before publishing changes.</p>}
            {record.kind === "post" && record.updatedAt !== "new" && (
              <>
                <label className="check-label">
                  <input type="checkbox" name="confirmVisibility" />
                  Confirm removing or restoring this article’s public visibility
                </label>
                {record.published && (
                  <button
                    name="intent"
                    value="unpublish"
                    className="admin-button secondary"
                    disabled={busy}
                  >
                    {pendingIntent === "unpublish" ? "Unpublishing…" : "Unpublish article"}
                  </button>
                )}
                <button
                  name="intent"
                  value={record.archived ? "restore" : "archive"}
                  className="admin-button secondary"
                  disabled={busy}
                >
                  {pendingIntent === "restore" ? "Restoring…" : pendingIntent === "archive" ? "Archiving…" : record.archived ? "Restore article" : "Archive article"}
                </button>
              </>
            )}
            <p className="management-help">
              {fixedLayout
                ? "Save a draft to review it in the page layout. Publishing replaces the live text."
                : "Save a draft to review it privately. Archiving hides an article and retains its content."}
            </p>
          </section>
        </aside>
      </Form>
    </div>
  );
}
