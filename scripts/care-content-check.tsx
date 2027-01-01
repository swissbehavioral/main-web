import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LocaleProvider } from "../app/components/locale";
import FaqPage from "../app/components/original-pages/faq";
import { careOverview, careStatus, detox, treatmentAreas, support } from "../app/data/care";
import { careTopics, categoryForTopic, guideIndex, relatedTopics, substanceGuides, topicPath } from "../app/data/care-topics";
import { navigationPanels } from "../app/data/navigation";
import { galleries } from "../app/data/utility-pages";
import { officePhotos, photos } from "../app/data/facility-photos";
import { careMigration } from "../app/data/care-migration";
import { experienceRevisions, previousDescriptions } from "../app/data/experience-revisions";
import { editorialRevisions } from "../app/data/editorial-revisions";
import { home } from "../app/data/home";
import { experience, experienceGroups } from "../app/data/treatment-experience";
import { licensing } from "../app/data/licensing";
import { scopeRevisions } from "../app/data/scope-revisions";
import { contentSeeds, pageSeeds } from "../app/data/content-seeds";
import { allFaqs } from "../app/data/faqs";
import { footerNav, navItems, hero, statistics } from "../app/data/site";
import { migrateCareContent } from "../app/lib/care-migration";
import { validateContent, type ContentDocument } from "../app/lib/content.types";
import { normalizeTranslationKey, translateText } from "../app/lib/locale";
import { buildPageCopy, validatePageStructure } from "../app/lib/page-copy";
import { pageEditorSections } from "../app/lib/page-editor-sections";
import es from "../app/locales/es.json";

const retired = /primary mental health|salud mental primaria|operation jack|\bojv\b|angela turner|jey roche|co-occurring conditions|primary-mental-health|angela-turner|jey-roche/i;

function checkFaq() {
  const router = createMemoryRouter([{
    path: "*", element: <LocaleProvider locale="es" dictionary={es}><FaqPage /></LocaleProvider>,
  }]);
  const html = renderToStaticMarkup(<RouterProvider router={router} />);
  const schemaText = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert(schemaText, "FAQ structured data missing");
  const schema = JSON.parse(schemaText);
  assert.equal(schema.mainEntity.length, allFaqs.length);
  allFaqs.forEach((faq, index) => {
    assert.equal(schema.mainEntity[index].name, translateText(faq.q, es));
    assert.equal(schema.mainEntity[index].acceptedAnswer.text, translateText(faq.a, es));
  });
  assert.doesNotMatch(schemaText, retired);
}

function checkRevisions() {
  for (const [id, descriptions] of Object.entries(previousDescriptions)) {
    const seed = pageSeeds.find(page => page.id === id)!;
    const saved = structuredClone(seed);
    for (const [index, text] of Object.entries(descriptions)) {
      assert.notEqual(seed.body[+index].text, text);
      saved.body[+index].text = text;
    }
    assert.deepEqual(migrateCareContent(saved, seed), seed, id + ": refresh former defaults");
    for (const index of Object.keys(descriptions)) saved.body[+index].text += " Client edit.";
    assert.deepEqual(migrateCareContent(saved, seed), saved, id + ": preserve custom copy");
  }
  for (const [id, spec] of Object.entries(careMigration)) {
    const seed = pageSeeds.find(x => x.id === id)!;
    const old = structuredClone(spec.before) as unknown as ContentDocument;
    const migrated = migrateCareContent(old, seed);
    assert.deepEqual(migrated.body, seed.body, id + ": stock upgrade");
    assert.deepEqual(validatePageStructure(seed, migrated), []);
    assert.deepEqual(migrateCareContent(migrated, seed), migrated, id + ": repeat migration");
    // Removed staff profiles and the row for a certification that was never awarded.
    const removed = ({ "page-home": [48, 54], "page-about": [18, 24], "page-team": [18, 26], "page-licensing": [5, 11] } as Record<string, number[]>)[id];
    for (let i = 0; i < old.body.length; i++) {
      const edited = structuredClone(old);
      edited.body[i].text = "Client edit " + i;
      const next = migrateCareContent(edited, seed);
      const retained = next.body.some(block => block.text === "Client edit " + i);
      const keep = id === "page-home" ? [4, 11, 13, 45, 46].includes(i) : !(removed && i >= removed[0] && i < removed[1]);
      assert.equal(retained, keep, id + ": legacy slot " + i);
      assert.equal(edited.body[i].text, "Client edit " + i);
    }
    const draft = structuredClone(old);
    draft.title = "Unpublished title";
    assert.equal(migrateCareContent(draft, seed).title, "Unpublished title");
    assert.equal(migrateCareContent(old, seed).title, seed.title);
  }
  for (const [id, length] of Object.entries({ "page-home": 43, "page-about": 13, "page-treatment": 20, "page-team": 14 })) {
    const old = structuredClone(careMigration[id as keyof typeof careMigration].before) as unknown as ContentDocument;
    old.body = old.body.slice(0, length);
    old.body[id === "page-home" ? 4 : 0].text = "Historical edit";
    const next = migrateCareContent(old, pageSeeds.find(x => x.id === id));
    assert(next.body.some(block => block.text === "Historical edit"));
    assert.equal(next.body.length, pageSeeds.find(x => x.id === id)!.body.length);
  }

  // Reconstruct the immediate previous layout. Put a sentinel in every retired
  // slot, including the two withdrawn mental health fields on the homepage.
  for (const [older, revisions] of [scopeRevisions, editorialRevisions, experienceRevisions].entries()) {
    for (const [id, change] of Object.entries(revisions)) {
      const seed = contentSeeds.find(page => page.id === id)!;
      const previous = { ...structuredClone(seed), ...change.fields };
      const latest = older < 2 ? experienceRevisions[id]?.sources : undefined;
      const projected = older === 0 ? editorialRevisions[id]?.sources : undefined;
      const sources = seed.body.map((_, i) => {
        const source = latest ? latest[i] : i;
        if (source == null) return null;
        const at = projected ? projected[source] : source;
        return at == null ? null : change.sources ? change.sources[at] : at;
      });
      assert.equal(seed.body.length, sources.length, id + ": revision mapping");
      previous.body = Array.from({ length: change.length }, (_, index) => {
        const slot = id + ":" + index;
        const target = sources.indexOf(index);
        if (target === -1) return { type: "paragraph", text: "Withdrawn client edit", slot };
        const block = seed.body[target];
        return { ...block, ...(block.slot ? { slot } : {}), text: change.blocks?.[index] ?? block.text };
      });
      const migrated = migrateCareContent(previous, seed);
      assert.deepEqual(migrated, seed, id + ": prior defaults and retirements");
      assert.deepEqual(migrateCareContent(migrated, seed), migrated, id + ": idempotence");
      for (const [target, index] of sources.entries()) {
        if (index == null) continue;
        const changed = structuredClone(previous);
        assert(changed.body[index], `${id}: revision ${older} maps field ${target} to missing previous field ${index}`);
        changed.body[index].text = "Client change";
        assert.equal(migrateCareContent(changed, seed).body[target].text, "Client change", id + ": preserve " + index);
      }
      const withdrawn = structuredClone(previous);
      withdrawn.body.forEach((block,i) => { if (!sources.includes(i)) block.text = "Removed slot " + i; });
      assert.deepEqual(migrateCareContent(withdrawn, seed), seed, id + ": do not recycle removed slots");
    }
  }
}

export function checkCareContent() {
  checkFaq();
  checkRevisions();
  const visit = (value: unknown, key = "") => {
    if (typeof value === "string" && value.trim() && !["slug", "path", "to", "photo", "status"].includes(key))
      assert((es as Record<string, string>)[normalizeTranslationKey(value)], "Spanish care text missing: " + value);
    else if (value && typeof value === "object")
      Object.entries(value).forEach(([k, v]) => visit(v, k));
  };
  visit({ careOverview, careStatus, treatmentAreas, support, detox, home, hero, statistics, licensing });
  const treatment = pageSeeds.find(seed => seed.id === "page-treatment-experience")!;
  visit([treatment.title, treatment.eyebrow, treatment.summary, experience.week.days,
    experience.week.sessions, experience.week.label, experience.week.legend,
    ...treatment.body.flatMap(block => block.text.split("\n"))]);
  assert.deepEqual(pageEditorSections(treatment.id).map(s => s.id), experienceGroups.map(group => group.id));
  const firstDay = treatment.body.length - experience.week.days.length;
  for (const [index, day] of experience.week.plan.entries()) {
    assert.equal(day.length, experience.week.sessions.length, experience.week.days[index]);
    assert.equal(treatment.body[firstDay + index].text, day.map(([name]) => name).join("\n"));
  }
  const edited = structuredClone(treatment);
  const originalDay = treatment.body[firstDay + 1].text;
  edited.body[firstDay + 1].text = originalDay.replace("Yoga", "Different session");
  assert.notEqual(edited.body[firstDay + 1].text, originalDay);
  const copy = buildPageCopy(treatment, edited);
  assert.equal(copy(originalDay), edited.body[firstDay + 1].text);
  assert.equal(copy("Yoga"), "Yoga", "A schedule edit must not rename a wellness topic");
  edited.body[firstDay + 1].text = originalDay.replace("Yoga", "  ");
  assert(validatePageStructure(treatment, edited).length, "A schedule cell cannot be blank");
  assert.equal(licensing.items[0].status, "active");
  assert.equal(licensing.items.length, 1);
  assert.equal(licensing.residence.certification, "FARR Level IV certification");
  const licensingSeed = pageSeeds.find(seed => seed.id === "page-licensing")!;
  const shortLicense = structuredClone(licensingSeed);
  shortLicense.body = shortLicense.body.slice(0, 8);
  shortLicense.body[7].text = "Client facility address";
  const restored = migrateCareContent(shortLicense, licensingSeed);
  assert.deepEqual(restored.body.slice(0, 8), shortLicense.body);
  assert.deepEqual(restored.body.slice(8), licensingSeed.body.slice(8));
  assert.deepEqual(migrateCareContent(restored, licensingSeed), restored);
  assert.doesNotMatch(JSON.stringify(licensing), /AHCA|in progress|legitscript|not certified|certification pending/i);
  assert.doesNotMatch(JSON.stringify(contentSeeds), /cocaine and crack|pending dcf|licensing work is in progress|licensing in progress|somatic bodywork|trauma informed yoga|en-suite/i);
  assert.equal(treatmentAreas.length, 2);
  assert.equal(navItems.find(item => item.to === "/what-we-treat")?.panel, "care");
  const categories = [
    { label: "Alcohol Addiction", to: "/what-we-treat/alcohol-treatment" },
    { label: "Drug Addiction", to: "/what-we-treat/drug-treatment" },
    { label: "Co-Occurring Mental Health", to: "/what-we-treat/co-occurring-conditions" },
  ];
  assert.deepEqual(navigationPanels.care.groups.flatMap(group => group.links), categories);
  assert.deepEqual(footerNav[0].links, categories);
  assert(navigationPanels.treatment.groups.some(group => group.links.some(item => item.to === detox.path)));
  assert.equal(new Set(careTopics.map(topicPath)).size, careTopics.length);
  assert.equal(new Set(careTopics.map(topic => topic.key)).size, careTopics.length);
  visit([guideIndex.label, guideIndex.intro, "Browse by substance"]);
  assert.equal(guideIndex.to, categories[1].to + "#substance-guides");
  assert.equal(substanceGuides.length, 10);
  for (const topic of careTopics) {
    visit({ menu: topic.menu, title: topic.title, summary: topic.summary, sections: topic.sections });
    const page = pageSeeds.find(seed => seed.path === topicPath(topic));
    assert(page && page.id === "page-topic-" + topic.key && page.body.length === 4);
    if ("related" in topic) {
      assert(substanceGuides.some(guide => topicPath(guide) === page.path));
      assert.equal(categoryForTopic(topic)?.to, categories[1].to);
      const related = relatedTopics(topic);
      assert(related.every(other => other && other.area === topic.area && other.key !== topic.key));
      assert.equal(new Set(related.map(topicPath)).size, 2);
    } else if (topic.area === "co-occurring-conditions") {
      assert.equal(categoryForTopic(topic)?.to, categories[2].to);
    } else {
      assert(footerNav[0].links.some(link => link.to === page.path && link.label === topic.title));
    }
    if (topic.area === "co-occurring-conditions") assert.match(topic.title, /substance use/);
  }
  for (const panel of Object.values(navigationPanels)) {
    for (const group of panel.groups) {
      visit(group.title);
      for (const link of group.links) {
        visit(link.label);
        assert(pageSeeds.some(seed => seed.path === link.to), "Missing destination " + link.to);
      }
    }
  }
  const gallerySources = Object.values(galleries).flatMap(gallery => gallery.photos.map(photo => photo.src));
  assert.equal(new Set(gallerySources).size, 18, "Each gallery photograph should be unique");
  assert.deepEqual(gallerySources.sort(), Object.values(photos).map(photo => photo.src).sort());
  for (const [place, gallery] of Object.entries(galleries)) {
    assert.equal(gallery.photos.length, 9);
    const seed = pageSeeds.find(page => page.path === "/gallery/" + place)!;
    const prior = { ...seed, title: place === "office" ? "Office photographs" : "Lodging photographs" };
    if (place === "office") prior.summary = prior.metaDescription = "Main office · Oldsmar";
    const migrated = migrateCareContent(prior, seed);
    assert.equal(migrated.title, gallery.title);
    assert.equal(migrated.summary, gallery.summary);
    const custom = { ...prior, title: "Client heading", summary: "Client summary", metaDescription: "Client meta" };
    assert.deepEqual(migrateCareContent(custom, seed), custom);
    // Stored gallery records predate the location labels and the park text.
    const saved = structuredClone(seed);
    saved.title = place === "office" ? "Facility gallery" : "Supportive lodging gallery";
    // The original five gallery slots predate the additional bedroom angle in the tour.
    const originalPhotos = place === "office" ? officePhotos :
      [photos.grounds, photos.bedroom, photos.breakfast, photos.recreation, photos.quiet];
    saved.body = saved.body.slice(0, 6);
    saved.body[0].text = "Custom admissions link";
    originalPhotos.forEach((photo, i) => { saved.body[i + 1].text = "Edited " + photo.caption; });
    const updated = migrateCareContent(saved, seed);
    assert.equal(updated.title, gallery.title);
    assert.equal(updated.body[0].text, saved.body[0].text);
    gallery.photos.forEach((photo, index) => {
      const expected = originalPhotos.some(p => p.src === photo.src) ? "Edited " + photo.caption : photo.caption;
      assert.equal(updated.body[index + 1].text, expected, "Caption must follow " + photo.src);
    });
    assert.deepEqual(updated.body.slice(10), seed.body.slice(10));
    assert.deepEqual(migrateCareContent(updated, seed), updated);
    assert.deepEqual(validatePageStructure(seed, updated), []);
    if (place === "lodging") {
      const withPark = structuredClone(saved);
      for (const [index, text] of ["Custom park name", "Custom park description"].entries()) {
        withPark.body.push({ ...seed.body[10 + index], text, slot: `${seed.id}:${6 + index}` });
      }
      const revised = migrateCareContent(withPark, seed);
      assert.deepEqual(revised.body.slice(0, 10), updated.body.slice(0, 10));
      assert.deepEqual(revised.body.slice(10, 12).map(block => block.text), ["Custom park name", "Custom park description"]);
      assert.deepEqual(revised.body.slice(12), seed.body.slice(12));
      const ninePhotos = { ...revised, body: revised.body.slice(0, 12) };
      assert.deepEqual(migrateCareContent(ninePhotos, seed), revised);
      assert.deepEqual(migrateCareContent(revised, seed), revised);
      assert.deepEqual(validatePageStructure(seed, revised), []);
    }
  }
  assert(footerNav.some(group => group.links.some(link => link.to === detox.path)));
  assert.doesNotMatch(JSON.stringify({ contentSeeds, navItems, footerNav, es }), retired);
  assert.match(careStatus.psychiatry, /Cecilia Williams.*psychiatric evaluations and ongoing psychiatric care/i);
  assert.doesNotMatch(JSON.stringify({ contentSeeds, es }), /does not list psychiatric services|no incluye servicios psiquiátricos/i);
  assert.doesNotMatch(JSON.stringify(support), /-10|\+10|Pivot Point/);
  for (const seed of pageSeeds.filter(page => page.id !== "page-additional-program")) {
    assert.deepEqual(validateContent(seed, true), [], seed.id + ": publishable");
    const sections = pageEditorSections(seed.id);
    assert.equal(sections[0]?.start, 0, seed.id);
    assert.equal(sections.at(-1)?.end, seed.body.length);
  }
  console.log("PASS: Spanish care copy and schema, service links, editable templates, historical updates, staff and service withdrawals.");
}
