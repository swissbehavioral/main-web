import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import postcss from "postcss";

const logo = readFileSync("public/logos/SBH_Logo_Horizontal_Color.svg", "utf8");
const original = new Set([...logo.matchAll(/#([0-9a-f]{6})/gi)].map((m) => m[1].toLowerCase()));
original.add("ffffff");
const bluesAndNeutrals = new Set([
  "082e6b",
  "ffffff",
  "d3d2d4",
  "f4f7fb",
  "0c305e",
  "253e5a",
  "405977",
  "295989",
  "eff4f9",
  "102f56",
  "e1ecfa",
  "325f90",
  "6d8caf",
  "426d96",
  "cadbea",
  "b3cbe2",
  "92b6d8",
  "3a6797",
  "315c8b",
  "234f7b",
  "183c68",
  "0a2341",
  "cbdceb",
  "315b89",
  "6488aa",
  "315d86",
]);

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)],
  );
}

function colors(source) {
  const hex = [...source.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b/gi)].map((m) =>
    (m[1].length <= 4 ? [...m[1]].map((c) => c + c).join("") : m[1]).slice(0, 6).toLowerCase(),
  );
  const rgb = [...source.matchAll(/rgba?\(\s*(\d+)\s*[, ]\s*(\d+)\s*[, ]\s*(\d+)/g)].map((m) =>
    m
      .slice(1, 4)
      .map((value) => Number(value).toString(16).padStart(2, "0"))
      .join(""),
  );
  return new Set([...hex, ...rgb]);
}

test("the homepage uses the v8 ivory on the hero, pillars and team", () => {
  const home = postcss.parse(readFileSync("app/styles/home.css", "utf8"));
  const sections = new Set([".home-page .opening", ".home-pillars", ".home-team"]);
  home.walkDecls("background", (decl) => {
    for (const selector of decl.parent.selectors) {
      if (!sections.has(selector)) continue;
      assert.equal(decl.value, "var(--paper)", selector);
      sections.delete(selector);
    }
  });
  assert.deepEqual([...sections], []);
});

test("public colors stay within the blue palette and prototype paper tones, preserving the logo and workspace", () => {
  const failures = [];
  const check = (file, source, palette) => {
    for (const color of colors(source)) if (!palette.has(color)) failures.push(file + " #" + color);
  };
  for (const file of [
    ...files("app").filter((file) => /\.(css|tsx|ts)$/.test(file)),
    ...files("public").filter((file) => file.endsWith(".svg")),
  ]) {
    const source = readFileSync(file, "utf8");
    if (file === "app/app.css") {
      // This stylesheet is shared. Limit logo greens to the base token definitions and staff controls.
      postcss.parse(source).walkDecls((decl) => {
        const selector = decl.parent.selector || "";
        const staff =
          /admin-|management|cms-|conversation-|chat-assignment|inbox-messages|editor-workflow|intake-chart|library-item|search-result-preview|connection-badge|empty-leads/.test(
            selector,
          );
        const base = selector === ":root" || decl.parent.name === "theme";
        check(
          file + " line " + decl.source.start.line,
          decl.value,
          staff || base ? original : bluesAndNeutrals,
        );
      });
    } else if (file === "app/styles/public.css") {
      // Limit the prototype colors to the two shared public background tokens.
      const paper = new Map([["--paper", "#f7f5f0"], ["--paper-shade", "#eee8dc"]]);
      postcss.parse(source).walkDecls((decl) => {
        if (decl.parent.selector === ".public-body" && paper.has(decl.prop)) {
          assert.equal(decl.value, paper.get(decl.prop));
          paper.delete(decl.prop);
        } else {
          check(file + " line " + decl.source.start.line, decl.value, bluesAndNeutrals);
        }
      });
      assert.equal(paper.size, 0);
    } else {
      const staffOrAsset = file.endsWith(".svg") || /\/workspace[./]|\/admin[./]/.test(file);
      check(file, source, staffOrAsset ? original : bluesAndNeutrals);
    }
    if (
      /(?:bg|text|border|from|to|via|ring|outline|shadow|fill|stroke|accent|decoration)-(?:red|orange|amber|yellow|lime|green|emerald|cyan|sky|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d/.test(
        source,
      )
    )
      failures.push(file + ": non-brand Tailwind palette");
  }
  assert.deepEqual(failures, [], failures.join("\n"));
});
