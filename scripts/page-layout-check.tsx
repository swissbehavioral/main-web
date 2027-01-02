import { StaffProfile } from "../app/components/staff-profile";
import { getStaffProfile } from "../app/lib/staff-profile";
import { hasStaffProfile, homeTeam, team } from "../app/data/team";
import { ResourcesExperience } from "../app/components/resources-experience";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { HomeExperience } from "../app/components/home-experience";
import { ContractPage } from "../app/components/contract-page";
import { home as homeCopy } from "../app/data/home";
import { photos } from "../app/data/facility-photos";
import { pageSeeds } from "../app/data/content-seeds";
import { navigationPanels } from "../app/data/navigation";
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
  const guide = admissions.match(/<section id="admissions"[\s\S]*?<\/section>/)?.[0];
  assert(guide?.includes('href="tel:+16562323504"'));
  assert(guide && !guide.includes("<img "), "Keep the call actions alongside the steps");
  assert.equal(guide.match(/<summary>/g)?.length, 5);
  assert.equal(guide.match(/<details open=""/g)?.length, 1);
  for (const to of ["/speak-with-admissions", "/treatment/detox-coordination", "/verify-insurance", "/treatment", "/contact#location-heading", "/contact#general-inquiry"]) {
    assert(guide.includes('href="' + to + '"'), "Missing step link " + to);
  }
  const sections = [...home.matchAll(/<section [^>]*>[\s\S]*?<\/section>/g)].map(match => match[0]);
  assert.equal(sections.length, 7);
  ["hero-heading", "highlights", "programs", "approach", "settings", "clinical-team", "admissions"].forEach((id, index) => {
    assert(sections[index].includes('id="' + id + '"'), "Missing or misplaced section " + id);
  });
  assert.equal(sections[1].match(/<dt>/g)?.length, 4);
  assert(sections[1].includes("<span>14.</span>"));
  assert.deepEqual([...sections[2].matchAll(/href="\/treatment\/([^"]+)"/g)].map(m => m[1]), ["detox-coordination", "php", "iop", "op"]);
  assert.doesNotMatch(home, /substance-guides|Care starts with|<details|What Happens When You Call|opening-location/);
  assert(sections[2].includes(photos.circle.src));
  assert.doesNotMatch(sections[3], /<img\b|<picture\b/);
  assert.equal(sections[3].match(/class="pillar-icon"/g)?.length, 3);
  for (const pillar of homeCopy.philosophy.items) {
    const link = sections[3].split('href="' + pillar.to + '"')[1]?.split("</a>")[0];
    assert(link?.includes(pillar.title) && link.includes(pillar.text), "Keep the homepage copy with its pillar link");
  }
  for (const photo of [photos.grounds, photos.group, photos.bedroom, photos.breakfast, photos.recreation]) assert(sections[4].includes(photo.src));
  assert(sections[4].indexOf(photos.grounds.src) < sections[4].indexOf(photos.bedroom.src));
  for (const location of ["office", "lodging"]) assert(sections[4].includes('href="/gallery/' + location + '"'));
  assert(sections[4].includes('href="/licensing#farr"'));
  assert(sections[5].includes('href="/team"'));
  assert.equal(homeTeam[0].id, "ali-mirza");
  assert.equal(homeTeam.length, team.members.filter(hasStaffProfile).length);
  assert.deepEqual([...sections[5].matchAll(/href="\/team\/([^"]+)"/g)].map(match => match[1]), homeTeam.map(member => member.id));
  for (const member of homeTeam) {
    assert(sections[5].includes(member.name) && sections[5].includes(member.role.replace(/&/g, "&amp;")));
    assert.equal(sections[5].includes('href="/team/' + member.id + '"'), hasStaffProfile(member));
  }
  assert(sections[6].includes(photos.admissions.src) && sections[6].includes('href="tel:+16562323504"'));
  for (const section of [sections[0], sections[6]]) {
    for (const to of ["/speak-with-admissions","/verify-insurance"]) assert(section.includes('href="' + to + '"'));
  }
  const hero = home.match(/<section class="opening"[\s\S]+?<\/section>/)?.[0];
  assert(hero && hero.includes('id="hero-heading"'));
  const film = hero.match(/<video\b[^>]*>/g);
  assert(film && film.length === 1, "One film belongs beside the homepage heading");
  assert.match(film[0], /poster="\/videos\/sbh-welcome\.webp"/);
  assert.match(film[0], /preload="none"/);
  assert.match(film[0], /\bmuted=""/);
  assert.match(film[0], /\bplaysInline=""/i);
  assert.doesNotMatch(film[0], /\scontrols(?:=|\s|>)/i);
  assert.match(film[0], /controlsList="[^"]*nodownload/i);
  assert.doesNotMatch(hero, /<source\b|\ssrc="[^"]*\.mp4|<img\b/);
  assert(!!home.match(/<link [^>]*as="image"[^>]*sbh-welcome\.webp/));
  assert(hero.includes("Play with sound") && hero.includes('href="/verify-insurance"'));
  const mobileOrder = ['id="hero-heading"', '<video', 'class="opening-summary"', 'class="home-actions"'];
  const positions = mobileOrder.map(s => hero.indexOf(s));
  assert(positions.every((p, i) => p >= 0 && (!i || p > positions[i-1])),
    "The mobile hero should read and tab through heading, film, summary and actions in order");
  assert(!admissions.includes("sbh-welcome"), "The homepage film should not load on service pages");
  const treatment = page("treatment");
  assert(treatment.includes(photos.entrance.src) && treatment.includes(photos.grounds.src));
  assert(treatment.split('id="families"')[1].split("</section>")[0].includes(photos.family.src));
  assert(!treatment.split('id="therapies"')[1].split("</section>")[0].includes("<img "));
  const contact = page("contact");
  assert(contact.includes(photos.entrance.src) && contact.includes(photos.path.src));
  assert.equal(contact.match(/<img /g)?.length, 2);
  assert(contact.includes('id="general-inquiry"'));
  const speak = page("speak-with-admissions");
  assert(speak.includes('href="/contact#general-inquiry"') && speak.includes(photos.help.src));
  assert.equal(contact.match(/class="map-choice"/g)?.length, 1);
  const support = page("support-beyond-treatment");
  assert.equal(support.match(/<img /g)?.length, 4);
  assert(support.includes(photos.counseling.src) && support.includes(photos.grounds.src));
  assert(support.includes(photos.peer.src) && support.includes(photos.community.src));
  assert(!page("detox-coordination").includes("<img "));
  const drugPage = page("topic-drugs");
  assert.equal(drugPage.split('id="substance-guides"')[1].split("</section>")[0].match(/<li>/g)?.length, 10);
  for (const slug of ["anxiety","depression","trauma"]) {
    assert(page("area-co-occurring-conditions").includes('/what-we-treat/' + slug + '-and-substance-use'));
  }
  const license = page("licensing");
  assert.doesNotMatch(license, /AHCA|Agency for Health Care Administration|in progress/i);
  assert.match(license, /209 State St E, Oldsmar/);
  assert.match(license, /Active · Probationary license/);
  assert.match(license, /LIC-01059715/);
  assert.match(license, /December 4, 2026 through March 3, 2027/);
  assert.match(license, /sudprovidersearch\.myflfamilies\.com/);
  assert.match(license, /id="farr"[\s\S]*FARR Level IV certification[\s\S]*Safety Harbor/);
  assert.match(license, /href="https:\/\/farr-portal\.org\/certified-homes\?q=Swiss"/);
  for (const location of ["office", "lodging"]) {
    const html = page("gallery-" + location);
    const [gallery, park] = html.split('<section id="park"');
    assert.equal(gallery.match(/<img /g)?.length, 9, "Only gallery thumbnails should render until opened");
    assert(!html.match(/<dialog[^>]*>[\s\S]*?<img [\s\S]*?<\/dialog>/));
    assert.doesNotMatch(html, /<video\b|philippe-park\.(?:mp4|webp)/);
    assert.equal(html.includes('id="park-heading"'), location === "lodging");
    if (location === "lodging") {
      assert.match(park, /Philippe Park[\s\S]+six picnic shelters[\s\S]+Tocobaga/);
      assert.match(park, /href="https:\/\/pinellas.gov\/parks\/philippe-park\/"/);
      assert.equal(park.match(/<img [^>]*loading="lazy"/g)?.length, 2);
      for (const license of ["2.5", "3.0"]) {
        assert(park.includes(`href="https://creativecommons.org/licenses/by-sa/${license}/"`));
      }
      for (const source of ["home", "about", "treatment", "php"]) {
        assert(page(source).includes('href="/gallery/lodging#park"'), "Missing park link on " + source);
      }
    } else {
      assert.equal(park, undefined);
    }
  }
}

function checkCareNavigation() {
  const categories = navigationPanels.care.groups.flatMap(group => group.links.map(link => link.to));
  const pages = pageSeeds.filter(doc => doc.path.startsWith("/what-we-treat/"));
  const reachable = new Set(categories);
  for (const path of categories) {
    const category = pages.find(doc => doc.path === path);
    assert(category, `Missing What We Treat category: ${path}`);
    for (const [, href] of render(category).matchAll(/href="(\/what-we-treat\/[^"?#]+)/g)) {
      reachable.add(href);
    }
  }
  for (const page of pages) {
    assert(reachable.has(page.path), `No link from What We Treat or its categories to ${page.path}`);
  }
}

export function checkPageLayouts() {
  checkPhotoPlacements();
  checkCareNavigation();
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
      if (seed.id === "page-home" && field === "eyebrow") {
        assert(!baseline.includes("opening-copy\"><p class=\"home-label"), "No extra label above the hero");
        continue;
      }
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
    const profile = renderProfile(teamSeed, member.id);
    assert(profile.includes('href="/speak-with-admissions"'));
    if (member.photo) assert(profile.includes(member.photo));
    else assert.doesNotMatch(profile, /<img\b|class="portrait-portrait"/);
    assert.equal(profile.match(/<div class="portrait-biography">[\s\S]*?<\/div>/)?.[0].match(/<p>/g)?.length,
      member.bio.split("\n\n").length, member.name + " biography paragraphs");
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
