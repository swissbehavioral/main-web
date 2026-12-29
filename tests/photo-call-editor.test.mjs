import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { createServer } from "vite";

test("the call guide and photo editors identify the same steps and images as the public pages", async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, watch: null, ws: false }, appType: "custom" });
  try {
    const { ContentEditor } = await vite.ssrLoadModule("/app/components/content-editor.tsx");
    const { pageSeeds } = await vite.ssrLoadModule("/app/data/content-seeds.ts");
    const { callSectionLabel, pageEditorSections, savedPreviewAnchor } = await vite.ssrLoadModule("/app/lib/page-editor-sections.ts");
    const { galleries } = await vite.ssrLoadModule("/app/data/utility-pages.ts");
    const { admissions } = await vite.ssrLoadModule("/app/data/site.ts");
    const homeSections = pageEditorSections("page-home");
    assert.deepEqual(homeSections.map(s => s.id), ["highlights","programs","approach","settings","clinical-team","admissions"]);
    assert(!homeSections.some(section => section.label === callSectionLabel));
    const stepId = homeSections.at(-1).id;
    assert.equal(savedPreviewAnchor("page-home", stepId), "admissions");
    assert.equal(savedPreviewAnchor("page-home", null), undefined);
    assert.equal(savedPreviewAnchor("page-home", "0"), undefined);
    assert.equal(savedPreviewAnchor("page-team", stepId), undefined);
    function render(id, label) {
      const draft = structuredClone(pageSeeds.find(seed => seed.id === id));
      const section = pageEditorSections(id).find(section => section.label === label);
      assert(section, id + " " + label);
      // Edited wording must never change the photograph assigned to a field.
      draft.body[section.start].text = "Custom introduction or description";
      const record = { id, kind: "page", draft, path: draft.path, published: null, archived: false, updatedAt: "test" };
      const element = createElement(ContentEditor, { record, staffId: "test" });
      const path = "/admin/content/" + id;
      const router = createMemoryRouter([{ path, element }], { initialEntries: [path + "?section=" + section.id] });
      try {
        const html = renderToStaticMarkup(createElement(RouterProvider, { router }));
        assert(html.includes("Custom introduction or description</textarea>"));
        return html;
      } finally {
        router.dispose();
      }
    }
    for (const section of homeSections) {
      const html = render("page-home", section.label);
      assert(html.includes("page-home/preview?section=" + section.id + "#" + section.id));
    }
    {
      const html = render("page-admissions", callSectionLabel);
      assert(html.includes('class="cms-step-pairs"'));
      for (const { number } of admissions.steps) {
        assert(html.includes("Step " + number + " · Title</label>"));
        assert(html.includes("Step " + number + " · Details</label>"));
      }
    }
    for (const [location, gallery] of Object.entries(galleries)) {
      const html = render("page-gallery-" + location, "Photo descriptions");
      const photos = [...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(match => match[1]);
      assert.deepEqual(photos, gallery.photos.map(photo => photo.src));
      gallery.photos.forEach((photo, index) => {
        assert(html.includes("Photo " + (index + 1) + " · Alternative text</label>"));
        assert(html.includes(photo.srcSet));
      });
    }
    const park = render("page-gallery-lodging", "Nearby park");
    assert.match(park, /Park name<\/label>/);
    assert.match(park, /Park description<\/label>/);
    assert.doesNotMatch(park, /Photo \d+ · Alternative text/);
    assert(!pageEditorSections("page-gallery-office").some(s => s.id === "park"));
  } finally {
    await vite.close();
  }
});
