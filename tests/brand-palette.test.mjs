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
  "f7f4ee",
  "775a37",
  "0c305e",
  "253e5a",
  "405977",
  "295989",
  "ced8e2",
  "eff4f9",
  "102f56",
  "e1ecfa",
  "325f90",
  "6d8caf",
  "426d96",
  "f0f5fa",
  "e6eef8",
  "cadbea",
  "b3cbe2",
  "92b6d8",
  "3a6797",
  "315c8b",
  "234f7b",
  "183c68",
  "0a2341",
  "cbdceb",
  "dce6ef",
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

test("public accents use blues, white and warm neutrals, with the logo and workspace preserved", () => {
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
