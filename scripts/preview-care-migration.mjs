/** Read-only dry run. The optional input is a ContentRecord[] backup. */
import { createServer } from "vite";
import { readFile } from "node:fs/promises";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, ws: false },
  appType: "custom",
});
try {
  const { scopeRevisions } = await server.ssrLoadModule("/app/data/scope-revisions.ts");
  const { contentSeeds } = await server.ssrLoadModule("/app/data/content-seeds.ts");
  const { migrateCareContent } = await server.ssrLoadModule("/app/lib/care-migration.ts");
  const { appendRestoredSections, updateInsurancePolicy } = await server.ssrLoadModule("/app/lib/content-migrations.ts");
  const seeds = new Map(contentSeeds.map(doc => [doc.id, doc]));
  if (process.argv[2]) {
    const records = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (!Array.isArray(records)) throw new Error("Expected a ContentRecord[] backup");
    for (const record of records) {
      const seed = seeds.get(record.id);
      for (const state of ["draft", "published"]) {
        const before = record[state];
        if (!before) continue;
        const after = updateInsurancePolicy(appendRestoredSections(migrateCareContent(before, seed), seed));
        console.log(JSON.stringify({
          id: record.id, state, changed: JSON.stringify(before) !== JSON.stringify(after),
          beforeBlocks: before.body.length, afterBlocks: after.body.length,
        }));
      }
    }
  } else {
    for (const [id, spec] of Object.entries(scopeRevisions)) {
      const afterBlocks = seeds.get(id).body.length;
      console.log(JSON.stringify({
        id, beforeBlocks: spec.length, afterBlocks,
        preservedSlots: spec.sources?.filter(x => x !== null).length ?? afterBlocks,
      }));
    }
  }
  console.log("Read-only preview complete. No records written.");
} finally {
  await server.close();
}
