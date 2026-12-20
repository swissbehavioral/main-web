import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LocaleProvider } from "../app/components/locale";
import FaqPage from "../app/components/original-pages/faq";
import { careOverview, careStatus, detox, treatmentAreas, support } from "../app/data/care";
import { careTopics, guideIndex, relatedTopics, substanceGuides, topicPath, topicsFor } from "../app/data/care-topics";
import { navigationPanels } from "../app/data/navigation";
import { galleries } from "../app/data/utility-pages";
import { careMigration } from "../app/data/care-migration";
import { scopeRevisions } from "../app/data/scope-revisions";
import { contentSeeds, pageSeeds } from "../app/data/content-seeds";
import { allFaqs } from "../app/data/faqs";
import { footerNav, navItems } from "../app/data/site";
import { migrateCareContent } from "../app/lib/care-migration";
import { validateContent, type ContentDocument } from "../app/lib/content.types";
import { normalizeTranslationKey, translateText } from "../app/lib/locale";
import { validatePageStructure } from "../app/lib/page-copy";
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
  for (const [id, spec] of Object.entries(careMigration)) {
    const seed = pageSeeds.find(x => x.id === id)!;
    const old = structuredClone(spec.before) as unknown as ContentDocument;
    const migrated = migrateCareContent(old, seed);
    assert.deepEqual(migrated.body, seed.body, id + ": stock upgrade");
    assert.deepEqual(validatePageStructure(seed, migrated), []);
    assert.deepEqual(migrateCareContent(migrated, seed), migrated, id + ": repeat migration");
    // These slots belonged exclusively to the two former staff members.
    const removed = ({ "page-home": [48, 54], "page-about": [18, 24], "page-team": [18, 26] } as Record<string, number[]>)[id];
    for (let i = 0; i < old.body.length; i++) {
      const edited = structuredClone(old);
      edited.body[i].text = "Client edit " + i;
      const next = migrateCareContent(edited, seed);
      const retained = next.body.some(block => block.text === "Client edit " + i);
      assert.equal(retained, !(removed && i >= removed[0] && i < removed[1]), id + ": legacy slot " + i);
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
    old.body[0].text = "Historical edit";
    const next = migrateCareContent(old, pageSeeds.find(x => x.id === id));
    assert(next.body.some(block => block.text === "Historical edit"));
    assert.equal(next.body.length, pageSeeds.find(x => x.id === id)!.body.length);
  }

  // Reconstruct the immediate previous layout. Put a sentinel in every retired
  // slot, including the two withdrawn mental health fields on the homepage.
  for (const [id, change] of Object.entries(scopeRevisions)) {
    const seed = contentSeeds.find(page => page.id === id)!;
    const previous = { ...structuredClone(seed), ...change.fields };
    const sources = change.sources ?? seed.body.map((_, index) => index);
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
      changed.body[index].text = "Client change";
      assert.equal(migrateCareContent(changed, seed).body[target].text, "Client change", id + ": preserve " + index);
    }
  }
}

export function checkCareContent() {
  checkFaq();
  checkRevisions();
  const visit = (value: unknown, key = "") => {
    if (typeof value === "string" && !["slug", "path"].includes(key))
      assert((es as Record<string, string>)[normalizeTranslationKey(value)], "Spanish care text missing: " + value);
    else if (value && typeof value === "object")
      Object.entries(value).forEach(([k, v]) => visit(v, k));
  };
  visit({ careOverview, careStatus, treatmentAreas, support, detox });
  assert.equal(treatmentAreas.length, 2);
  assert.equal(navItems.find(item => item.to === "/what-we-treat")?.panel, "care");
  assert.deepEqual(navigationPanels.care.groups.map(group => group.title),
    ["Substance Use", "Co-Occurring Mental Health & Substance Use"]);
  assert(navigationPanels.treatment.groups.some(group => group.links.some(item => item.to === detox.path)));
  assert.equal(new Set(careTopics.map(topicPath)).size, careTopics.length);
  assert.equal(new Set(careTopics.map(topic => topic.key)).size, careTopics.length);
  visit([guideIndex.label, guideIndex.intro, "Browse by substance"]);
  assert(footerNav[0].links.some(link => link.to === guideIndex.to && link.label === guideIndex.label));
  assert(pageSeeds.some(page => page.path === guideIndex.to.split("#")[0]));
  for (const area of treatmentAreas) {
    const group = navigationPanels.care.groups.find(group => group.to === "/what-we-treat/" + area.slug);
    assert.deepEqual(group?.links.filter(link => !link.guide).map(link => link.to), topicsFor(area.slug).map(topicPath));
    assert.deepEqual(group?.links.filter(link => link.guide).map(link => link.to),
      area.slug === "substance-use" ? substanceGuides.map(topicPath) : []);
  }
  for (const topic of careTopics) {
    visit({ menu: topic.menu, title: topic.title, summary: topic.summary, sections: topic.sections });
    const page = pageSeeds.find(seed => seed.path === topicPath(topic));
    assert(page && page.id === "page-topic-" + topic.key && page.body.length === 4);
    if ("related" in topic) {
      assert(substanceGuides.some(guide => topicPath(guide) === page.path));
      const related = relatedTopics(topic);
      assert(related.every(other => other && other.area === topic.area && other.key !== topic.key));
      assert.equal(new Set(related.map(topicPath)).size, 2);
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
  for (const [place, gallery] of Object.entries(galleries)) {
    const seed = pageSeeds.find(page => page.path === "/gallery/" + place)!;
    const prior = { ...seed, title: place === "office" ? "Office photographs" : "Lodging photographs" };
    if (place === "office") prior.summary = prior.metaDescription = "Main office · Oldsmar";
    const migrated = migrateCareContent(prior, seed);
    assert.equal(migrated.title, gallery.title);
    assert.equal(migrated.summary, gallery.summary);
    const custom = { ...prior, title: "Client heading", summary: "Client summary", metaDescription: "Client meta" };
    assert.deepEqual(migrateCareContent(custom, seed), custom);
  }
  assert(footerNav.some(group => group.links.some(link => link.to === detox.path)));
  assert.doesNotMatch(JSON.stringify({ contentSeeds, navItems, footerNav, es }), retired);
  assert.match(careStatus.psychiatry, /ask Admissions whether/i);
  assert.doesNotMatch(JSON.stringify(support), /-10|\+10|Pivot Point/);
  for (const seed of pageSeeds.filter(page => page.id !== "page-additional-program")) {
    assert.deepEqual(validateContent(seed, true), [], seed.id + ": publishable");
    const sections = pageEditorSections(seed.id);
    assert.equal(sections[0]?.start, 0, seed.id);
    assert.equal(sections.at(-1)?.end, seed.body.length);
  }
  console.log("PASS: Spanish care copy and schema, service links, editable templates, historical updates, staff and service withdrawals.");
}
