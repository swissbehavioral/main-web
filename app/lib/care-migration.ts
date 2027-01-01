import { experienceRevisions, previousDescriptions } from "../data/experience-revisions";
import { editorialRevisions } from "../data/editorial-revisions";
import { careMigration } from "../data/care-migration";
import { scopeRevisions } from "../data/scope-revisions";
import type { ContentDocument } from "./content.types";

const earliestLengths: Record<string, number> = {
  "page-home": 43,
  "page-about": 13,
  "page-team": 14,
  "page-treatment": 20,
};
const headings = ["title", "eyebrow", "summary", "seoTitle", "metaDescription"] as const;
const retired =
  /\bOJV\b|operation jack[’']?s village|primary mental health|\b(?:Angela Turner|Jey Roche)\b|\bco-occurring conditions\b/i;

/**
 * Resolve each document independently, without writing back or mixing a draft
 * into published copy. Older records can predate the first care-area revision.
 * Carry user edits only to their matching slots, never across staff changes.
 */
export function migrateCareContent(doc: ContentDocument, seed?: ContentDocument): ContentDocument {
  const revision = scopeRevisions[doc.id];
  const editorial = editorialRevisions[doc.id];
  // The short licensing layout already removed the application row. Its eight
  // fields are in the current order, with only the residence certification new.
  const latest = doc.id === "page-licensing" && doc.body.length === 8
    ? { ...experienceRevisions[doc.id], length: 8, sources: undefined }
    : experienceRevisions[doc.id];
  if (!seed || seed.id !== doc.id || (!revision && !editorial && !latest)) return doc;
  // Some stored pages already have the current layout but still use the former copy.
  const previous = previousDescriptions[doc.id];
  if (previous) {
    const body = doc.body.map((block, i) =>
      block.text === previous[i] && seed.body[i]?.type === block.type &&
      (!block.slot || block.slot === seed.body[i].slot)
        ? { ...block, text: seed.body[i].text }
        : block,
    );
    doc = { ...doc, body };
  }
  // These labels changed after the photo collections were replaced. An editor's
  // own headings, description and photo captions must survive either revision.
  if (doc.id === "page-gallery-office") {
    doc = {
      ...doc,
      title: ["Office photographs", "Facility gallery"].includes(doc.title) ? seed.title : doc.title,
      summary: doc.summary === "Main office · Oldsmar" ? seed.summary : doc.summary,
      metaDescription:
        doc.metaDescription === "Main office · Oldsmar" ? seed.metaDescription : doc.metaDescription,
    };
  }
  if (doc.id === "page-gallery-lodging") {
    if (["Lodging photographs", "Supportive lodging gallery"].includes(doc.title)) {
      doc = { ...doc, title: seed.title };
    }
    // Nine photo captions and the original park text are already in order.
    // Append visitor details without reordering the photos or resetting edits.
    if (doc.body.length === 12) {
      return { ...doc, body: [...doc.body, ...seed.body.slice(12).map(block => ({ ...block }))] };
    }
  }
  if (doc.kind === "post") {
    // Article blocks are free-form. Replace only exact unedited educational examples.
    const body = doc.body.map((block, i) =>
      [revision, editorial, latest].some((change) => change?.blocks?.[i] === block.text) &&
      seed.body[i]?.type === block.type
        ? { ...block, text: seed.body[i].text }
        : block,
    );
    return { ...doc, body };
  }

  const first = careMigration[doc.id as keyof typeof careMigration];
  const original = first?.before as unknown as ContentDocument | undefined;
  const length = doc.body.length;
  const historical = original && (length === original.body.length || length === earliestLengths[doc.id]);
  const fromScope = historical || length === revision?.length;
  const fromEditorial = fromScope || length === editorial?.length;
  if (!fromEditorial && length !== latest?.length) return doc;
  if (doc.body.some((block, index) => block.slot && block.slot !== `${doc.id}:${index}`)) return doc;

  // Walk the revisions in reverse. A missing link means this field is new.
  // In particular a previous staff biography must never be used for a new hire.
  const body = seed.body.map((block, index) => {
    const latestIndex = latest?.sources ? latest.sources[index] : index;
    if (latestIndex == null) return { ...block };
    const previous = fromEditorial && editorial?.sources ? editorial.sources[latestIndex] : latestIndex;
    if (previous == null) return { ...block };
    const prior = fromScope && revision?.sources ? revision.sources[previous] : previous;
    if (prior == null) return { ...block };
    const source = historical ? first.sources[prior] : prior;
    const existing = source == null ? undefined : doc.body[source];
    if (!existing || existing.type !== block.type) return { ...block };
    const stock =
      existing.text === latest?.blocks?.[latestIndex] ||
      (fromEditorial && existing.text === editorial?.blocks?.[previous]) ||
      (fromScope && existing.text === revision?.blocks?.[prior]) ||
      (historical && source != null && existing.text === original.body[source]?.text);
    if (stock || retired.test(existing.text)) return { ...block };
    return { ...block, text: existing.text };
  });
  const result = { ...doc, body };
  for (const key of headings) {
    const value = doc[key];
    if (
      value &&
      (value === latest?.fields?.[key] ||
        value === editorial?.fields?.[key] ||
        value === revision?.fields?.[key] ||
        value === original?.[key] ||
        retired.test(value))
    )
      Object.assign(result, { [key]: seed[key] });
  }
  return result;
}
