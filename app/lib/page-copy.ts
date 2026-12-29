import type { ContentBlock, ContentDocument } from "./content.types";
import { careTopics } from "../data/care-topics";
export const designedPageIds = new Set([
  ...careTopics.map(topic => "page-topic-" + topic.key),
  "page-what-we-treat", "page-area-substance-use", "page-detox-coordination", "page-area-co-occurring-conditions", "page-support-beyond-treatment",
  "page-resources",
  "page-speak-with-admissions",
  "page-verify-insurance",
  "page-gallery-office",
  "page-gallery-lodging",
  "page-home",
  "page-about",
  "page-team",
  "page-licensing",
  "page-treatment",
  "page-treatment-experience",
  "page-php",
  "page-iop",
  "page-op",
  "page-admissions",
  "page-insurance",
  "page-contact",
  "page-faq",
  "page-privacy",
  "page-terms",
]);
const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
/** Text substitutions only: never edit markup, attributes, destinations or styles. */
export function buildPageCopy(seed: ContentDocument, doc: ContentDocument) {
  const replacements = new Map<string, string>();
  function pair(before: string, after: string) {
    if (before && before !== after) replacements.set(normalize(before), after);
  }
  seed.body.forEach((block, index) => {
    const edited = doc.body[index];
    if (!edited || edited.type !== block.type) return;
    pair(block.text, edited.text);
    // Experience entries are rendered as whole topic/day records. A single
    // session can share its name with an independently editable section.
    if (seed.id === "page-treatment-experience" || seed.id === "page-team") return;
    if (block.text.includes("\n")) {
      const before = block.text.split("\n"),
        after = edited.text.split("\n");
      if (before.length === after.length)
        before.forEach((line, i) => pair(line, after[i]));
    }
    const before = block.text.split(": ");
    const separator = edited.text.indexOf(": ");
    if (before.length === 2 && separator > 0) {
      pair(before[0], edited.text.slice(0, separator));
      pair(before[1], edited.text.slice(separator + 2));
    }
  });
  return (text: string) => replacements.get(normalize(text)) ?? text;
}
const structuralKeys = new Set([
  "to",
  "href",
  "path",
  "id",
  "slug",
  "code",
  "status",
  "icon",
  "type",
  "src",
  "srcSet",
  "image",
  "photo",
]);
export function mapPageData<T>(value: T, copy: (text: string) => string): T {
  function visit(item: unknown, key = ""): unknown {
    if (structuralKeys.has(key)) return item;
    if (typeof item === "string") return copy(item);
    if (Array.isArray(item)) return item.map((entry) => visit(entry));
    if (item && typeof item === "object")
      return Object.fromEntries(
        Object.entries(item).map(([k, v]) => [k, visit(v, k)]),
      );
    return item;
  }
  return visit(value) as T;
}
export function validatePageStructure(
  seed: ContentDocument,
  doc: ContentDocument,
  current: ContentDocument = seed,
): string[] {
  if (!designedPageIds.has(doc.id)) return [];
  if (
    seed.body.length !== doc.body.length ||
    seed.body.some(
      (block, i) =>
        block.type !== doc.body[i]?.type ||
        doc.body[i]?.slot !== `${doc.id}:${i}`,
    )
  )
    return [
      "This page uses a fixed design. Edit its existing text fields without adding, removing, reordering or changing section types.",
    ];
  if (
    seed.body.some(
      (block, i) =>
        seed.id !== "page-team" && block.text.includes("\n") &&
        block.text.split("\n").length !== doc.body[i].text.split("\n").length,
    )
  )
    return [
      "Keep the same number of lines in each designed list or statistic; edit the wording of each line.",
    ];
  if (seed.id === "page-treatment-experience" && doc.body.some(
    (block) => block.type === "list" && block.text.split("\n").some(line => !line.trim()),
  )) {
    return ["Complete every field in each topic and sample day."];
  }
  const empty = seed.body.findIndex((block, index) =>
    block.text.trim() && current.body[index]?.text.trim() && !doc.body[index].text.trim(),
  );
  if (empty >= 0) return [`Enter text for content field ${empty + 1}.`];
  const tooLong = seed.body.findIndex((block, index) =>
    doc.body[index].text.length > pageBlockLimit(block, current.body[index]),
  );
  if (tooLong >= 0) return [`Shorten content field ${tooLong + 1} to fit its page section.`];
  if (["page-php", "page-iop", "page-op"].includes(doc.id) &&
    doc.body.slice(2, 5).some((block, index) =>
      block.text !== current.body[index + 2]?.text && !/^\S.*?: \S/.test(block.text.trim()),
    )) {
    return ["Keep each schedule field in the format Label: Details."];
  }
  return [];
}

/** Preserve existing copy while giving each slot a practical editing budget. */
export function pageBlockLimit(seed: ContentBlock, current?: ContentBlock) {
  const budget = seed.type === "heading" ? 180 : seed.type === "list" ? 1800 : 2200;
  return Math.max(budget, seed.text.length, current?.text.length ?? 0);
}
