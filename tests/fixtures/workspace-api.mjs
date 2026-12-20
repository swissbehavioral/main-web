import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
/** Loopback-only, memory-only test double for the SDK calls used by the workspace. */
export async function createSampleAPI(port = 0) {
  const { sealInsurance } = await import("../../app/lib/insurance-crypto.server.ts");
  const date = (n = 0) => new Date(Date.now() - n * 60000).toISOString();
  const doc = (id, data, mins) => ({ $id: id, $createdAt: date(mins), $updatedAt: date(mins), ...data });
  const password = "preview-only-2026";
  const users = [
    ["Morgan Bell", "superadmin"],
    ["Harper Moore", "admin"],
    ["Rory Smith", "manager"],
    ["Chris Howard", "agent"],
    ["Ari Santos", "viewer"],
    ["Jane Chen", "agent"],
    ["Sky James", "agent"],
    ["Chris Harper", "manager"],
    ["Alex Green", "agent"],
    ["Morgan Lane", "viewer"],
  ].map(([name, role], i) =>
    doc(
      i < 5 ? role : "staff" + i,
      {
        name,
        labels: ["sbh" + role],
        email: name.split(" ").join(".").toLowerCase() + "@example.invalid",
        prefs: { language: "en" },
        status: i !== 6,
        emailVerification: i !== 3,
        password,
      },
      28800 - i * 999,
    ),
  );
  const safe = ({ password, ...rest }) => rest;
  const sessions = [
    doc(
      "other-session",
      {
        userId: "superadmin",
        clientName: "Other browser",
        osName: "Example PC",
        current: false,
        secret: "private-test-only",
      },
      640,
    ),
  ];
  const db = {
    content: [],
    leads: [],
    conversations: [],
    messages: [],
    insurance_requests: [],
    chat_events: [],
  };
  const names = [
    "Jordan W.",
    "Alex R.",
    "Maya S.",
    "Sam A.",
    "Reese B.",
    "Jaime G.",
    "Brook M.",
    "Hank O.",
    "Lesley B.",
    "Taylor P.",
    "Toni G.",
    "Frankie T.",
    "Riley J.",
    "Agatha Y.",
    "Avery B.",
    "Dylan P.",
    "Casey A.",
    "Sacha H.",
    "Mira D.",
    "Omar K.",
  ];
  const add = (i, kind, mins) => {
    const id = "preview-" + i,
      name = names[i % names.length],
      email = "contact" + i + "@example.invalid";
    const owner = ["", "agent", "", "manager", "superadmin", "staff5", "admin", ""][i % 8];
    const entry = doc(
      id,
      {
        name,
        email,
        phone: "(813) 555-01" + String(i % 100).padStart(2, "0"),
        kind,
        assignedTo: owner,
        status:
          i < 12 || i >= 1000
            ? "new"
            : ["new", "closed", "qualified", "admitted", "contacted", "new", "deleted"][i % 7],
        consent: true,
        source: kind === "chat" ? "/chat" : kind === "insurance" ? "/verify-insurance" : "/contact",
        reason: "Substance use",
        preferredContact: i % 2 ? "email" : "phone",
        bestTime: "Afternoons",
        message:
          kind === "insurance"
            ? "I would like to check my coverage before an assessment."
            : "Can I speak to someone about the next step?",
        notes: i % 10 === 0 ? "Please follow up this week." : "",
        verificationStatus: "pending",
      },
      mins,
    );
    if (kind === "insurance") {
      entry.insurer = ["Example Health Plan", "Coastal PPO", "Harbor Medical", "Horizon Plan"][i % 4];
      entry.verificationStatus =
        i < 12 || i >= 1000
          ? "pending"
          : ["in_review", "verified", "verified", "not_eligible", "needs_information"][i % 5];
      const details = {
        patientName: name,
        patientDob: "1983-04-22",
        relationship: "self",
        policyholderName: name,
        policyholderDob: "1983-04-22",
        memberId: "TEST-8863" + i,
        groupNumber: "TEST-55200",
        planType: "PPO",
        insurancePhone: "8135550189",
        coverageAuthorization: true,
        authorizationAt: entry.$createdAt,
      };
      db.insurance_requests.push(doc(id, { payload: sealInsurance(details) }, mins));
    }
    if (kind === "chat") {
      db.conversations.push(
        doc(
          "c" + i,
          {
            name,
            email,
            visitorId: "c" + i,
            leadId: id,
            status: i === 36 ? "deleted" : i > 17 && i < 1000 ? "closed" : "open",
            assignedTo: owner,
          },
          mins,
        ),
      );
      [
        "Hello, I have a question about the admission process.",
        "Hi! I’m here to help. What would you like to know?",
        "Is there a time today I can speak to the team?",
      ]
        .slice(0, i % 2 ? 2 : 3)
        .forEach((body, j) =>
          db.messages.push(
            doc(
              "m" + i + "-" + j,
              {
                conversationId: "c" + i,
                senderId: j === 1 ? "agent" : "c" + i,
                senderName: j === 1 ? "Chris Howard" : name,
                senderRole: j === 1 ? "staff" : "visitor",
                body,
              },
              mins + 2 - j,
            ),
          ),
        );
    }
    db.leads.push(entry);
  };
  for (let i = 0; i < 89; i++)
    add(
      i,
      [0, 3, 8, 13, 15, 17, 22, 25, 36].includes(i) ? "chat" : i % 3 === 1 ? "insurance" : "inquiry",
      i < 12 ? i * 23 + 4 : 340 + Math.round((i - 11) ** 1.29 * 143),
    );
  function query(list, queries = []) {
    let result = list.slice(),
      limit = 25,
      select;
    for (let q of queries) {
      if (typeof q === "string") q = JSON.parse(q);
      const { method: m, attribute: k, values: v } = q;
      if (m === "equal") result = result.filter((t) => v.includes(t[k]));
      if (m === "orderAsc" || m === "orderDesc")
        result.sort((a, b) => (m === "orderAsc" ? 1 : -1) * String(a[k]).localeCompare(String(b[k])));
      if (m === "limit") limit = Number(v[0]);
      if (m === "select") select = v;
      if (m === "cursorAfter") result = result.slice(result.findIndex((t) => t.$id === v[0]) + 1);
    }
    return result
      .slice(0, limit)
      .map((r) => (select ? Object.fromEntries(Object.entries(r).filter(([k]) => select.includes(k))) : r));
  }
  let counter = 1000;
  async function handler(req, res) {
    const url = new URL(req.url, "http://127.0.0.1");
    const path = url.pathname.replace(/^\/v1/, ""),
      m = req.method;
    if (req.headers.origin || req.headers["x-appwrite-project"] !== "sbh-sample") {
      res.writeHead(403);
      res.end();
      return;
    }
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 512000) {
        res.writeHead(413);
        res.end();
        return;
      }
    }
    const params = body ? JSON.parse(body) : {},
      queries = [...url.searchParams].filter(([k]) => k.startsWith("queries")).map(([, v]) => v);
    const respond = (o, code = 200) => {
      res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(o));
    };
    const fail = (code = 404, type = "missing") => respond({ code, type, message: "Local fixture" }, code);

    const caller = sessions.find((s) => s.secret && s.secret === req.headers["x-appwrite-session"]);
    const user = users.find((u) => u.$id === caller?.userId);
    const server = req.headers["x-appwrite-key"] === "simulation";
    const newSession = (u) => {
      const session = doc(randomUUID(), {
        secret: randomUUID(),
        userId: u.$id,
        clientName: "Browser",
        osName: "Local preview",
        current: true,
      });
      sessions.push(session);
      return respond(session, 201);
    };
    if (path === "/account/sessions/email" && m === "POST" && server) {
      const u = users.find((u) => u.email === params.email && u.password === params.password && u.status);
      return u ? newSession(u) : fail(401);
    }
    if (path.startsWith("/account")) {
      if (!user?.status) return fail(401, "user_session_not_found");
      if (path === "/account" && m === "GET") return respond(safe(user));
      if (path === "/account/prefs") {
        if (m === "GET") return respond(user.prefs);
        user.prefs = params.prefs;
        return respond(safe(user));
      }
      if (path === "/account/sessions")
        return respond({
          sessions: sessions
            .filter((s) => s.userId === user.$id)
            .map((s) => ({ ...s, current: s === caller })),
        });
      if (path.startsWith("/account/sessions/") && m === "DELETE") {
        const id = path.split("/").at(-1);
        const n = sessions.findIndex(
          (s) => s.userId === user.$id && (s.$id === id || (id === "current" && s === caller)),
        );
        if (n < 0) return fail();
        sessions.splice(n, 1);
        return respond({});
      }
      if (path === "/account/name") {
        user.name = params.name;
        return respond(safe(user));
      }
      if (path === "/account/password") {
        if (params.oldPassword !== user.password) return fail(401, "user_invalid_credentials");
        user.password = params.password;
        return respond(safe(user));
      }
      if (path === "/account/email") {
        if (params.password !== user.password) return fail(401);
        if (users.some((u) => u.email === params.email)) return fail(409);
        user.email = params.email;
        user.emailVerification = false;
        return respond(safe(user));
      }
      if (path === "/account/verifications/email/otp") {
        if (m === "PUT") {
          if (params.secret !== "654321") return fail(400);
          user.emailVerification = true;
        }
        return respond({});
      }
    }
    if (!server) return fail(403);
    const [, a, b, c, d, e, f] = path.split("/");
    if (a === "users") {
      if (!b) {
        if (m === "GET") return respond({ total: users.length, users: query(users, queries).map(safe) });
        if (params.email && users.some((u) => u.email === params.email)) return fail(409);
        const v = doc(params.userId, {
          email: params.email || "",
          name: params.name || "",
          password: params.password,
          labels: [],
          status: true,
          prefs: {},
          emailVerification: false,
        });
        users.push(v);
        return respond(safe(v), 201);
      }
      const v = users.find((u) => u.$id === b);
      if (!v) return fail();
      if (c === "sessions" && m === "POST") return newSession(v);
      if (c === "sessions" && m === "DELETE") {
        for (let i = sessions.length - 1; i >= 0; i--)
          if (sessions[i].userId === v.$id && (!d || sessions[i].$id === d)) sessions.splice(i, 1);
        return respond({});
      }
      if (m === "DELETE") {
        users.splice(users.indexOf(v), 1);
        return respond({});
      }
      if (c && (m === "PATCH" || m === "PUT") && ["name", "labels", "status", "password"].includes(c))
        v[c] = params[c];
      return respond(safe(v));
    }
    if (path.startsWith("/databases/transactions")) return respond({ $id: "tx", status: "committed" });
    if (a === "databases" && c === "collections" && Object.hasOwn(db, d) && e === "documents") {
      const col = db[d];
      if (!f && m === "GET") return respond({ total: col.length, documents: query(col, queries) });
      if (!f && m === "POST") {
        const docId = params.documentId;
        if (col.find((t) => t.$id === docId)) return fail(409);
        const v = doc(docId, params.data);
        col.push(v);
        return respond(v, 201);
      }
      const row = col.find((v) => v.$id === f);
      if (!row) return fail();
      if (m === "PATCH" || m === "PUT") Object.assign(row, params.data, { $updatedAt: date() });
      return respond(row);
    }
    console.warn("No local route", m, path.split("/").slice(0, 3));
    return fail();
  }
  const api = createServer((req, res) =>
    handler(req, res).catch((e) => {
      console.error(e.name);
      res.writeHead(500);
      res.end();
    }),
  );

  api.listen(port, "127.0.0.1");
  await once(api, "listening");
  return {
    env: {
      APPWRITE_ENDPOINT: `http://127.0.0.1:${api.address().port}/v1`,
      APPWRITE_PROJECT_ID: "sbh-sample",
      APPWRITE_API_KEY: "simulation",
      APPWRITE_DATABASE_ID: "sbh",
      APPWRITE_LEADS_COLLECTION_ID: "leads",
      APPWRITE_AUTH_ENABLED: "true",
      PUBLIC_ORIGIN: "http://127.0.0.1:5222",
      ADMIN_PASSWORD: "",
      ADMIN_EMAIL: "",
    },
    password,
    busyThread() {
      for (let i = 0; i < 104; i++)
        db.messages.push(
          doc(
            "bulk-" + i,
            { senderRole: "visitor", conversationId: "c1000", body: "Synthetic" },
            i / 60000,
          ),
        );
    },
    arrivals() {
      for (const kind of ["chat", "inquiry", "insurance"]) add(counter++, kind, 0);
    },
    async stop() {
      const closed = once(api, "close");
      api.close();
      api.closeAllConnections();
      await closed;
    },
  };
}
