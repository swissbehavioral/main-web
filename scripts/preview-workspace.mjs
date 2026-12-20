// Run from this project with npm run preview:workspace. No cloud accounts or files are edited.
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import { createSampleAPI } from "../tests/fixtures/workspace-api.mjs";
import { join, dirname } from "node:path";

if (process.env.NODE_ENV === "production") throw new Error("Sample data is for local development only.");
process.env.SESSION_SECRET = randomBytes(42).toString("hex");
const sample = await createSampleAPI(5221);
const require = createRequire(import.meta.url);
const root = dirname(require.resolve("@react-router/dev/package.json"));
const dev = spawn(
  process.execPath,
  [join(root, "bin.js"), "dev", "--port", "5222", "--host", "127.0.0.1", "--strictPort"],
  {
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, ...sample.env, NODE_ENV: "development" },
  },
);
console.log("Local dashboard preview at http://127.0.0.1:5222/admin");
console.log("Use morgan.bell@example.invalid and", sample.password);
console.log("Fictional records only. Changes last until the preview stops.");
console.log("Enter n to simulate a new conversation, inquiry and insurance request.");
const arrive = () => {
  sample.arrivals();
  console.log("Added three sample updates.");
};
const input = process.stdin.isTTY ? createInterface({ input: process.stdin }) : null;
input?.on("line", (s) => {
  if (s.trim().toLowerCase() === "n") arrive();
});
process.on("SIGUSR2", arrive);
for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => dev.kill("SIGTERM"));
dev.once("exit", async (code) => {
  input?.close();
  await sample.stop();
  process.exitCode = code ?? 0;
});
