// Run after npm run build. Exercise the actual Node entry with synthetic settings.
// Static assets, redirects and the anonymous session check use no backend data.
import { spawn } from "node:child_process";
import http from "node:http";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import test from "node:test";

test("Node behind Nginx accepts canonical HTTPS and redirects HTTP or an alias exactly once", { timeout: 20000 }, async t => {
  const host = "sbh.example.test";
  const app = spawn(process.execPath, ["server.mjs"], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "production", HOST: "127.0.0.1", PORT: "0",
      PUBLIC_ORIGIN: "https://" + host, TRUST_PROXY: "loopback",
      SESSION_SECRET: randomBytes(32).toString("hex"),
      APPWRITE_AUTH_ENABLED: "true", APPWRITE_ENDPOINT: "https://127.0.0.1:1/v1",
      APPWRITE_PROJECT_ID: "isolated-test", APPWRITE_API_KEY: "isolated-test",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(async () => {
    if (app.exitCode !== null || app.signalCode) return;
    const stopped = once(app, "exit");
    app.kill("SIGTERM");
    await stopped;
  });
  const port = await new Promise((resolve, reject) => {
    let output = "";
    app.stdout.on("data", data => {
      output += data;
      const listening = output.match(/SBH server ready on port (\d+)\n/);
      if (listening) resolve(Number(listening[1]));
    });
    app.once("error", reject);
    app.once("exit", () => reject(new Error("Server exited before listening")));
  });
  const asset = "/images/team/alaa-barhoom-320.webp?lang=es";
  function read(path, proto, hostname = host) {
    return new Promise((resolve, reject) => {
      http.get({
        host: "127.0.0.1", port, path, agent: false, signal: AbortSignal.timeout(5000),
        headers: { Host: hostname, "X-Forwarded-Host": hostname, "X-Forwarded-Proto": proto },
      }, res => {
        res.resume();
        resolve({ status: res.statusCode, headers: res.headers });
      }).on("error", reject);
    });
  }
  for (const [proto, name] of [["http", host], ["https", "alias.example.test"]]) {
    const first = await read(asset, proto, name);
    assert.equal(first.status, 308);
    assert.equal(first.headers.location, "https://" + host + asset);
  }
  const canonical = await read(asset, "https");
  assert.equal(canonical.status, 200);
  assert.equal(canonical.headers["content-type"], "image/webp");
  assert(canonical.headers["strict-transport-security"]);
  const session = await read("/api/admin/session", "https");
  assert.equal(session.status, 401);
  assert(session.headers["cache-control"].includes("no-store"));
});
