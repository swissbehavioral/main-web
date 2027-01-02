// Local DOM and hydration checks. Run npm ci --prefix tests/ui once. No external services.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { JSDOM } from "jsdom";

const path = "/licensing?source=nav&lang=es";
const { window: w } = new JSDOM(
  '<!doctype html><html lang="es"><head><title>SBH</title></head><body><div id="root"></div></body></html>',
  { url: "https://example.test" + path + "#licensing-status", pretendToBeVisual: true },
);
for (const name of [
  "window",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLButtonElement",
  "NodeFilter",
  "CustomEvent",
  "DocumentFragment",
  "SVGElement",
  "HTMLSelectElement",
  "HTMLDialogElement",
  "Event",
  "EventTarget",
  "KeyboardEvent",
  "MouseEvent",
  "Node",
  "Element",
  "MutationObserver",
  "navigator",
  "location",
  "history",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
]) {
  Object.defineProperty(globalThis, name, { value: w[name], configurable: true, writable: true });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
w.matchMedia = (query) => Object.assign(new w.EventTarget(), { matches: false, media: query });
w.HTMLElement.prototype.scrollIntoView = () => {};
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
w.HTMLDialogElement.prototype.close = function () {
  this.open = false;
  this.dispatchEvent(new w.Event("close"));
};
w.ResizeObserver = globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const vite = await createServer({
  configFile: false,
  appType: "custom",
  envDir: false,
  server: { middlewareMode: true, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const { createElement: h, act } = await import("react");
const { renderToString } = await import("react-dom/server");
const { hydrateRoot, createRoot } = await import("react-dom/client");
const { MemoryRouter } = await import("react-router");
const { fireEvent } = await import("@testing-library/dom");
const component = (name) => vite.ssrLoadModule("/app/components/" + name + ".tsx");
const el = document.getElementById("root");
const one = (selector, scope = el) => {
  const result = scope.querySelector(selector);
  assert(result, "Element missing: " + selector);
  return result;
};
const all = (selector, scope = el) => Array.from(scope.querySelectorAll(selector));
const click = async (target) =>
  act(async () => {
    fireEvent.click(typeof target === "string" ? one(target) : target);
  });
const key = async (target, key) =>
  act(async () => {
    fireEvent.keyDown(target, { key });
  });
const hydrationErrors = [];
let root;
try {
  const { LocaleProvider } = await component("locale");
  const { SiteHeader } = await component("site-header");
  const { localeData } = await vite.ssrLoadModule("/app/lib/locale.server.ts");
  const language = (lang) => localeData(new Request("https://example.test/licensing?lang=" + lang));
  const route = (entry, data, content) =>
    h(MemoryRouter, { initialEntries: [entry] }, h(LocaleProvider, data, content));

  for (const [lang, target] of [
    ["es", "en"],
    ["en", "es"],
  ]) {
    const entry = path.replace("lang=es", "lang=" + lang);
    const data = await language(lang);
    const header = (hash) => route(entry + hash, data, h(SiteHeader));
    const dest = "/licensing?source=nav&lang=" + target;
    const verify = (fragment) => {
      const anchors = all("header a[hreflang]");
      assert.equal(anchors.length, 2);
      for (const link of anchors) {
        assert.equal(link.getAttribute("href"), dest + fragment);
        assert.equal(link.hreflang, target);
        assert.equal(link.lang, target);
        assert.equal(link.textContent.trim(), target === "en" ? "English" : "Español");
      }
    };
    // The mobile summary and real destination work even before hydration.
    history.replaceState(null, "", entry + "#licensing-status");
    el.innerHTML = renderToString(header(""));
    verify("");
    const menu = one("details.phone-menu"),
      trigger = one("summary", menu);
    trigger.click();
    assert(menu.open);
    assert.equal(one("a[hreflang]", menu).getAttribute("href"), dest);
    await act(async () => {
      root = hydrateRoot(el, header("#licensing-status"), {
        onRecoverableError: (error) => hydrationErrors.push(error.message),
      });
    });
    assert(menu.open, "An early tap should survive hydration");
    const drawer = one("dialog.mobile-drawer", menu);
    assert(drawer.open);
    assert.equal(drawer.getAttribute("aria-label"), lang === "es" ? "Menú" : "Menu");
    verify("#licensing-status");
    await key(trigger, "Escape");
    assert(!menu.open);
    assert.equal(document.activeElement, trigger);
    assert(!drawer.open);
    const openMenu = async () => {
      await click(trigger);
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)); });
      assert(menu.open && drawer.open);
    };
    await openMenu();
    const about = one('details[data-panel="about"]', drawer);
    await click(one("summary", about));
    assert(about.open);
    await click(one(".drawer-back", about));
    assert(!about.open && drawer.open);
    assert.equal(document.activeElement, one("summary", about));
    await click(one("summary", about));
    await click(one(".drawer-close", drawer));
    assert(!menu.open && !drawer.open);
    await openMenu();
    assert(!one(".mobile-nav-list", drawer).querySelector("details[open]"));
    let chatOpened = false;
    w.addEventListener("sbh:open-chat", () => { chatOpened = true; }, { once: true });
    await click(one(".menu-chat", drawer));
    assert(chatOpened && !menu.open && !drawer.open);
    await act(async () => {
      history.replaceState(null, "", entry + "#location-heading");
      w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    });
    verify("#location-heading");
    const first = one("button.nav-disclosure");
    await click(first);
    assert.equal(first.getAttribute("aria-expanded"), "true");
    const panel = one(".navigation-dropdown");
    const pages = all("a", panel).map(link => link.pathname);
    assert.deepEqual(pages, [
      "/what-we-treat/alcohol-treatment",
      "/what-we-treat/drug-treatment",
      "/what-we-treat/co-occurring-conditions",
    ]);
    assert.deepEqual(all(".menu-columns a", one(".mobile-nav-list details")).map(a => a.pathname), pages);
    assert.equal(new Set(pages).size, pages.length);
    assert.deepEqual(all("a",panel).map(link => link.textContent.trim()), lang === "es"
      ? ["Adicción al alcohol", "Adicción a las drogas", "Salud mental y adicciones"]
      : ["Alcohol Addiction", "Drug Addiction", "Co-Occurring Mental Health"]);
    assert(!menu.querySelector(".guide-disclosure"));
    if (lang === "es") assert(all("a", panel).every((a) => a.search.includes("lang=es")));
    // Crossing an adjacent trigger en route to the menu should keep the
    // intended links open. Pausing on the trigger should switch it.
    const point = async (target) => act(async () => {
      const event = new w.MouseEvent("pointerover", { bubbles: true });
      Object.defineProperty(event, "pointerType", { value: "mouse" });
      fireEvent(target, event);
    });
    const pause = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 205)); });
    const second = one("#nav-trigger-treatment");
    await point(second);
    await point(one(".menu-column:last-child a", panel));
    await pause();
    assert.equal(first.getAttribute("aria-expanded"), "true");
    await point(second);
    await pause();
    assert.equal(second.getAttribute("aria-expanded"), "true");
    await key(second, "Escape");
    await click(first);
    await key(one(".navigation-dropdown"), "Escape");
    assert.equal(document.activeElement, first);
    assert.equal(first.getAttribute("aria-expanded"), "false");
    await click("#nav-trigger-about");
    for (const nav of [one("#navigation-panel-about"), menu]) {
      const links = all('a[href^="/gallery/"]', nav);
      assert.deepEqual(links.map(a => a.pathname), ["/gallery/office", "/gallery/lodging"]);
      assert.deepEqual(links.map(a => a.textContent.trim()), lang === "es"
        ? ["Centro de Oldsmar", "Alojamiento en Safety Harbor"]
        : ["Oldsmar Facility", "Safety Harbor Lodging"]);
      if (lang === "es") assert(links.every(a => new URL(a.href).searchParams.get("lang") === "es"));
    }
    await openMenu();
    await click(one("summary", about));
    await click(one('a[href^="/licensing"]', about));
    assert(!menu.open && !drawer.open, "A link to the current page still closes the drawer");
    await openMenu();
    await click(one('a[href^="/resources"]', drawer));
    assert(!menu.open && !drawer.open, "Direct links close the drawer");
    await act(async () => root.unmount());
    root = null;
  }
  assert.deepEqual(hydrationErrors, []);
  console.log(
    "PASS: English and Spanish desktop links, immediate mobile interaction, hydration, preserved query and fragment, keyboard dismissal and focus.",
  );

  const { default: Faq } = await component("original-pages/faq");
  const es = await language("es");
  const en = await language("en");
  root = createRoot(el);
  const render = async (entry, data, node) => act(async () => root.render(route(entry, data, node)));
  const { default: TeamPage } = await component("original-pages/team");
  const { StaffProfile } = await component("staff-profile");
  const { team } = await vite.ssrLoadModule("/app/data/team.ts");
  const { revalidateTeamDirectory } = await vite.ssrLoadModule("/app/lib/team-directory.ts");
  const shouldReload = (from, to, formMethod, defaultShouldRevalidate = true) =>
    revalidateTeamDirectory({
      currentUrl: new URL(from, "https://example.test"),
      nextUrl: new URL(to, "https://example.test"),
      formMethod, defaultShouldRevalidate,
    });
  assert.equal(shouldReload("/team", "/team?view=list&group=clinical"), false);
  assert.equal(shouldReload("/team?group=organization&lang=es", "/team?lang=es"), false);
  assert.equal(shouldReload("/team?lang=en", "/team?lang=es&view=list"), true);
  assert.equal(shouldReload("/team", "/team?view=list", "POST"), true);
  assert.equal(shouldReload("/team", "/team?other=value"), true);
  assert.equal(shouldReload("/about", "/team?view=list"), true);
  assert.equal(shouldReload("/admin", "/admin?view=list"), true);
  assert.equal(shouldReload("/team", "/about", undefined, false), false);
  for (const data of [en, es]) {
    const entry = "/team?source=directory&lang=" + data.locale;
    const spanish = data.locale === "es";
    const staff = () => all("#team-results section:not([hidden]) a").map(a => a.pathname);
    const clinical = ["/team/brian-gadbois", "/team/kelly-caleb", "/team/cecilia-williams"];
    const leadership = ["/team/ali-mirza", "/team/alaa-barhoom", "/team/ashley-quigley"];
    const html = renderToString(route(entry, data, h(TeamPage)));
    for (const href of [...clinical, ...leadership])
      assert(html.includes('href="' + href + (spanish ? "?lang=es" : "") + '"'), "Profile missing before hydration");
    await render(entry, data, h(TeamPage));
    assert.deepEqual(staff(), [...clinical, ...leadership]);
    assert.equal(one("#team-results").dataset.view, "portraits");
    assert.equal(one("#alaa-barhoom img").getAttribute("src"), "/images/team/alaa-barhoom.webp");
    assert.equal(one("#alaa-barhoom .people-role").textContent,
      spanish ? "Administradora y facilitadora de grupos" : "Administrator and Group Facilitator");
    assert.equal(all("#team-results .people-initials").length, 0);
    assert.equal(one(".directory-jump").hash, "#care-roles");
    assert.equal(all("#care-roles dt").length, 5);
    const groups = all(".directory-filters button");
    const views = all(".directory-views button");
    const select = one(".directory-select select");
    assert.equal(select.getAttribute("aria-label"), spanish ? "Filtrar por equipo" : "Filter by team");
    assert.deepEqual(views.map(b => b.getAttribute("aria-label")), spanish ? ["Retratos", "Lista"] : ["Portraits", "List"]);
    await click(groups[1]);
    assert.deepEqual(staff(), clinical);
    assert.equal(select.value, "clinical");
    await click(views[1]);
    assert.equal(one("#team-results").dataset.view, "list");
    assert.deepEqual(staff(), clinical);
    await act(async () => fireEvent.change(select, { target: { value: "organization" } }));
    assert.deepEqual(staff(), leadership);
    const profile = new URL(one("#alaa-barhoom a").href);
    assert.equal(profile.searchParams.get("group"), "organization");
    assert.equal(profile.searchParams.get("view"), "list");
    assert.equal(profile.searchParams.has("source"), false);
    assert.equal(profile.searchParams.get("lang"), spanish ? "es" : null);
    assert.equal(one('.directory-filters [aria-pressed="true"]'), groups[2]);
    assert.match(one(".directory-index [role=status]").textContent, spanish ? /Dirección y administración \(3\)/ : /Leadership & administration \(3\)/);
    await click(groups[0]);
    await click(views[0]);
    assert.equal(select.value, "all");
    assert.equal(one('.directory-views [aria-pressed="true"]'), views[0]);
    assert.deepEqual(staff(), [...clinical, ...leadership]);
    const member = team.members.find(member => member.id === "alaa-barhoom");
    const detail = route(profile.pathname + profile.search, data, h(StaffProfile, { member }));
    const doc = new JSDOM(renderToString(detail)).window.document;
    assert(doc.querySelector("main").textContent.includes(
      spanish ? "Administradora y facilitadora de grupos" : "Administrator and Group Facilitator"));
    const back = new URL(doc.querySelector(".portrait-actions .read-link").getAttribute("href"), profile);
    assert.equal(back.pathname, "/team");
    assert.equal(back.search, profile.search);
    assert.equal(back.hash, "#alaa-barhoom");
    await act(async () => root.render(null));
  }
  console.log("PASS: team profiles render on the server, and both view controls and team filters stay in sync in English and Spanish.");

  const { FounderFilm } = await component("founder-film");
  const media = w.HTMLMediaElement.prototype;
  const originals = { play: media.play, pause: media.pause, match: w.matchMedia };
  const calls = [];
  let idle;
  try {
    w.requestIdleCallback = (fn) => { idle = fn; return 1; };
    w.cancelIdleCallback = () => { idle = null; };
    media.play = async function () {
      calls.push([this.muted, this.currentTime]);
      Object.defineProperty(this, "paused", { value: false, configurable: true });
      this.dispatchEvent(new w.Event("loadstart"));
      this.dispatchEvent(new w.Event("play"));
    };
    media.pause = function () {
      Object.defineProperty(this, "paused", { value: true, configurable: true });
      this.dispatchEvent(new w.Event("pause"));
    };
    await render("/?lang=es", es, h(FounderFilm));
    const video = one(".opening-film video");
    assert.equal(video.getAttribute("src"), null);
    assert.equal(video.querySelector("track"), null);
    assert.equal(video.preload, "none");
    await act(async () => idle());
    assert.deepEqual(calls, [[true, 0]]);
    assert.equal(video.getAttribute("src"), "/videos/sbh-welcome.mp4");
    assert.equal(one("track").srclang, "es");
    assert.equal(one(".film-listen").textContent, "Ver con sonido");
    assert(one(".film-toggle").getAttribute("aria-label").includes(one(".film-toggle").textContent.trim()));
    video.currentTime = 19;
    await click(".film-toggle");
    document.dispatchEvent(new w.Event("visibilitychange"));
    assert(video.paused);
    await click(".film-listen");
    assert.deepEqual(calls, [[true, 0], [false, 0]]);
    assert(!video.controls && !video.muted);
    assert.match(video.getAttribute("controlslist"), /nodownload/);
    assert(video.hasAttribute("disablepictureinpicture") && video.hasAttribute("disableremoteplayback"));
    assert.equal(all(".film-listen").length, 0);
    video.currentTime = 14;
    video.dispatchEvent(new w.Event("timeupdate"));
    await click(".film-volume");
    assert(video.muted && !video.paused);
    assert.equal(one(".film-volume").getAttribute("aria-label"), "Activar el sonido");
    await click(".film-toggle");
    await click(".film-volume");
    assert(!video.muted && video.paused);
    await click(".film-toggle");
    assert.deepEqual(calls.at(-1), [false, 14]);
    assert.equal(one(".film-progress").value, 14);
    assert(!video.controls);
    await act(async () => {
      Object.defineProperty(video, "ended", { value: true, configurable: true });
      video.dispatchEvent(new w.Event("ended"));
    });
    assert.match(one(".film-toggle").getAttribute("aria-label"), /Volver a ver/);
    await click(".film-toggle");
    assert.deepEqual(calls.at(-1), [false, 0]);
    assert(!video.controls);
    await act(async () => root.render(null));
    assert.equal(idle, null);
    w.matchMedia = (query) => Object.assign(originals.match(query), { matches: true });
    await render("/", en, h(FounderFilm));
    await act(async () => idle());
    assert.equal(one("video").getAttribute("src"), null, "Respect reduced motion");
    await click(".film-listen");
    assert.equal(one("video").getAttribute("src"), "/videos/sbh-welcome-640.mp4");
    assert.equal(one("video").muted, false);
    assert.equal(calls.length, 5);
    await act(async () => root.render(null));
    console.log("PASS: deferred muted film, Spanish track, manual pause, sound restart, reduced motion and small-screen source.");
  } finally {
    Object.assign(media, { play: originals.play, pause: originals.pause });
    w.matchMedia = originals.match;
    delete w.requestIdleCallback;
    delete w.cancelIdleCallback;
  }

  // The document test environment has no media service to stop on unmount.
  media.pause = () => {};
  const { default: Home } = await component("original-pages/home");
  const { SiteFooter } = await component("site-footer");
  for (const [entry, data] of [["/", en], ["/?lang=es", es]]) {
    await render(entry, data, h("div", { key: entry }, h(SiteHeader), h(Home), h(SiteFooter)));
    assert(!el.querySelector(".site-notice"));
    assert.equal(one(".mobile-menu-actions a[href^='tel:']").getAttribute("href"), "tel:+16562323504");
    assert.match(one(".footer-origin p").textContent, data.locale === "es"
      ? /con licencia del DCF de Florida/
      : /Florida DCF-licensed substance use treatment provider/);
    assert.equal(one('.footer-paths a[href^="/licensing"]').pathname, "/licensing");
    assert.equal(one(".home-page > .opening-layout:first-child > section:first-child").getAttribute("aria-labelledby"), "hero-heading");
    assert.deepEqual(all(".opening-layout > section, .home-page > section").map(section => section.id || section.className), [
      "opening", "highlights", "programs", "approach", "settings", "clinical-team", "admissions",
    ]);
    assert.equal(one(".opening-layout > #highlights:last-child").parentElement.nextElementSibling.id, "programs");
    assert.equal(all("#care-facts dt").length, 4);
    const controls = all(".highlight-list button");
    assert.equal(controls.length, 2);
    assert(controls.every(button => button.getAttribute("aria-controls") === "care-facts"));
    const park = one("#settings .park-name");
    assert.equal(park.pathname, "/gallery/lodging");
    assert.equal(park.hash, "#park");
    if (data.locale === "es") assert.equal(park.search, "?lang=es");
    assert.equal(one("#admissions").nextElementSibling.className, "home-cookie-slot");
    assert.equal(all(".opening .home-label").length, 0);
    assert.deepEqual(all("#programs a").map(a => a.pathname), [
      "/treatment/detox-coordination", "/treatment/php", "/treatment/iop", "/treatment/op",
    ]);
    const experienceLinks = all("#approach a");
    assert.deepEqual(experienceLinks.map(link => link.hash), [
      "#clinical", "#wellness", "#family", "#life-beyond-addiction", "#week",
    ]);
    assert(experienceLinks.every(link => link.pathname === "/treatment-experience"));
    if (data.locale === "es") assert(experienceLinks.every(link => link.search === "?lang=es"));
    const choices = all(".setting-choices button");
    assert.equal(choices.length, 5);
    const current = () => one('#setting-view [aria-pressed="true"] img');
    assert.equal(all("#setting-view img").length, 5);
    assert.equal(new Set(choices.map(choice => one("img", choice).src)).size, 5);
    assert(choices.every(choice => one("img", choice).getAttribute("loading") === "lazy"));
    const start = current().getAttribute("src");
    const selected = () => all('.setting-choices button[aria-pressed="true"]');
    assert.deepEqual(selected(), [choices[0]]);
    assert.equal(new Set(choices.map(c => c.getAttribute("aria-label"))).size, 5);
    for (const choice of [...choices.slice(1), choices[0]]) {
      await click(choice);
      assert.deepEqual(selected(), [choice]);
      assert.deepEqual(choices.filter(choice => choice.tabIndex === 0), [choice]);
      assert.equal(current(), one("img", choice));
      assert.equal(current().alt, choice.getAttribute("aria-description"));
    }
    assert.equal(current().getAttribute("src"), start);
    assert.match(start, /06-lodging-grounds/);
    const [previous, toggle, next] = all(".setting-controls button");
    assert([previous, toggle, next].every(button => button.getAttribute("aria-controls") === "setting-view"));
    await click(toggle);
    assert.equal(toggle.getAttribute("aria-label"), data.locale === "es" ? "Reproducir presentación" : "Play slideshow");
    await click(previous);
    assert.deepEqual(selected(), [choices[4]]);
    await click(next);
    assert.deepEqual(selected(), [choices[0]]);
    await key(choices[0], "ArrowRight");
    assert.deepEqual(selected(), [choices[1]]);
    assert.match(choices[1].getAttribute("aria-label"), data.locale === "es" ? /Sala de grupo Centro de Oldsmar/ : /Group room Oldsmar Facility/);
    await key(choices[1], "ArrowLeft");
    assert.equal(current().getAttribute("src"), start);
    await click(toggle);
    assert.equal(toggle.getAttribute("aria-label"), data.locale === "es" ? "Pausar presentación" : "Pause slideshow");
    const galleryLinks = all(".setting-links a");
    assert.deepEqual(galleryLinks.map(a => a.pathname), ["/gallery/office", "/gallery/lodging"]);
    assert.deepEqual(galleryLinks.map(a => a.dataset.buttonVariant), ["primary", "outline-dark"]);
    if (data.locale === "es") assert(galleryLinks.every(link => link.search === "?lang=es"));
    const directory = one("#clinical-team .team-heading [data-button-variant]");
    assert.equal(directory.pathname, "/team");
    assert.equal(directory.textContent, data.locale === "es" ? "Ver todo el equipo" : "Meet the full team");
    if (data.locale === "es") assert.equal(directory.search, "?lang=es");
    const arrows = all("#clinical-team button");
    assert.equal(arrows.length, 2);
    assert(arrows.every(button => button.getAttribute("aria-controls") === "team-profiles"));
    assert.deepEqual(arrows.map(button => button.getAttribute("aria-label")), data.locale === "es"
      ? ["Miembro anterior del equipo", "Siguiente miembro del equipo"]
      : ["Previous team member", "Next team member"]);
    const cards = all(".home-roster a");
    assert.equal(all(".home-roster li").length, 6);
    assert.equal(one('.home-roster li[data-current="true"] a').pathname, "/team/ali-mirza");
    assert.deepEqual(cards.map(a => a.pathname), [
      "/team/ali-mirza", "/team/brian-gadbois", "/team/kelly-caleb",
      "/team/cecilia-williams", "/team/alaa-barhoom", "/team/ashley-quigley",
    ]);
    assert(cards.every(card => one(".team-caption h3", card).textContent && one(".team-caption p", card).textContent));
    assert(cards.every(card => one(".team-bio", card).textContent === (data.locale === "es" ? "Leer biografía" : "Read biography")));
    if (data.locale === "es") assert(cards.every(card => card.search === "?lang=es"));
    assert.equal(all(".home-roster .team-initials").length, 0);
    const pictures = all(".home-roster img");
    assert.equal(pictures.length, cards.length);
    assert(pictures.every(img => img.src.endsWith(".webp") && img.getAttribute("loading") === "lazy" && img.srcset.includes("320w")));
    const cecilia = one('.home-roster a[href^="/team/cecilia-williams"]');
    assert.match(cecilia.textContent, /Cecilia Williams/);
    assert.match(cecilia.textContent, /DNP, APRN, FNP, PMHNP-BC/);
    assert.equal(one("img", cecilia).getAttribute("src"), "/images/team/cecilia-williams.webp");
    const alaa = one('.home-roster a[href^="/team/alaa-barhoom"]');
    assert.equal(one("img", alaa).getAttribute("src"), "/images/team/alaa-barhoom.webp");
    assert.equal(one(".team-caption p", alaa).textContent, data.locale === "es"
      ? "Administradora y facilitadora de grupos" : "Administrator and Group Facilitator");
    const certification = one("#settings .residence-certification");
    assert.equal(certification.pathname, "/licensing");
    assert.equal(certification.hash, "#farr");
    if (data.locale === "es") assert.equal(certification.search, "?lang=es");
    const menus = all(".footer-paths h3 button");
    assert.equal(menus.length, 4);
    for (const toggle of menus) {
      const list = document.getElementById(toggle.getAttribute("aria-controls"));
      assert.equal(toggle.getAttribute("aria-expanded"), "false");
      await click(toggle);
      assert.equal(list.dataset.expanded, "true");
      assert.equal(toggle.getAttribute("aria-expanded"), "true");
      if (entry.includes("lang=es")) assert(all("a", list).every(a => a.search.includes("lang=es")));
      await click(toggle);
      assert.equal(list.dataset.expanded, "false");
    }
    await act(async () => root.render(null));
  }
  media.pause = originals.pause;
  console.log("PASS: both languages, facility photo selection, clinical directory, mobile footer and gallery links.");

  // Drive just the gallery clock. jsdom does not fetch the WebP files.
  const { SettingGallery } = await component("setting-gallery");
  const timers = { setTimeout: w.setTimeout, clearTimeout: w.clearTimeout };
  let tick;
  try {
    w.setTimeout = (callback, delay, ...args) => {
      if (delay !== 2000) return timers.setTimeout(callback, delay, ...args);
      assert(!tick, "Only one automatic advance should be pending");
      tick = callback;
      return -1;
    };
    w.clearTimeout = id => {
      if (id === -1) tick = undefined;
      else timers.clearTimeout(id);
    };
    await render("/", en, h(SettingGallery, null, "Facility"));
    const slides = all(".setting-choices button");
    const selected = () => slides.findIndex(button => button.getAttribute("aria-pressed") === "true");
    const advance = () => act(async () => {
      assert(tick, "Expected a two-second timer");
      const callback = tick;
      tick = undefined;
      callback();
    });
    await advance();
    assert.equal(selected(), 0, "Keep the current photo until the next one has loaded");
    await act(async () => fireEvent.load(one("img", slides[1])));
    assert.equal(selected(), 1);
    const pointer = (type, target) => act(async () => {
      const event = new w.MouseEvent(type, { bubbles: true });
      Object.defineProperty(event, "pointerType", { value: "mouse" });
      fireEvent(target, event);
    });
    await pointer("pointerover", slides[2]);
    assert.equal(selected(), 2);
    assert.equal(tick, undefined, "Hover suspends rotation");
    await pointer("pointerout", slides[2]);
    assert(tick, "Leaving the gallery restarts the interval");
    await click(".setting-controls button:nth-of-type(2)");
    assert.equal(tick, undefined, "Manual pause survives pointer movement");
    await pointer("pointerover", slides[0]);
    await pointer("pointerout", slides[0]);
    assert.equal(tick, undefined);
    await click(".setting-controls button:nth-of-type(2)");
    for (const slide of slides) {
      Object.defineProperties(one("img", slide), {
        complete: { value: true },
        naturalWidth: { value: 768 },
      });
    }
    for (const index of [1, 2, 3, 4, 0]) {
      await advance();
      assert.equal(selected(), index);
    }
    console.log("PASS: two-second gallery rotation, delayed loading, hover, resume, manual pause and wraparound.");
  } finally {
    await act(async () => root.render(null));
    Object.assign(w, timers);
  }
  assert.equal(tick, undefined, "The gallery clears its timer when leaving the homepage");

  await render("/faq?lang=es", es, h(Faq));
  const search = one("input[type=search]");
  const filter = async (value) =>
    act(async () => {
      fireEvent.input(search, { target: { value } });
    });
  const visibleQuestions = () => all("details").map((d) => d.textContent);
  const initial = visibleQuestions();
  await filter("atención");
  const matches = visibleQuestions();
  assert(matches.length && matches.length < initial.length);
  await filter("atencion");
  assert.deepEqual(visibleQuestions(), matches);
  await filter("zzzzzzzzzz");
  assert.equal(visibleQuestions().length, 0);
  await click(".find-field button");
  assert.deepEqual(visibleQuestions(), initial);
  assert.equal(document.activeElement, search);
  const group = one(".read-answers");
  const expand = one(".read-all", group);
  await click(expand);
  assert(all("details", group).every((d) => d.open));
  await click(expand);
  assert(all("details", group).every((d) => !d.open));
  console.log("PASS: translated search, accent folding, no results, clear and grouped answers.");

  const { AdmissionsSteps } = await component("admissions-steps");
  await render("/admissions", en, h(AdmissionsSteps, { standalone: true }));
  const steps = one("#call-step-list");
  const guided = el.querySelector(".call-track");
  assert.equal(all("li", steps).length, 5);
  if (guided) {
    const tabs = all("button", guided);
    assert.equal(tabs.length, 5);
    await key(tabs[0], "End");
    assert.equal(document.activeElement, tabs[4]);
    assert.equal(tabs[4].getAttribute("aria-selected"), "true");
    assert(!one("#answer-4").hidden);
    await key(tabs[4], "ArrowRight");
    assert.equal(document.activeElement, tabs[0]);
    await click(".step-control button:last-child");
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
  } else assert.equal(all("details[open]", steps).length, 1);
  await click(".admit-steps-heading button");
  if (guided) assert.equal(all("li:not([hidden])", steps).length, 5);
  else assert.equal(all("details[open]", steps).length, 5);
  await click(".admit-steps-heading button");
  if (guided) assert.equal(all("li:not([hidden])", steps).length, 1);
  else assert.equal(all("details[open]", steps).length, 0);

  const { default: Experience } = await component("original-pages/treatment-experience");
  await render("/treatment-experience", es, h(Experience));
  assert.equal(all(".experience-groups details").length, 8);
  assert.equal(all(".wellness-area li").length, 14);
  assert.equal(all(".family-practices dt").length, 4);
  const areas = all(".wellness-choices button");
  assert.equal(areas.length, 4);
  const currentArea = () => one('.wellness-area[data-current="true"]');
  await key(areas[0], "End");
  assert.equal(document.activeElement, areas.at(-1));
  assert.equal(currentArea().id, "life-beyond-addiction");
  assert.equal(areas.at(-1).getAttribute("aria-selected"), "true");
  await key(areas.at(-1), "ArrowRight");
  assert.equal(currentArea().id, "mind-body");
  assert.equal(document.activeElement, areas[0]);
  await click(areas[1]);
  assert.equal(currentArea().id, "creative-expression");
  const weekdays = all(".weekdays button");
  assert.deepEqual(weekdays.map(day => day.textContent), [
    "Lunes", "Martes", "Miércoles", "Jueves", "Viernes",
  ]);
  assert.equal(all("#php-sample td").length, 30);
  for (const day of weekdays) {
    await click(day);
    assert.equal(one('.weekdays [aria-pressed="true"]'), day);
    assert.equal(one('#php-sample thead [data-current="true"]').textContent, day.textContent);
    assert.equal(all('#php-sample td[data-current="true"]').length, 6);
  }
  await key(weekdays.at(-1), "ArrowRight");
  assert.equal(document.activeElement, weekdays[0]);
  assert.equal(one('#php-sample thead [data-current="true"]').textContent, "Lunes");
  assert.match(one("#sample-note").textContent, /aprobación clínica/);
  console.log("PASS: clinical topics, bilingual sample week, keyboard navigation and wellness tabs.");

  const { WeekComparison } = await component("program-comparison");
  const { programLevels } = await vite.ssrLoadModule("/app/data/programs.ts");
  for (const program of programLevels) {
    await render("/treatment/" + program.slug, es, h(WeekComparison, { program }));
    assert.equal(one(".week-bar [aria-current]").textContent, program.code);
    assert(all(".week-bar a").every((a) => a.search === "?lang=es" && a.hash === "#week"));
    await click(".week-control");
    assert(!one("#week-comparison").hidden);
    assert.equal(all("#week-comparison tbody tr").length, program.typicalSchedule.length);
    await click(".week-control");
    assert(!one(".week-terms").hidden);
  }
  const { TherapiesSection } = await component("therapies-section");
  await render("/treatment", en, h(TherapiesSection));
  const tabs = all('[role="tab"]');
  assert(tabs.length > 1);
  await key(tabs[0], "End");
  assert.equal(document.activeElement, tabs.at(-1));
  assert.equal(one(".method-mobile select").value, String(tabs.length - 1));
  await click(".method-mobile nav button:last-child");
  assert.equal(one(".method-mobile select").value, "0");
  await click(".methods-end button");
  assert.equal(all(".method-text article:not([hidden])").length, tabs.length);
  await click(".methods-end button");
  assert.equal(all(".method-text article:not([hidden])").length, 1);
  console.log("PASS: admissions steps, all weekly comparisons, therapy keyboard and mobile controls.");

  const { FacilityGallery } = await component("facility-gallery");
  const { officePhotos, lodgingPhotos } = await vite.ssrLoadModule("/app/data/facility-photos.ts");
  const { FacilityExperience } = await component("facility-experience");
  for (const data of [en, es]) {
    await render("/", data, h(FacilityExperience, { key: data.locale }));
    const [office, lodging] = all(".location-tour");
    assert.equal(all("#settings img").length, 2);
    for (const [tour, path] of [[office, "/gallery/office"], [lodging, "/gallery/lodging"]]) {
      assert.equal(one("figcaption a", tour).pathname, path);
      assert.equal(one("img", tour).getAttribute("loading"), "lazy");
      if (data === es) assert.equal(one("figcaption a", tour).search, "?lang=es");
    }
    await click(one("button:last-child", office));
    assert.equal(one("img", office).getAttribute("src"), officePhotos[1].src);
    assert.equal(one("img", lodging).getAttribute("src"), lodgingPhotos[0].src);
    await key(one("button", lodging), "ArrowLeft");
    assert.equal(one("img", lodging).getAttribute("src"), lodgingPhotos.at(-1).src);
    assert.equal(one("img", office).getAttribute("src"), officePhotos[1].src);
    await key(one("button", lodging), "ArrowRight");
    assert.equal(one("img", lodging).getAttribute("src"), lodgingPhotos[0].src);
    for (const photo of lodgingPhotos.slice(1, 3)) {
      await click(one("button:last-child", lodging));
      assert.equal(one("img", lodging).getAttribute("src"), photo.src);
      assert.equal(one("img", lodging).alt, data.locale === "es" ? data.dictionary[photo.caption.toLowerCase()] : photo.caption);
    }
  }
  console.log("PASS: both locations are visible, lazy, independently navigable and localized.");
  const { galleries } = await vite.ssrLoadModule("/app/data/utility-pages.ts");
  for (const { photos } of Object.values(galleries)) {
    await render("/gallery", en, h(FacilityGallery, { id: "facility", photos, label: "Facility" }));
    const viewer = one("dialog");
    const pictures = all(".photo-collection-grid button");
    assert.equal(pictures.length, 9);
    assert.equal(pictures.length, photos.length);
    assert.equal(viewer.querySelector("img"), null);
    await click(pictures[0]);
    assert(viewer.open);
    await key(viewer, "ArrowLeft");
    assert.equal(one("img", viewer).alt, photos.at(-1).caption);
    await click(".photo-viewer-navigation button:last-child");
    assert.equal(one("img", viewer).alt, photos[0].caption);
    await click(".photo-viewer-toolbar button");
    assert(!viewer.open);
    for (const [index, picture] of pictures.entries()) {
      await click(picture);
      assert.equal(one("img", viewer).alt, photos[index].caption);
      await click(".photo-viewer-toolbar button");
    }
  }
  console.log("PASS: both facility galleries open on demand, cycle, and close.");

  const { DateField } = await component("date-field");
  await render(
    "/verify-insurance",
    es,
    h(DateField, {
      name: "birthday",
      label: "Fecha de nacimiento",
      maxDate: "2026-12-20",
    }),
  );
  const field = one(".date-field-control input");
  assert.equal(field.placeholder, "AAAA-MM-DD");
  assert.match(document.getElementById(field.getAttribute("aria-describedby")).textContent, /flecha hacia abajo/);
  const calendarButton = one(".date-trigger");
  assert(!field.hasAttribute("aria-controls"));
  await click(calendarButton);
  const calendar = one('[role="dialog"]', document);
  assert.equal(field.getAttribute("aria-controls"), calendar.id);
  assert.equal(calendarButton.getAttribute("aria-controls"), calendar.id);
  assert.match(calendar.getAttribute("aria-label"), /^Calendario/);
  await click(one(".calendar-footer button", calendar));
  assert.equal(field.value, "2026-12-20");
  assert(!field.hasAttribute("aria-controls"));
  await key(field, "ArrowDown");
  assert(document.getElementById(field.getAttribute("aria-controls")));
  await click(one(".calendar-footer button:last-child", document));
  assert(!calendarButton.hasAttribute("aria-controls"));

  const { LiveChat } = await component("live-chat");
  const network = globalThis.fetch;
  const originalTimer = w.setTimeout;
  const originalClearTimer = w.clearTimeout;
  const delays = new Map();
  let chatRequests = 0;
  try {
    w.setTimeout = (fn, delay, ...args) => {
      if (delay < 5000) return originalTimer.call(w, fn, delay, ...args);
      delays.set(delay, fn);
      return -delay;
    };
    w.clearTimeout = id => {
      if (id < 0) delays.delete(-id);
      else originalClearTimer.call(w, id);
    };
    globalThis.fetch = async (url, opts) => {
      chatRequests++;
      assert.equal(url, "/api/chat");
      return Response.json(
        opts?.method === "POST" ? { ok: true } : { initialized: false, messages: [], conversation: null },
      );
    };
    await render("/", en, h(LiveChat));
    const launch = one(".support-launcher");
    assert(!launch.hasAttribute("aria-controls"));
    assert(!launch.hasAttribute("data-invite"));
    const timers = Array.from(delays.values());
    assert.equal(timers.length, 4);
    await act(async () => timers[0]());
    assert(launch.hasAttribute("data-invite"));
    assert.equal(one("span", launch).textContent, "Start a conversation");
    await act(async () => timers[1]());
    assert(!launch.hasAttribute("data-invite"));
    await act(async () => timers[2]());
    assert(launch.hasAttribute("data-invite"));
    assert.equal(chatRequests, 0, "An invitation must never initialize chat");
    await click(one("span", launch));
    assert(!launch.hasAttribute("data-invite"));
    assert(chatRequests > 0);
    assert.equal(launch.getAttribute("aria-controls"), one(".support-widget").id);
    await key(one(".support-widget"), "Escape");
    assert(!launch.hasAttribute("aria-controls"));
    assert.equal(delays.size, 0, "No reminders after a visitor has used chat");
    globalThis.fetch = async () => new Response("Online services are offline.", { status: 503 });
    await click(launch);
    assert.equal(one(".support-widget [role=alert]").textContent, "Chat is temporarily unavailable. Please call admissions.");
    await key(one(".support-widget"), "Escape");
  } finally {
    w.setTimeout = originalTimer;
    w.clearTimeout = originalClearTimer;
    globalThis.fetch = network;
  }
  console.log(
    "PASS: Spanish calendar, keyboard opening, selected date, chat invitation timing, and user-initiated chat.",
  );

  // Simulate Appwrite's origin policy at the transport layer. The installed
  // SDK receives a real error frame without any attempt to reach Appwrite.
  const { useChatUpdates } = await vite.ssrLoadModule("/app/lib/use-chat-updates.ts");
  const { waitFor } = await import("@testing-library/dom");
  const original = { WebSocket: globalThis.WebSocket, fetch: globalThis.fetch };
  let connections = 0;
  let configRequests = 0;
  let refreshes = 0;
  let closed = 0;
  class BlockedSocket extends w.EventTarget {
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    readyState = 0;
    constructor() {
      super();
      connections++;
      queueMicrotask(() => {
        this.readyState = 1;
        this.dispatchEvent(new w.Event("open"));
        this.dispatchEvent(
          new w.MessageEvent("message", {
            data: JSON.stringify({ type: "error", data: { code: 1008, message: "Invalid Origin" } }),
          }),
        );
      });
    }
    close() {
      if (this.readyState === 3) return;
      closed++;
      this.readyState = 3;
      this.dispatchEvent(new w.CloseEvent("close", { code: 1008 }));
    }
    send() {}
  }
  globalThis.WebSocket = w.WebSocket = BlockedSocket;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "/api/chat/realtime");
    assert.equal(init.body.get("mode"), "visitor");
    configRequests++;
    return Response.json({
      endpoint: "https://example.test/v1",
      projectId: "test",
      secret: "fixture",
      channel: "example",
    });
  };
  function Conversation() {
    useChatUpdates(true, "visitor", () => {
      refreshes++;
    });
    return null;
  }
  try {
    await act(async () => root.render(h(Conversation)));
    await waitFor(() => assert.equal(closed, 1), { timeout: 2500 });
    await waitFor(() => assert.equal(refreshes, 1), { timeout: 5400 });
    assert.equal(configRequests, 1);
    assert.equal(connections, 1);
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new w.Event("visibilitychange"));
    assert.equal(refreshes, 1);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new w.Event("visibilitychange"));
    assert.equal(refreshes, 2);
    await act(async () => root.render(null));
    w.dispatchEvent(new w.Event("online"));
    assert.equal(refreshes, 2);
  } finally {
    Object.assign(globalThis, original);
  }
  console.log("PASS: denied realtime origin uses HTTP updates, resumes on focus and stops on close.");
} finally {
  if (root) await act(async () => root.unmount());
  await vite.close();
  w.close();
}
