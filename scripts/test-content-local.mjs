import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequestHandler } from "react-router";

// Use only this process and its own temporary files. Never submit test forms
// to a running server that could have a live database connection.
const base = "http://127.0.0.1:5182";
const dir = await mkdtemp(join(tmpdir(), "sbh-content-test-"));
const secret = () => randomBytes(32).toString("hex");
for (const name of Object.keys(process.env)) {
  if (name.startsWith("APPWRITE_")) delete process.env[name];
}
Object.assign(process.env, {
  NODE_ENV: "development",
  PUBLIC_ORIGIN: "https://www.swissbehavioralhealth.com",
  SESSION_SECRET: secret(),
  ADMIN_EMAIL: "qa-local@example.com",
  ADMIN_PASSWORD: secret(),
  CONTENT_DIR: dir,
  LEADS_DIR: dir,
});
try {
  await checkEditor();
} finally {
  await rm(dir, { recursive: true });
}

async function checkEditor() {
  const handler = createRequestHandler(await import("../build/server/index.js"), "development");
  let staffId;
  const pass = (message) => console.log("PASS", message);
  async function request(path, { cookie = "", body } = {}) {
    return handler(
      new Request(base + path, {
        method: body ? "POST" : "GET",
        redirect: "manual",
        headers: {
          ...(cookie ? { Cookie: cookie } : {}),
          ...(body ? { Origin: base } : {}),
        },
        ...(body
          ? {
              body: new URLSearchParams({
                ...(path.startsWith("/admin/content/") ? { staffId } : {}),
                ...body,
              }),
            }
          : {}),
      }),
      { cspNonce: secret(), securityApplied: true },
    );
  }
  const health = await (await request("/healthz")).json();
  assert.equal(health.provider, "file");
  assert.equal(health.appwrite.configured, false);
  const paths = [
    "/what-we-treat",
    "/what-we-treat/alcohol-treatment",
    "/what-we-treat/drug-treatment",
    "/what-we-treat/co-occurring-conditions",
    "/treatment/detox-coordination",
    "/verify-insurance",
    "/speak-with-admissions",
    "/support-beyond-treatment",
    "/",
    "/about",
    "/team",
    "/licensing",
    "/gallery/office",
    "/gallery/lodging",
    "/treatment",
    "/treatment-experience",
    "/treatment/php",
    "/treatment/iop",
    "/treatment/op",
    "/admissions",
    "/insurance",
    "/contact",
    "/faq",
    "/resources",
    "/privacy",
    "/terms",
  ];
  for (const path of paths) {
    assert.equal((await request(path)).status, 200, path);
  }
  pass(`All ${paths.length} selected public pages respond`);
  assert.equal((await request("/not-a-real-page")).status, 404);
  assert.equal((await request("/treatment/not-a-program")).status, 404);
  pass("Unknown page and program URLs return 404");
  assert.equal((await request("/admin/content")).status, 302);
  assert.equal((await request("/admin/content/page-team/preview")).status, 302);
  pass("Admin and draft previews require authentication");
  const login = await request("/admin/login", {
    body: {
      email: "qa-local@example.com",
      password: process.env.ADMIN_PASSWORD,
      redirectTo: "/admin/content",
    },
  });
  assert.equal(login.status, 302);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const newEditor = await (await request("/admin/content/new", { cookie })).text();
  staffId = newEditor.match(/name="staffId" value="([^"]+)"/)?.[1];
  assert.equal(staffId, "local-admin");
  const dashboard = await (await request("/admin/content", { cookie })).text();
  assert(!dashboard.includes("Before applying to LegitScript"));
  pass("Admin directory lists every contract page");
  const slug = `qa-editorial-${Date.now()}`,
    draft = {
      intent: "save",
      revision: "new",
      slug,
      title: "QA draft title",
      eyebrow: "QA journal",
      summary: "Synthetic QA test only.",
      metaDescription: "QA search description",
      seoTitle: "QA custom SEO title",
      body: JSON.stringify([
        { type: "paragraph", text: "QA draft body [Read more](https://example.com/clinical)" },
      ]),
      author: "QA editorial team",
      sources: "https://example.com/reference",
      category: "QA",
      reviewRequired: "on",
      reviewNotes: "QA review pending",
    };
  let response = await request("/admin/content/new", { cookie, body: draft });
  assert.equal(response.status, 302);
  const id = response.headers.get("location").split("/").at(-1).split("?")[0];
  async function row() {
    return JSON.parse(await readFile(join(dir, "content.json"), "utf8")).find((r) => r.id === id);
  }
  assert.equal((await request(`/resources/${slug}`)).status, 404);
  assert(!(await (await request("/resources")).text()).includes("QA draft title"));
  pass("Draft is private and absent from public listings");
  const preview = await request(`/admin/content/${id}/preview`, { cookie });
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("cache-control"), "no-store, private");
  pass("Saved draft preview is private and non-cacheable");
  let record = await row(),
    payload = {
      ...draft,
      revision: record.updatedAt,
      intent: "publish",
      confirmPublish: "on",
    };
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 400);
  pass("Review flag prevents unreviewed blog publication");
  delete payload.reviewRequired;
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 302);
  assert((await (await request(`/resources/${slug}`)).text()).includes("QA draft body"));
  assert((await (await request("/sitemap.xml")).text()).includes(slug));
  const seoHtml = await (await request(`/resources/${slug}`)).text();
  assert(seoHtml.includes("<title>QA custom SEO title</title>"));
  assert(seoHtml.includes('name="description" content="QA search description"'));
  assert(seoHtml.includes(`rel="canonical" href="https://www.swissbehavioralhealth.com/resources/${slug}"`));
  assert(seoHtml.includes('href="https://example.com/clinical"'));
  assert(seoHtml.includes("Sources &amp; further reading"));
  assert(seoHtml.includes('href="https://example.com/reference"'));
  assert(seoHtml.includes('"author":{"@type":"Person","name":"QA editorial team"}'));
  pass("Published SEO title, description, canonical URL, article author and content links render correctly");
  pass("Publishing adds article to public page, listings, and sitemap");
  record = await row();
  payload = {
    ...payload,
    intent: "save",
    revision: record.updatedAt,
    body: JSON.stringify([{ type: "paragraph", text: "QA updated unpublished body" }]),
  };
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 302);
  const html = await (await request(`/resources/${slug}`)).text();
  assert(html.includes("QA draft body"));
  assert(!html.includes("QA updated unpublished body"));
  pass("Draft changes preserve the last published version");
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 409);
  pass("Stale revisions are rejected");
  record = await row();
  payload = { ...payload, intent: "publish", revision: record.updatedAt };
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 302);
  assert((await (await request(`/resources/${slug}`)).text()).includes("QA updated unpublished body"));
  pass("Publishing an update changes public content");
  record = await row();
  payload = {
    ...payload,
    intent: "unpublish",
    confirmVisibility: "on",
    revision: record.updatedAt,
  };
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 302);
  assert.equal((await request(`/resources/${slug}`)).status, 404);
  assert(!(await (await request("/sitemap.xml")).text()).includes(slug));
  pass("Unpublishing removes the article and sitemap entry");
  record = await row();
  payload = { ...payload, intent: "archive", revision: record.updatedAt };
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 302);
  assert.equal((await row()).archived, true);
  record = await row();
  payload = { ...payload, intent: "restore", revision: record.updatedAt };
  assert.equal((await request(`/admin/content/${id}`, { cookie, body: payload })).status, 302);
  assert.equal((await row()).archived, false);
  pass("Archive and restore preserve content");
  assert.equal(
    (
      await request("/admin/content/new", {
        cookie,
        body: { ...draft, slug: "what-to-expect-when-you-call-admissions" },
      })
    ).status,
    409,
  );
  pass("Duplicate URL slugs are rejected");
  const teamEditor = await (await request("/admin/content/page-team", { cookie })).text();
  const encodedTeamBody = teamEditor.match(/name="body" value="([^"]*)"/)?.[1];
  assert(encodedTeamBody, "Designed page editor supplies existing section slots");
  const teamBlocks = JSON.parse(
    encodedTeamBody
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&"),
  );
  teamBlocks.find((block) => block.type === "paragraph").text += " QA team draft only";
  const founderRole = "Founder role for isolated preview";
  teamBlocks.find((block) => block.text === "Founder & CEO").text = founderRole;
  const founder = teamBlocks.find((block) => block.text.startsWith("Ali Mirza brings"));
  const extraParagraph = "A separate paragraph from the isolated biography test.";
  founder.text += "\n\n" + extraParagraph;
  const pageId = "page-team",
    pageBody = {
      intent: "save",
      revision: "seed",
      title: "QA team draft title",
      eyebrow: "OUR TEAM",
      summary: "QA draft intro.",
      metaDescription: "QA team description",
      body: JSON.stringify(teamBlocks),
      reviewRequired: "on",
      reviewNotes: "Synthetic test.",
    };
  assert.equal((await request(`/admin/content/${pageId}`, { cookie, body: pageBody })).status, 302);
  const teamPublic = await (await request("/team")).text();
  assert(!teamPublic.includes("QA team draft title"));
  assert(!(await (await request("/")).text()).includes(founderRole), "Draft roles stay out of the homepage");
  assert(teamPublic.includes("Cecilia Williams"));
  for (const id of ["cecilia-williams", "ali-mirza", "alaa-barhoom", "ashley-quigley"]) {
    assert(teamPublic.includes(`href="/team/${id}"`));
    assert.equal((await request("/team/" + id)).status, 200);
    const editor = await (await request("/admin/content/page-team?section=" + id, { cookie })).text();
    assert(editor.includes(`/team/${id}`));
    assert(editor.includes("Biography</label>"));
  }
  pass("Editing a seeded page preserves the public page until publication");
  const savedProfile = await request("/admin/content/page-team/preview?member=ali-mirza", { cookie });
  assert.equal(savedProfile.status, 200);
  assert.equal(savedProfile.headers.get("cache-control"), "no-store, private");
  assert((await savedProfile.text()).includes(`<p>${extraParagraph}</p>`));
  assert(!(await (await request("/team/ali-mirza")).text()).includes(extraParagraph));
  const seedRecord = JSON.parse(await readFile(join(dir, "content.json"), "utf8")).find((r) => r.id === pageId);
  assert.equal(
    (
      await request(`/admin/content/${pageId}`, {
        cookie,
        body: {
          ...pageBody,
          intent: "archive",
          confirmVisibility: "on",
          revision: seedRecord.updatedAt,
        },
      })
    ).status,
    400,
  );
  pass("Contract pages cannot be archived or removed");
  const publishProfile = {
    ...pageBody,
    revision: seedRecord.updatedAt,
    intent: "publish",
    confirmPublish: "on",
  };
  delete publishProfile.reviewRequired;
  assert.equal((await request("/admin/content/page-team", { cookie, body: publishProfile })).status, 302);
  const revisedProfile = await (await request("/team/ali-mirza")).text();
  assert(revisedProfile.includes(`<p>${extraParagraph}</p>`));
  assert(revisedProfile.includes(founderRole));
  const revisedHome = await (await request("/")).text();
  const founderCard = revisedHome.match(/<a\b[^>]*href="\/team\/ali-mirza"[^>]*>[\s\S]*?<\/a>/)?.[0];
  assert(founderCard?.includes(founderRole), "The public card receives the published staff role");
  assert(!revisedHome.includes(extraParagraph), "The full biography stays on its dedicated page");
  assert(revisedProfile.includes('src="/images/team/ali-mirza.webp"'));
  assert(!(await (await request("/team/ashley-quigley")).text()).includes(extraParagraph));
  pass("Team biographies preview privately and publish with independent paragraphs and portraits");
  const farrEditor = await (await request("/admin/content/page-licensing?section=farr", { cookie })).text();
  assert(farrEditor.includes("Certifying organization</label>"));
  assert(farrEditor.includes("Certification level</label>"));
  assert(farrEditor.includes("Certified residence and scope</label>"));
  assert(farrEditor.includes("section=farr#farr"));
  const farrPreview = await request("/admin/content/page-licensing/preview?section=farr", { cookie });
  assert.equal(farrPreview.status, 200);
  assert.match(await farrPreview.text(), /id="farr"[\s\S]*FARR Level IV certification[\s\S]*Safety Harbor/);
  pass("Licensing editor previews the FARR residence separately from the clinical license");
  const insurance = await request("/api/lead", {
    body: {
      kind: "insurance",
      name: "QA Local Insurance",
      phone: "2025550100",
      insurer: "QA Test Plan",
      consent: "on",
      source: "/verify-insurance",
      patientName: "QA Patient",
      patientDob: "1990-01-01",
      relationship: "self",
      insuranceConsent: "on",
    },
  });
  assert.equal(insurance.status, 201);
  const leadId = (await insurance.json()).id;
  const stored = JSON.parse(await readFile(join(dir, "leads.json"), "utf8")).find((l) => l.id === leadId);
  assert.equal(stored.kind, "insurance");
  assert.equal(stored.insurer, "QA Test Plan");
  pass("Insurance form endpoint still saves to the configured lead provider");

  // Publishing website copy must retain the designed sections, including old
  // documents without slot metadata (the editor attaches slots on first edit).
  const homeEditor = await (await request("/admin/content/page-home", { cookie })).text();
  function editorBody(editor) {
    const encoded = editor.match(/name="body" value="([^"]*)"/)?.[1];
    assert(encoded);
    return JSON.parse(
      encoded
        .replace(/&quot;/g, '"')
        .replace(/&#x27;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&"),
    );
  }
  const homeBlocks = editorBody(homeEditor);
  const detox = homeBlocks.find((block) => block.text === "Detox Coordination");
  assert(detox);
  detox.text += " QA published body marker";
  const homePayload = {
    intent: "save",
    revision: "seed",
    title: "Small by Design. Personal by Nature. QA title",
    eyebrow: "",
    summary: "QA introduction marker",
    metaDescription: "QA homepage",
    body: JSON.stringify(homeBlocks),
  };
  assert.equal((await request("/admin/content/page-home", { cookie, body: homePayload })).status, 302);
  assert(!(await (await request("/")).text()).includes("QA published body marker"));
  const homePreview = await (await request("/admin/content/page-home/preview", { cookie })).text();
  assert(homePreview.includes("QA published body marker"));
  assert(/class="[^"]*\bpractice-facts\b/.test(homePreview));
  assert.equal(
    (homePreview.match(/<main [^>]*class="home-page"[\s\S]*?<\/main>/)?.[0].match(/<section\b/g) || []).length,
    7,
  );
  let homeRow = JSON.parse(await readFile(join(dir, "content.json"), "utf8")).find(
    (row) => row.id === "page-home",
  );
  assert.equal(
    (
      await request("/admin/content/page-home", {
        cookie,
        body: {
          ...homePayload,
          revision: homeRow.updatedAt,
          intent: "publish",
          confirmPublish: "on",
        },
      })
    ).status,
    302,
  );
  const publishedHome = await (await request("/")).text();
  for (const marker of [
    "QA published body marker",
    "QA introduction marker",
    "Personal by Nature. QA title",
    'id="highlights"',
    'id="programs"',
    'id="approach"',
    'id="settings"',
    'id="clinical-team"',
    'id="admissions"',
  ])
    assert(publishedHome.includes(marker), marker);
  homeRow = JSON.parse(await readFile(join(dir, "content.json"), "utf8")).find((row) => row.id === "page-home");
  [homeBlocks[0], homeBlocks[1]] = [homeBlocks[1], homeBlocks[0]];
  assert.equal(
    (
      await request("/admin/content/page-home", {
        cookie,
        body: {
          ...homePayload,
          revision: homeRow.updatedAt,
          body: JSON.stringify(homeBlocks),
          intent: "publish",
          confirmPublish: "on",
        },
      })
    ).status,
    400,
  );
  pass(
    "Home drafts and publication preserve the design and copy. The server rejects same-type section reordering.",
  );

  const experienceId = "page-treatment-experience";
  const workspace = "/admin/content/" + experienceId;
  const original = await (await request(workspace, { cookie })).text();
  const groups = editorBody(original);
  const tuesday = groups.at(-4);
  assert.match(tuesday.text, /\nYoga\n/);
  const entry = {
    intent: "save",
    title: "QA treatment experience",
    summary: "QA introduction",
    eyebrow: "Treatment experience",
    metaDescription: "QA description",
    revision: "seed",
  };
  const submit = (extra = {}) => request(workspace, {
    cookie, body: { ...entry, body: JSON.stringify(groups), ...extra },
  });
  const initial = tuesday.text;
  tuesday.text = initial.replace("Yoga", "");
  assert.equal((await submit()).status, 400, "Reject an empty session");
  tuesday.text = initial.replace("Yoga", "QA Tuesday session");
  assert.equal((await submit()).status, 302, "Save a sample week draft");
  const view = async (url) => (await request(url, { cookie })).text();
  const samplePreview = await view(workspace + "/preview?section=week");
  assert(samplePreview.includes("QA Tuesday session"));
  assert(!(await view("/treatment-experience")).includes("QA Tuesday session"));
  const saved = JSON.parse(await readFile(join(dir, "content.json"), "utf8")).find(row => row.id === experienceId);
  assert.equal((await submit({ revision: saved.updatedAt, intent: "publish", confirmPublish: "on" })).status, 302);
  const experiencePage = await view("/treatment-experience");
  assert.match(experiencePage, /<td[^>]*>[\s\S]*?QA Tuesday session<\/td>/);
  assert.match(experiencePage, /<h4[^>]*>Yoga<\/h4>/);
  assert.equal((experiencePage.match(/<td\b/g) || []).length, 30);
  pass("The editable sample week keeps 30 entries, prevents blank sessions and preserves independent topic names.");
}
