// Read-only smoke checks. Never send lead, chat, staff, or insurance data.
import http from "node:http";
import https from "node:https";
import assert from "node:assert/strict";

const [, , host = "", mode = ""] = process.argv;
const local = mode === "--local";
const edge = mode === "--edge";
if (!/^(?=.{1,253}$)(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/.test(host) ||
    host.endsWith(".invalid") || (mode && !local && !edge)) {
  console.error("Usage: node check.mjs hostname [--local|--edge]");
  process.exit(2);
}

function request(path, headers = {}) {
  const options = local
    ? { hostname: "127.0.0.1", port: 3000, headers: { Host: host, "X-Forwarded-Proto": "https", ...headers } }
    : { hostname: edge ? "127.0.0.1" : host, servername: host, port: 443, headers: { Host: host, ...headers } };
  return new Promise((resolve, reject) => {
    const req = (local ? http : https).get(
      { ...options, path, signal: AbortSignal.timeout(12000) },
      res => {
        const parts = [];
        let size = 0;
        res.on("data", chunk => {
          if ((size += chunk.length) > 4_194_304) res.destroy(new Error("Oversized response"));
          else parts.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => resolve({
          status: res.statusCode, headers: res.headers, body: Buffer.concat(parts),
        }));
      },
    );
    req.on("error", reject);
  });
}

async function check(path, expected, verify, headers) {
  let status;
  try {
    const result = await request(path, headers);
    status = result.status;
    assert.equal(result.status, expected);
    verify(result);
    console.log("PASS", path);
  } catch (error) {
    // Do not echo HTML, headers, cookies, URLs with tokens or Appwrite errors.
    console.error("FAILED", path, status ? `HTTP ${status}` : "no response", error.code ?? error.name);
    process.exitCode = 1;
  }
}

await check("/healthz", 200, ({ body }) => {
  const health = JSON.parse(body);
  assert(health.status === "ok" && health.provider === "appwrite");
  assert(health.appwrite?.configured === true && health.appwrite?.reachable === true);
});
// A maintenance build can serve the homepage without chat or the inquiry forms.
// An anonymous GET checks the route without creating a visitor or notifying staff.
await check("/api/chat", 200, ({ body, headers }) => {
  assert(headers["content-type"]?.includes("application/json"));
  assert(headers["cache-control"]?.includes("no-store"));
  assert.deepEqual(JSON.parse(body), { initialized: false, conversation: null, messages: [] });
});
for (const path of ["/", "/team/alaa-barhoom", "/gallery/lodging", "/contact", "/verify-insurance"]) {
  await check(path, 200, ({ body, headers }) => {
    assert(headers["content-type"]?.includes("text/html"));
    assert(headers["content-security-policy"]?.includes("nonce-"));
    assert(headers["strict-transport-security"]);
    assert(body.includes('id="main-content"'));
    assert(body.includes('class="support-launcher"'));
    if (path === "/contact" || path === "/verify-insurance") {
      assert.match(body.toString(), /<form\b[^>]*\baction="\/api\/lead(?:\?[^"]*)?"/);
      assert(!headers["content-security-policy"].includes("form-action 'none'"));
    }
  });
}
await check("/admin", 302, ({ headers }) => {
  const login = new URL(headers.location, "https://" + host);
  assert(login.origin === "https://" + host && login.pathname === "/admin/login");
});
for (const [path, expected] of [["/admin/login", 200], ["/api/admin/session", 401]]) {
  await check(path, expected, ({ headers }) => {
    assert(headers["cache-control"]?.includes("no-store"));
    assert(headers["x-robots-tag"]?.includes("noindex"));
  });
}
await check("/sitemap.xml", 200, ({ body }) => {
  assert(body.includes("<loc>https://" + host + "/team/alaa-barhoom</loc>"));
});
await check("/images/team/alaa-barhoom-320.webp", 200, ({ body, headers }) => {
  assert(headers["content-type"]?.includes("image/webp") && body.includes("WEBP"));
});
await check("/videos/sbh-welcome.mp4", 206, ({ headers, body }) => {
  assert(headers["content-range"]?.startsWith("bytes 0-31/") && body.length === 32);
}, { Range: "bytes=0-31" });
