import { safeArticleUrl } from "./article-links.ts";
import type { ContentBlock } from "./content.types";

export function articleSlug(title: string) {
  return title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 169)
    .replace(/^-+|-+$/g, "");
}

export function insertArticleLink(
  block: string,
  start: number,
  end: number,
  rawLabel: string,
  rawUrl: string,
) {
  const label = rawLabel.trim(),
    url = safeArticleUrl(rawUrl.trim());
  if (!label || /[\[\]\n\r]/.test(label) || !url || /[()\s]/.test(url))
    return { error: "Use link text and a web address or a path that starts with /." };
  const left = block.slice(0, start),
    right = block.slice(end);
  const insert = (left && !/\s$/.test(left) && start === end ? " " : "") + `[${label}](${url})`;
  const text = left + insert + right;
  if (text.length > 6000)
    return { error: "This link would take the block over 6,000 characters. Shorten the text first." };
  return { text, caret: left.length + insert.length };
}

export function sectionFieldError(
  id: string,
  index: number,
  block: ContentBlock,
  original: ContentBlock,
  current: ContentBlock | undefined,
) {
  if (original.text.trim() && current?.text.trim() && !block.text.trim()) return "This field needs text.";
  if (id === "page-treatment-experience" && original.type === "list" && block.text.split("\n").some(line => !line.trim()))
    return "Complete each entry in this group.";
  if (id !== "page-team" && original.text.includes("\n") && original.text.split("\n").length !== block.text.split("\n").length)
    return `Keep the original ${original.text.split("\n").length} lines so the labels and values stay paired.`;
  if (
    ["page-php", "page-iop", "page-op"].includes(id) &&
    index >= 2 &&
    index <= 4 &&
    block.text !== current?.text &&
    !/^\S.*?: \S/.test(block.text.trim())
  )
    return "Keep a label followed by a colon, a space and the details.";
  return "";
}
