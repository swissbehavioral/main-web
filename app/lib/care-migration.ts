import { careMigration } from "../data/care-migration";
import { scopeRevisions } from "../data/scope-revisions";
import type { ContentDocument } from "./content.types";

const earliestLengths: Record<string, number> = {
  "page-home": 43, "page-about": 13, "page-team": 14, "page-treatment": 20,
};
const headings = ["title", "eyebrow", "summary", "seoTitle", "metaDescription"] as const;
const retired = /\bOJV\b|operation jack[’']?s village|primary mental health|\b(?:Angela Turner|Jey Roche)\b|\bco-occurring conditions\b/i;

/**
 * Resolve each document independently, without writing back or mixing a draft
 * into published copy. Older records can predate the first care-area revision.
 * Carry user edits only to their matching slots, never across staff changes.
 */
export function migrateCareContent(doc: ContentDocument, seed?: ContentDocument): ContentDocument {
  const revision = scopeRevisions[doc.id];
  if (!seed || seed.id !== doc.id || !revision) return doc;
  // These labels changed after the photo collections were replaced. An editor's
  // own headings, description and photo captions must survive either revision.
  if (doc.id === "page-gallery-office") {
    doc = {
      ...doc,
      title: doc.title === "Office photographs" ? seed.title : doc.title,
      summary: doc.summary === "Main office · Oldsmar" ? seed.summary : doc.summary,
      metaDescription: doc.metaDescription === "Main office · Oldsmar" ? seed.metaDescription : doc.metaDescription,
    };
  }
  if (doc.id === "page-gallery-lodging" && doc.title === "Lodging photographs") {
    doc = { ...doc, title: seed.title };
  }
  if (doc.kind === "post") {
    // Article blocks are free-form. Replace only exact unedited educational examples.
    const body = doc.body.map((block, i) =>
      revision.blocks?.[i] === block.text && seed.body[i]?.type === block.type
        ? { ...block, text: seed.body[i].text } : block,
    );
    return { ...doc, body };
  }

  const first = careMigration[doc.id as keyof typeof careMigration];
  const original = first?.before as unknown as ContentDocument | undefined;
  const length = doc.body.length;
  const historical = original && (length === original.body.length || length === earliestLengths[doc.id]);
  if (length !== revision.length && !historical) return doc;
  if (doc.body.some((block, index) => block.slot && block.slot !== `${doc.id}:${index}`)) return doc;

  const body = seed.body.map((block, index) => {
    const prior = revision.sources ? revision.sources[index] : index;
    if (prior == null) return { ...block };
    const source = historical ? first.sources[prior] : prior;
    const existing = source == null ? undefined : doc.body[source];
    if (!existing || existing.type !== block.type) return { ...block };
    const stock = existing.text === revision.blocks?.[prior] ||
      (historical && source != null && existing.text === original.body[source]?.text);
    if (stock || retired.test(existing.text)) return { ...block };
    return { ...block, text: existing.text };
  });
  const result = { ...doc, body };
  for (const key of headings) {
    const value = doc[key];
    if (value && (value === revision.fields?.[key] || value === original?.[key] || retired.test(value)))
      Object.assign(result, { [key]: seed[key] });
  }
  return result;
}
