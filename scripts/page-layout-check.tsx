import { StaffProfile } from "../app/components/staff-profile";
import { getStaffProfile } from "../app/lib/staff-profile";
import { hasStaffProfile, team } from "../app/data/team";
import { ResourcesExperience } from "../app/components/resources-experience";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { HomeExperience } from "../app/components/home-experience";
import { ContractPage } from "../app/components/contract-page";
import { photos } from "../app/data/facility-photos";
import { pageSeeds } from "../app/data/content-seeds";
import {
  designedPageIds,
  validatePageStructure,
  mapPageData,
} from "../app/lib/page-copy";
import type { ContentDocument } from "../app/lib/content.types";
function render(doc: ContentDocument) {
  const router = createMemoryRouter([
    {
      path: "*",
      element:
        doc.id === "page-resources" ? (
          <ResourcesExperience doc={doc} posts={[]} />
        ) : doc.id === "page-home" ? (
          <HomeExperience doc={doc} />
        ) : (
          <ContractPage doc={doc} />
        ),
    },
  ]);
  return renderToStaticMarkup(<RouterProvider router={router} />);
}
function renderProfile(doc:ContentDocument,id:string) {
 const member=getStaffProfile(doc,id);
 assert(member);
 const router=createMemoryRouter([{path:"*",element:<StaffProfile member={member}/>}]);
 return renderToStaticMarkup(<RouterProvider router={router}/>);
}
const structure = (html: string) =>
  html
    .match(/<\/?[a-z][^>]*>/g)
    ?.map((tag) =>
      tag.replace(/ aria-label="[^"]*"/g, "").replace(/ title="[^"]*"/g, "").replace(/ alt="[^"]*"/g, ""),
    );
function checkPhotoPlacements() {
  const page = (id: string) => render(pageSeeds.find(doc => doc.id === "page-" + id)!);
  const home = page("home");
  const admissions = page("admissions");
  for (const html of [home, admissions]) {
    const guide = html.match(/<section id="admissions"[\s\S]*?<\/section>/)?.[0];
    assert(guide, "Admissions guide must render on both pages");
    assert(guide.includes('href="tel:+16562323504"'));
    assert(!guide.includes("<img "), "Keep the call actions alongside the steps");
    assert.equal(guide.match(/<summary>/g)?.length, 5);
    assert.equal(guide.match(/<details open=""/g)?.length, 1);
    for (const to of ["/speak-with-admissions", "/treatment/detox-coordination", "/verify-insurance", "/treatment", "/contact#location-heading", "/contact#general-inquiry"]) {
      assert(guide.includes('href="' + to + '"'), "Missing step link " + to);
    }
  }
  assert(home.indexOf('id="admissions"') < home.indexOf('id="programs"'));
  const hero = home.match(/<section class="opening"[\s\S]+?<\/section>/)?.[0];
  assert(hero && hero.includes('id="hero-heading"'));
  const film = hero.match(/<video\b[^>]*>/g);
  assert(film && film.length === 1, "One film belongs beside the homepage heading");
  assert.match(film[0], /poster="\/videos\/sbh-welcome\.webp"/);
  assert.match(film[0], /preload="none"/);
  assert.match(film[0], /\bmuted=""/);
  assert.match(film[0], /\bplaysInline=""/i);
  assert.doesNotMatch(hero, /<source\b|\ssrc="[^"]*\.mp4|<img\b/);
  assert(!!home.match(/<link [^>]*as="image"[^>]*sbh-welcome\.webp/));
  assert(hero.includes("Play with sound") && hero.includes('href="/verify-insurance"'));
  assert(hero.indexOf("opening-summary") < hero.indexOf("<video") && hero.indexOf("<video") < hero.indexOf("opening-actions"));
  assert(!admissions.includes("sbh-welcome"), "The homepage film should not load on service pages");
  for (const id of ["home", "treatment"]) {
    const html = page(id);
    assert(html.includes(photos.entrance.src), "Preserve the office and lodging tour");
    for (const section of ["families", "therapies"]) {
      const text = html.split('id="' + section + '"')[1]?.split("</section>")[0];
      assert(text && !text.includes("<img "), "Keep " + section + " free of unrelated photos");
    }
  }
  const contact = page("contact");
  assert(contact.includes(photos.entrance.src) && !contact.includes(photos.path.src));
  assert.equal(contact.match(/<img /g)?.length, 1, "Only the entrance belongs with the map");
  assert(contact.includes('id="general-inquiry"'));
  assert(page("speak-with-admissions").includes('href="/contact#general-inquiry"'));
  assert.equal(contact.match(/class="map-choice"/g)?.length, 1);
  const support = page("support-beyond-treatment");
  assert.equal(support.match(/<img /g)?.length, 2);
  assert(support.includes(photos.counseling.src) && support.includes(photos.grounds.src));
  assert(!support.split('class="two-settings"')[0].includes("<img "));
  for (const id of ["detox-coordination", "speak-with-admissions"]) {
    assert(!page(id).includes("<img "), "Keep " + id + " focused on the next action");
  }
  for (const location of ["office", "lodging"]) {
    const html = page("gallery-" + location);
    assert.equal(html.match(/<img /g)?.length, 5, "Only gallery thumbnails should render until opened");
    assert(!html.match(/<dialog[^>]*>[\s\S]*?<img [\s\S]*?<\/dialog>/));
  }
}

export function checkPageLayouts() {
  checkPhotoPlacements();
  const missing: string[] = [];
  for (const seed of pageSeeds.filter((doc) => designedPageIds.has(doc.id))) {
    const baseline = render(seed);
    const published = structuredClone(seed);
    published.customized = true;
    assert.deepEqual(
      structure(render(published)),
      structure(baseline),
      `${seed.id}: publishing unchanged text changes markup`,
    );
    for (const field of ["title", "summary", "eyebrow"] as const) {
      const edited = structuredClone(published);
      edited[field] += " EDITED";
      assert(
        render(edited).includes("EDITED"),
        `${seed.id}: ${field} edit missing`,
      );
      assert.deepEqual(
        structure(render(edited)),
        structure(baseline),
        `${seed.id}: ${field} changes structure`,
      );
    }
    seed.body.forEach((block, index) => {
      const edited = structuredClone(published);
      edited.body[index].text += " EDITED";
      const biography = seed.id === "page-team" ? team.members.find(member=>member.bio===block.text) : undefined;
      const result = biography ? renderProfile(edited,biography.id) : render(edited);
      if (!result.includes("EDITED"))
        missing.push(`${seed.id} block ${index}: ${block.text.slice(0, 60)}`);
      assert.deepEqual(
        structure(result),
        structure(biography ? renderProfile(seed,biography.id) : baseline),
        `${seed.id}: block ${index} changes markup`,
      );
    });
    const removed = structuredClone(seed);
    removed.body.pop();
    assert(validatePageStructure(seed, removed).length);
    const reordered = structuredClone(seed);
    reordered.body = reordered.body.map((block, i) => ({
      ...block,
      slot: `${seed.id}:${i}`,
    }));
    [reordered.body[0], reordered.body[1]] = [
      reordered.body[1],
      reordered.body[0],
    ];
    assert(validatePageStructure(seed, reordered).length);
  }
  const programSeed = pageSeeds.find(seed => seed.id === "page-php")!;
  const malformedSchedule = structuredClone(programSeed);
  malformedSchedule.body[2].text = "A schedule without its label";
  assert.match(validatePageStructure(programSeed, malformedSchedule).join(" "), /schedule field/);
  const oversized = structuredClone(programSeed);
  oversized.body[0].text = "x".repeat(2201);
  assert.match(validatePageStructure(programSeed, oversized).join(" "), /Shorten content field/);
  assert.deepEqual(validatePageStructure(programSeed, oversized, oversized), [], "Existing long copy must remain editable");

  const teamSeed=pageSeeds.find(seed=>seed.id==='page-team')!;
  for(const member of team.members) {
    assert(render(teamSeed).includes(member.name), "Approved team members must be listed");
    if (!hasStaffProfile(member)) {
      assert.equal(getStaffProfile(teamSeed, member.id), undefined);
      assert(!render(teamSeed).includes(`/team/${member.id}`), "No empty profile links");
      continue;
    }
    assert.equal(getStaffProfile(teamSeed,member.id)?.bio,member.bio,'Profile must preserve the complete supplied biography');
    assert(render(teamSeed).includes(`/team/${member.id}`),'Directory must link to dedicated profiles');
    assert(!render(teamSeed).includes('<dialog'),'Staff directory must not contain biography modals');
    assert(renderProfile(teamSeed,member.id).includes(member.photo));
  }
  assert.equal(getStaffProfile(teamSeed,'unknown-profile'),undefined);
  assert.deepEqual(
    mapPageData(
      { title: "Old", src: "Old", srcSet: "Old", href: "Old", to: "Old", id: "Old" },
      () => "Edited",
    ),
    { title: "Edited", src: "Old", srcSet: "Old", href: "Old", to: "Old", id: "Old" },
  );
  assert.deepEqual(
    missing,
    [],
    `Editable blocks must appear inside their designed sections:\n${missing.join("\n")}`,
  );
  console.log(
    `PASS: all ${pageSeeds.filter(doc=>designedPageIds.has(doc.id)).length} designed pages preserve markup when published or edited; every editable text field renders; structural changes rejected.`,
  );
}
