# Run Guide — Swiss Behavioral Health

How to install, run, deploy and operate this project — including the admin
dashboard, the Appwrite backend, and where to change content.

**Related docs:** `docs/BUILD-PLAN.md` (scope/spec), `docs/BUILD-LOG.md` (what's
built + verified), `docs/APPWRITE.md` (backend runbook), `README.md` (overview).

---

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Install](#2-install)
3. [Environment configuration](#3-environment-configuration)
4. [Run in development](#4-run-in-development)
5. [Build & run in production](#5-build--run-in-production)
6. [Using the admin dashboard](#6-using-the-admin-dashboard)
7. [npm scripts reference](#7-npm-scripts-reference)
8. [Route map](#8-route-map)
9. [Where to change content](#9-where-to-change-content)
10. [HTTP endpoints](#10-http-endpoints)
11. [Appwrite backend](#11-appwrite-backend)
12. [Troubleshooting](#12-troubleshooting)
13. [Pre-launch checklist](#13-pre-launch-checklist)

---

## 1. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | **24** | Use the same major as CI, the VPS and the Dockerfile |
| npm | 10+ | ships with Node |
| Appwrite | production | Individual staff sign-in and data storage |

Verify:

```bash
node --version     # v24.x
npm --version
```

Use the existing Appwrite project for the VPS migration. Local development can use a file store.

---

## 2. Install

```bash
git clone --branch main https://github.com/swissbehavioral/main-web.git swissbehavioralhealth
cd swissbehavioralhealth
npm ci
```

Local development works with **no backend configured**: leads are saved to
`storage/leads.json` (created on demand, gitignored) and the admin panel uses a
shared password.

---

## 3. Environment configuration

```bash
cp .env.example .env
```

`.env` is gitignored. Never commit it.

| Variable | Required | Purpose |
|---|---|---|
| `SESSION_SECRET` | production | Preserve the existing value for sessions and encrypted insurance requests |
| `ADMIN_PASSWORD` / `ADMIN_EMAIL` | local only | Shared development login |
| `APPWRITE_AUTH_ENABLED` | production | Set to `true` for individual staff accounts |
| `APPWRITE_ENDPOINT` | production | Existing project HTTPS endpoint ending in `/v1` |
| `APPWRITE_PROJECT_ID` | production | Appwrite project ID |
| `APPWRITE_API_KEY` | production | Server-only key |
| `PUBLIC_ORIGIN` | VPS | Canonical HTTPS origin |
| `TRUST_PROXY` | local Nginx | Use `loopback` for the supplied single-proxy configuration |
| `APPWRITE_DATABASE_ID` | optional | Default `sbh` |
| `APPWRITE_LEADS_COLLECTION_ID` | optional | Default `leads` |
| `APPWRITE_ADMIN_EMAIL` / `APPWRITE_ADMIN_PASSWORD` / `APPWRITE_ADMIN_NAME` | optional | Used **once** by `npm run setup:appwrite` to create the first admin user |
| `LEADS_DIR` | optional | Absolute path for the local file store |
| `SITE_URL` | optional | Absolute origin used in `sitemap.xml` (defaults to the request origin) |

### ⚠️ Dev and production load `.env` differently

This trips people up, so it is worth stating plainly:

| Command | Loads `.env` automatically? |
|---|---|
| `npm run dev` | ✅ **Yes** |
| `npm run build` | ✅ Yes (Vite) |
| `npm start` (`node server.mjs`) | ❌ **No** |
| `npm run start:env` | ✅ Yes (`node --env-file=.env`) |

In production, inject secrets at runtime using the service manager. Startup
fails without the required signing secret, HTTPS Appwrite configuration and
individual staff authentication. Keep secrets off CI runners and outside the build.

---

## 4. Run in development

```bash
npm run dev
```

| | |
|---|---|
| URL | **http://localhost:5173** |
| Hot reload | ✅ client + server (edits to routes/loaders reload automatically) |
| Backend needed | ❌ none — file store + shared password are active by default |

Expose the dev server to your LAN/phone (useful for mobile testing):

```bash
npm run dev -- --host
```

Other useful dev commands:

```bash
npm run typecheck   # react-router typegen + strict tsc
```

> `npm run typecheck` regenerates `.react-router/types/`. If you add a route and
> TypeScript complains that `./+types/<route>` is missing, run it once.

---

## 5. Build & run in production

Follow the [VPS handoff](../deploy/vps/HERMES.md) for the first import,
the existing Appwrite project, systemd, Nginx, TLS, release checks, GitHub
Actions and rollback. See [Cloudflare](CLOUDFLARE.md) for the separate Worker.

Use `bash deploy/vps/ci.sh` in a clean Node 24 checkout without a local
`.env`. It installs both lockfiles and verifies the production build.
`npm start` runs `server.mjs` with the service environment. It defaults
to `127.0.0.1:3000`. Keep the app port private and terminate TLS at the
approved reverse proxy.

After setup, run `node deploy/vps/check.mjs "$SITE_HOST" --local` from
the host to test Node, then use `--edge` to test the local HTTPS vhost.
Omit the mode from a separate network after cutover. Check that `/healthz`
reports `provider=appwrite` with both `configured` and `reachable` true.

### Docker

The separate Node 24 Dockerfile binds to all interfaces inside the container.
For a host proxy, publish only to the loopback interface. Supply the production
settings through the container platform and verify its proxy trust boundary
independently. The systemd template assumes a direct host installation.

---

## 6. Using the admin dashboard

The admin area is the non-public part of the agreement: *"a secure,
password-protected admin panel where the Client can log in and view all leads,
inquiries and admissions received through the website."*

### 6.1 Getting in

| | |
|---|---|
| URL | `/admin` |
| If not signed in | Redirected to `/admin/login?redirectTo=/admin` |
| Session length | 8 hours (signed, httpOnly cookie) |
| Sign out | "Sign out" button in the admin header → `POST /admin/logout` |

### 6.2 Two ways to authenticate

**Option A — shared password (local development only)**

Set in `.env`:

```bash
ADMIN_PASSWORD=your-strong-password
ADMIN_EMAIL=            # optional: also require this email
```

Sign in with the password (leave email blank unless `ADMIN_EMAIL` is set).
Wrong credentials return `401` with *"Invalid password."* / *"Invalid email or password."*

**Option B — Appwrite Auth (required in production)**

```bash
APPWRITE_AUTH_ENABLED=true
APPWRITE_ENDPOINT=... / APPWRITE_PROJECT_ID=... / APPWRITE_API_KEY=...
```

Use existing Appwrite staff accounts in production. Manage access through
the authorized Staff & Access screen. The Appwrite API key belongs only on
the server.

### 6.3 The dashboard (`/admin`)

**Summary cards**

| Card | Meaning |
|---|---|
| Total leads | All leads ever received |
| Last 7 days | Leads created in the past week |
| New / unworked | Leads still in status `new` |
| Shown | How many rows the current filter returns |

**Filters** — a `GET` form, so the filtered view is a shareable/bookmarkable URL
(e.g. `/admin?kind=insurance&status=new&q=aetna`):

- **Search** — matches name, email, phone, message, insurer
- **Type** — All / General inquiry / Insurance verification / Live chat
- **Status** — All / New / Contacted / Qualified / Admitted / Closed

**Table columns** — Received, Type, Name, Contact (email + phone), Source
(which page the lead came from), Status, and a **View** link.

If a filter matches nothing, a "Clear filters" action resets the URL.

### 6.4 Lead detail (`/admin/leads/:id`)

Shows every captured field (type, received, name, email, phone, preferred
contact method, best time, reason, insurer, member ID, source page, referrer,
consent) plus the visitor's message and the internal reference ID.

**Workflow panel (right-hand side):**

1. **Status** — dropdown: `new → contacted → qualified → admitted → closed`
2. **Internal notes** — free text, saved with the status
3. **Save** — writes the update and returns you to the same page
4. **Call / Email** quick actions when the lead has a phone/email

Notes are internal only and never shown to visitors. **Do not record clinical or
health information in notes** — the store is not a clinical record system.

### 6.5 Provider & health indicator

The admin header always shows which store is live:

| Badge | Meaning |
|---|---|
| **Appwrite** (teal dot) | Leads are being written to Appwrite Databases |
| **Local file store** (amber dot) | No Appwrite credentials — writing to `storage/leads.json` |
| Amber warning banner | Appwrite is configured but **unreachable** (hover the badge for the reason) |

This exists so a misconfigured deploy is obvious instead of silently losing
leads. It mirrors what `/healthz` reports.

### 6.6 Security posture

- Every admin route requires a valid session; the layout loader redirects
  otherwise, and each child loader re-checks.
- All admin pages send `noindex, nofollow`.
- The visitor-facing live-chat widget and mobile call bar are hidden inside
  `/admin`.
- Passwords are compared in constant time; the cookie is `httpOnly`,
  `sameSite=lax`, and `secure` in production.
- Preserve the existing `SESSION_SECRET` and keep shared login disabled in production.

### 6.7 Admin code map

| Concern | File |
|---|---|
| Layout, guard, provider badge | `app/routes/admin.tsx` |
| Login + action | `app/routes/admin.login.tsx` |
| Logout | `app/routes/admin.logout.tsx` |
| Dashboard (list, filters, stats) | `app/routes/admin.dashboard.tsx` |
| Lead detail + update action | `app/routes/admin.lead.tsx` |
| Auth (both providers) | `app/lib/auth.server.ts` |
| Lead store facade | `app/lib/leads.server.ts` |

---

## 7. npm scripts reference

| Script | Command | What it does |
|---|---|---|
| `npm run dev` | `react-router dev` | Dev server with HMR on **:5173**. Loads `.env`. |
| `npm run build` | `react-router build` | Client + SSR bundles → `./build` |
| `npm start` | `node server.mjs` | Production server. **Does not** load `.env`. Set `PORT`. |
| `npm run start:env` | `node --env-file=.env server.mjs` | Production server **with** `.env` loaded. |
| `npm run typecheck` | `react-router typegen && tsc` | Generates route types, then strict type-checks |
| `npm run setup:appwrite` | `node --env-file=.env scripts/appwrite-setup.mjs` | Creates the Appwrite database, collection, attributes, indexes and optional admin user (idempotent) |

There is no test runner configured. Verification is done with `typecheck`,
`build`, and the manual checks in `13.

---

## 8. Route map

### Public pages (Exhibit A)

| # | Route | File |
|---|---|---|
| 1 | `/` | `app/routes/home.tsx` |
| 2 | `/about` | `app/routes/about.tsx` |
| 3 | `/team` | `app/routes/team.tsx` |
| 4 | `/licensing` | `app/routes/licensing.tsx` |
| 5 | `/treatment` | `app/routes/treatment.tsx` |
| 6–8 | `/treatment/:program` (`php`, `iop`, `op`) | `app/routes/program.tsx` |
| 10 | `/admissions` | `app/routes/admissions.tsx` |
| 11 | `/insurance` (verification form at `#verify`) | `app/routes/insurance.tsx` |
| 12 | `/contact` | `app/routes/contact.tsx` |
| 13 | `/faq` | `app/routes/faq.tsx` |
| 14 | `/resources`, `/resources/:slug` | `app/routes/resources.tsx`, `resource.tsx` |
| 15 | `/privacy` (Policy + Notice of Privacy Practices) | `app/routes/privacy.tsx` |
| 16 | `/terms` | `app/routes/terms.tsx` |

An unknown program slug (e.g. `/treatment/xyz`) returns **404** by design.

### Admin & non-public

| Route | Guard | File |
|---|---|---|
| `/admin` | session required | `routes/admin.tsx` + `admin.dashboard.tsx` |
| `/admin/leads/:id` | session required | `routes/admin.lead.tsx` |
| `/admin/login` | public | `routes/admin.login.tsx` |
| `/admin/logout` | action only | `routes/admin.logout.tsx` |

### Resource routes (no UI)

| Route | Purpose |
|---|---|
| `POST /api/lead` | Lead capture for every form + live chat |
| `GET /sitemap.xml` | Generated XML sitemap |
| `GET /healthz` | Uptime + provider probe |

Adding a page: create `app/routes/<name>.tsx` exporting `meta` and a default
component, then register it in `app/routes.ts`. Run `npm run typecheck` so the
`+types/<name>` import resolves.

---

## 9. Where to change content

All copy lives in typed data modules — you rarely need to touch JSX.

| I want to change… | Edit |
|---|---|
| Brand name, phone, email, address, map, notice bar, navigation, footer sitemap, page titles/descriptions | `app/data/site.ts` |
| The three levels of care (definitions, typical schedules, who it suits, FAQs) | `app/data/programs.ts` |
| Clinical/medical staff roster (name, role, credentials, licence no.) | `app/data/team.ts` |
| Licence + accreditation status | `app/data/licensing.ts` |
| FAQ groups | `app/data/faqs.ts` |
| Blog / resource articles | `app/data/resources.ts` |
| Privacy Policy, Notice of Privacy Practices, Terms of Use | `app/data/legal.ts` |
| Brand colours, fonts, textures | `app/app.css` (`@theme` tokens) |
| Lead form fields / insurance form fields | `app/components/lead-form.tsx` |
| Header, footer, notice bar, chat widget, mobile call bar | `app/components/*.tsx` |

Notes:

- **Add a program page**: append an entry to `programLevels` in
  `app/data/programs.ts` — the `/treatment/:program` route, the home/treatment
  cards, the footer sitemap and `sitemap.xml` all pick it up automatically.
- **Add a blog post**: append to `resourcePosts` in `app/data/resources.ts`.
- **Team roster**: entries are only published when `verified: true`. Until then
  `/team` shows a "roster pending verification" notice — this is deliberate so no
  unverified credential is ever displayed as fact.

---

## 10. HTTP endpoints

### `POST /api/lead`

The single endpoint behind the contact form, the insurance verification form and
the live-chat widget.

| Field | Required | Notes |
|---|---|---|
| `kind` | – | `inquiry` \| `insurance` \| `chat` (defaults to `inquiry`) |
| `name` | ✅ | 2–120 chars |
| `email` | ✅* | *at least one of email/phone required; format validated |
| `phone` | ✅* | |
| `preferredContact` | – | `phone` \| `email` |
| `bestTime` | – | inquiry only |
| `reason` | – | inquiry only |
| `message` | – | up to 2000 chars |
| `insurer` / `memberId` | – | insurance only |
| `consent` | ✅ | must be `on`/`true`/`1` |
| `source` | – | pathname the submission came from |
| `_hp` | – | honeypot; if filled the request is silently accepted and discarded |

Responses:

| Status | Body | Meaning |
|---|---|---|
| `201` | `{"ok":true,"id":"…"}` | Stored |
| `400` | `{"ok":false,"errors":{"email":"…"}}` | Validation failed (rendered inline) |
| `405` | – | Method not POST |
| `502` | `{"ok":false,"errors":{"form":"…call (656) 232-3504…"}}` | Storage backend unreachable |

```bash
curl -X POST http://localhost:5173/api/lead \
  --data-urlencode 'kind=inquiry' \
  --data-urlencode 'name=Jane Tester' \
  --data-urlencode 'email=jane@example.com' \
  --data-urlencode 'reason=Admissions' \
  --data-urlencode 'consent=on' \
  --data-urlencode 'source=/contact'
# {"ok":true,"id":"248eacdce08c2b9c"}
```

### `GET /healthz`

```json
{
  "status": "ok",
  "provider": "appwrite",
  "appwrite": { "configured": true, "reachable": true },
  "time": "2026-10-16T06:41:14.474Z"
}
```

Use this for uptime monitoring. `provider: "file"` means leads are going to the
local JSON file — acceptable for staging, not for production.

### `GET /sitemap.xml`

Generated from the route table + program levels + resource posts (19 URLs
currently). Excludes `/admin`, `/api/*` and `/healthz`.

---

## 11. Appwrite backend

For the existing production system, follow the [Appwrite migration
precautions](../deploy/vps/HERMES.md#3--keep-the-appwrite-backend-intact).
Keep the same backend and the exact signing secret. Provisioning scripts
belong to fresh, authorized environments. Review [Appwrite setup](APPWRITE.md)
before preparing a new project for development.

---

## 12. Troubleshooting

| Symptom | Cause → Fix |
|---|---|
| `EADDRINUSE` | Check the port owner with `lsof -iTCP:3000 -sTCP:LISTEN`. Resolve any conflict with its operator before starting the service. |
| Production redirects repeatedly | Verify `PUBLIC_ORIGIN`, the trusted proxy and forwarded Host and HTTPS scheme. |
| Production refuses to boot | Check Node 24 and the required service environment in `app/lib/http-security.server.ts`. |
| Login fails | Confirm an HTTPS origin, Appwrite endpoint, staff access and individual sign-in. |
| `Invalid email or password.` with shared password but no email set | `ADMIN_EMAIL` is set in `.env` and must match — or clear it to allow password-only login. |
| Form submits but returns `502` | The configured lead backend is unreachable. Check `/healthz` and the `APPWRITE_*` credentials/network. |
| Leads aren't in Appwrite | `APPWRITE_*` is empty, so the file store is active. Confirm `provider` in `/healthz` and check the startup log line. |
| `Cannot find module './+types/<route>'` | Route types are stale. Run `npm run typecheck`. |
| Stale content in dev | Restart `npm run dev`; Vite occasionally needs a restart after adding routes. |
| Build fails in `esbuild` / native install | Check Node 24 and run `npm ci` from the committed lockfile. |
| `esbuild` binary missing after install | Some npm configs skip postinstall scripts. Approve it (`npm approve-scripts esbuild`) or reinstall without the restriction. |
| Docker container loses leads on restart | Check the configured Appwrite project, database and collection IDs. |
| An unknown URL returns 404 | Correct — unknown paths render the 404 page (e.g. `/treatment/xyz`). |

Useful diagnostics:

```bash
lsof -iTCP:3000 -sTCP:LISTEN        # what's on the port
systemctl is-active sbh.service     # VPS service state
node deploy/vps/check.mjs "$SITE_HOST" --local
```

---

## 13. Pre-launch checklist

### Environment

- [ ] Existing `SESSION_SECRET` securely preserved and set on the host
- [ ] Appwrite Auth enabled with individual staff users
- [ ] `PUBLIC_ORIGIN` and `SITE_URL` set to the approved HTTPS origin
- [ ] `/healthz` confirms the expected Appwrite provider and reachability

### Content

- [ ] `app/data/team.ts` populated with **verified** staff (name, role, credentials, licence no.) and `verified: true`
- [ ] `app/data/licensing.ts` matches the real licence/accreditation status
- [ ] `app/data/programs.ts` reflects the levels of care actually licensed
- [ ] Insurance/payment wording checked on `/insurance`
- [ ] Hours of operation confirmed (`site.hours`)
- [ ] Privacy Policy / Notice of Privacy Practices / Terms reviewed by the Client (and counsel)

### Technical

- [ ] `npm run typecheck` → exit 0
- [ ] `npm run build` → exit 0
- [ ] All routes return the expected status codes (below)
- [ ] Admin login works over HTTPS; wrong password returns 401
- [ ] A synthetic inquiry reaches the dashboard on an isolated staging backend
- [ ] `/sitemap.xml` and `/robots.txt` reachable; `/admin` is `noindex`
- [ ] Emergency disclaimers visible (footer + Terms + FAQ)

### Manual verification script

From a separate network after cutover, run the read-only [public checks](../deploy/vps/check.mjs).

```bash
node deploy/vps/check.mjs "$SITE_HOST"
```

### Post-launch

- [ ] 1-month warranty window tracked (defect fixes, per agreement `3.6)
- [ ] SEO engagement started (6 months, keyword research + reporting, `4)
- [ ] Decide on the optional CRM/email lead integration (`3.1 — quoted separately)
- [ ] LegitScript website-standards review pass (`3.3)

---

*Last verified against the repo: `typecheck` and `build` both exit 0; all 16
public routes 200; `/sitemap.xml` 19 URLs; admin auth, lead capture and status
updates confirmed. See `docs/BUILD-LOG.md` for the full verification record.*
