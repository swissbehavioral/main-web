import { pageSeeds } from "../data/content-seeds";
import { statistics, about, admissions, approach, contact, families, insurance, programs, therapies } from "../data/site";
import { facility, leadership } from "../data/recovered-content";
import { detox, support, treatmentAreas } from "../data/care";
import { team } from "../data/team";
import { galleries } from "../data/utility-pages";
import type { ContentBlock } from "./content.types";

type EditorSection = { id: string; label: string; start: number; end: number };
export const callSectionLabel = "Admissions steps";

/** A sign-in round trip keeps the section query but loses the URL fragment. */
export function savedPreviewAnchor(id: string, sectionId: string | null | undefined) {
  if (id !== "page-home" || !sectionId) return;
  const section = pageEditorSections(id).find(section => section.id === sectionId);
  return section?.label === callSectionLabel ? "admissions" : undefined;
}

export function pageEditorSections(id: string): EditorSection[] {
  const seed = pageSeeds.find(page => page.id === id);
  if (!seed?.body.length) return [];
  const body = seed.body;
  const starts = new Map<number, { id: string; label: string }>();
  function section(start: number, label: string, sectionId = String(start)) {
    if (start >= 0) starts.set(start, { id: sectionId, label });
  }
  function named(label: string, text: string, sectionId?: string) {
    section(body.findIndex(block => block.text === text), label, sectionId);
  }

  section(0, "Page content");
  if (id === "page-home" || id === "page-treatment" || id === "page-about" || id === "page-admissions") {
    if (id === "page-home") {
      section(0, "Hero location details");
      named("Care highlights", `${statistics.items[0].value}\n${statistics.items[0].label}`);
    }
    named("About Swiss Behavioral Health", about.heading);
    named("Our approach", approach.heading);
    named("Levels of care · PHP, IOP and OP", programs.heading);
    named("Detox coordination", detox.label);
    named("Treatment & therapies", therapies.heading);
    named("Family support", families.heading);
    named("Insurance & payment", insurance.heading);
    named(callSectionLabel, id === "page-admissions" ? admissions.steps[0].title : admissions.heading);
    named("Clinical leadership", leadership.title);
    named("Facility and lodging", facility.settingTitle);
    named("What we treat", treatmentAreas[0].title);
    named("Support beyond treatment", support.title);
  } else if (id === "page-team") {
    section(0, "Team overview");
    named("Care team disciplines", "How our care team is structured");
    for (const member of team.members) named(member.name, member.name, member.id);
  } else if (["page-php", "page-iop", "page-op"].includes(id)) {
    section(0, "Program overview");
    section(2, "Typical schedule");
    section(6, "Who it is for and what it includes");
    section(8, "Family support");
    section(9, "Transitions and locations");
    section(11, "Frequently asked questions");
  } else if (id.startsWith("page-gallery-")) {
    section(0, "Admissions link");
    section(1, "Photo descriptions");
  } else if (id === "page-speak-with-admissions") {
    section(0, "Contact options");
    section(7, "Helpful information");
  } else {
    body.forEach((block, i) => {
      if (block.type === "heading") section(i, block.text);
    });
    if (id === "page-contact") named("Contact information", contact.heading);
  }
  const ordered = [...starts.entries()].sort(([a], [b]) => a - b);
  return ordered.map(([start, info], i) => ({ ...info, start, end: ordered[i + 1]?.[0] ?? body.length }));
}

export function pageFieldLabel(id: string, block: ContentBlock, index: number): string {
  if (id === "page-home" || id === "page-admissions") {
    if (block.text === admissions.heading) return "Section title";
    if (block.text === admissions.intro) return "Introduction";
    for (const step of admissions.steps) {
      if (block.text === step.title) return `Step ${step.number} · Title`;
      if (block.text === step.body) return `Step ${step.number} · Details`;
    }
  }
  if (id === "page-team") {
    const member = team.members.find(member => [member.name, member.role, member.credentials, member.bio].includes(block.text));
    if (member) {
      if (block.text === member.name) return "Name";
      if (block.text === member.role) return "Role";
      if (block.text === member.credentials) return "Credentials";
      return "Biography";
    }
  }
  if (id === "page-home" || id === "page-treatment") {
    const program = programs.levels.find(level => level.name === block.text || level.description === block.text);
    if (program) return `${program.code} · ${program.name === block.text ? "Program name" : "Description"}`;
  }
  if (["page-php", "page-iop", "page-op"].includes(id) && index >= 2 && index <= 4)
    return `${block.text.split(": ")[0]} · Label: Details`;
  if (id.startsWith("page-gallery-")) return index === 0 ? "Admissions link label" : `Photo ${index} · Alternative text`;
  if (id === "page-verify-insurance") return index === 0 ? "Insurance page link label" : "Form accessibility label";
  return block.type === "heading" ? "Heading" : block.type === "list" ? "List items" : block.type === "quote" ? "Quotation" : block.type === "callout" ? "Notice" : "Copy";
}

/** The first block is the admissions link. Subsequent slots follow the public gallery order. */
export function galleryFieldPhoto(id: string, index: number) {
  const gallery = id === "page-gallery-office" ? galleries.office
    : id === "page-gallery-lodging" ? galleries.lodging : undefined;
  return gallery?.photos[index - 1];
}
