import { pageSeeds } from "../data/content-seeds";
import { hasStaffProfile, team, type TeamMember } from "../data/team";
import type { ContentDocument } from "./content.types";
import { buildPageCopy, mapPageData } from "./page-copy";

export type TeamEdits = Record<string, Partial<Pick<TeamMember, "name" | "role" | "credentials">>>;

/** Only send published changes to the homepage. The default text and image
 * paths are already bundled, and the Team page is the biography editor. */
export function teamEdits(doc?: ContentDocument): TeamEdits {
  const seed = pageSeeds.find(page => page.id === "page-team");
  const edits: TeamEdits = {};
  if (!doc || !seed) return edits;
  const copy = buildPageCopy(seed, doc);
  for (const member of team.members) {
    if (!hasStaffProfile(member)) continue;
    for (const key of ["name", "role", "credentials"] as const) {
      const value = copy(member[key]);
      if (value !== member[key]) (edits[member.id] ??= {})[key] = value;
    }
  }
  return edits;
}

/** The directory and profile share the same published CMS text. */
export function getStaffProfile(doc: ContentDocument, id: string) {
  const member = team.members.find(person => person.id === id && hasStaffProfile(person));
  const seed = pageSeeds.find(page => page.id === "page-team");
  return member && seed ? mapPageData(member, buildPageCopy(seed, doc)) : undefined;
}
