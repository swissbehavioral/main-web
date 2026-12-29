import { data } from "react-router";
import { StaffProfile } from "../components/staff-profile";
import { hasStaffProfile, team } from "../data/team";
import { getPublishedContent } from "../lib/content.server";
import { localizedMeta, translatedBiography, translateText, type Dictionary } from "../lib/locale";
import { getStaffProfile } from "../lib/staff-profile";
import type { Route } from "./+types/team-profile";

export async function loader({ params }: Route.LoaderArgs) {
  if (!team.members.some(member => member.id === params.member && hasStaffProfile(member))) {
    throw data("Profile not found", { status: 404 });
  }
  const doc = await getPublishedContent("/team");
  const member = doc && getStaffProfile(doc, params.member);
  if (!member) throw data("Profile not found", { status: 404 });
  return { member };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Swiss Behavioral Health" }];
  const { member } = loaderData;
  const language = matches.find(match => match?.id === "root")?.data as { dictionary?: Dictionary } | undefined;
  const dictionary = language?.dictionary ?? {};
  const name = [member.name, member.credentials].filter(Boolean).join(", ");
  const title = `${name} | ${translateText(member.role, dictionary)} | Swiss Behavioral Health`;
  const bio = translatedBiography(member.bio, dictionary).replace(/\s+/g, " ").trim();
  const firstSentence = bio.match(/^.{50,178}?[.!?](?=\s|$)/)?.[0];
  const description = firstSentence ?? (bio.length > 180 ? bio.slice(0, 179).replace(/\s+\S*$/, "") + "…" : bio);
  const origin = "https://www.swissbehavioralhealth.com";
  const url = origin + "/team/" + member.id;
  return localizedMeta([
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "profile" },
    { property: "og:url", content: url },
    ...(member.photo ? [
      { property: "og:image", content: origin + member.photo },
      { property: "og:image:alt", content: member.name },
      { name: "twitter:image", content: origin + member.photo },
      { name: "twitter:image:alt", content: member.name },
    ] : []),
    { tagName: "link", rel: "canonical", href: url },
  ], matches);
}

export default function Profile({ loaderData }: Route.ComponentProps) {
  return <StaffProfile member={loaderData.member} />;
}
