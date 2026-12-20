# Primary Mental Health and OJV amendment

Historical record. Use the [December review](SBH-DECEMBER-REVIEW.md) for the current service scope.

Local implementation prepared 7 November 2026. Review against `docs/plans/PRIMARY-MENTAL-HEALTH-OJV-IMPLEMENTATION.md`.

## Public experience

- `/what-we-treat` and its substance-use, primary-mental-health and co-occurring-conditions child pages separate presenting concerns from `/treatment` levels of care.
- `/support-beyond-treatment` explains the developing OJV collaboration, nonclinical boundaries and overlapping clinical/community support.
- Homepage, desktop/mobile navigation, footer, admissions/contact/insurance paths, FAQ, licensing and program content reflect the broader audience.
- Psychiatry remains planned. Primary mental health PHP/IOP is not advertised as available. DCF/AHCA work is described without claiming an issued license or submitted AHCA application.
- Existing tagline and supplied biographies remain intact. Clinical-office and separate lodging locations remain Oldsmar and Safety Harbor.
- OJV artwork is the supplied 165 × 87 file, displayed small with its written name. The continuum is semantic HTML/CSS with a scoped amber/green exception; no numeric risk scale, animation dependency or external embed.
- All new core care text and UI are translated into Spanish. New page loaders, metadata, breadcrumbs and sitemap use the existing SSR/localization system. Public workers.dev responses receive a noindex header; admin/API restrictions stay stricter.

## Content compatibility

`app/data/care-migration.ts` contains only pre-amendment stock website content and explicit slot mappings. It is server-used by `app/lib/care-migration.ts` through `content.server.ts`.

The adapter projects old saved draft/published documents onto the new templates independently. Exact stock fields receive updated wording; client-edited fields are retained. Every previous slot has a mapped destination. Older restored-section schemas are supported. No Appwrite writes occur on reads. New page seeds are available through the existing CMS fallback/Pages library and use the usual preview/publish controls.

Read-only inventory:

```sh
node scripts/preview-care-migration.mjs
```

To inspect an authorized, restricted `ContentRecord[]` backup without writing it:

```sh
node scripts/preview-care-migration.mjs /absolute/path/to/content-backup.json
```

The output lists IDs, draft/published state, block counts and change indicators only. It does not print content, credentials or submitted personal data.

Before a release, take an authorized restricted backup of affected Appwrite content rows and review client-customized wording against the new service-status statements. The adapter deliberately preserves custom copy; it cannot independently verify clinical or licensing assertions in that copy. If staff save/publish a migrated document, it is stored in the new shape. A rollback after such saves must restore the corresponding backed-up records as well as the earlier code. Do not assume reverting code alone reverses later CMS edits.

## Publication review

SBH still needs to confirm actual service availability, exact AHCA category/stage and current DCF status. Final OJV wording/logo-use agreement with Liz remains as stated in the client brief. The local preview includes the supplied mark for design review; this does not establish final publication approval.

No clinical records, patient submissions, staff access, chat records, insurance collections, Cloudflare bindings or domains were changed for this amendment. No automatic sharing with OJV or new third-party tracking was introduced.

## Verification

- `npm run typecheck`
- `npm test` includes existing behavior tests plus all 20 designed-page edit/layout checks and care migration/Spanish checks.
- `npm run build`
- Synthetic server-rendered route checks in both languages; new sitemap paths and unknown-path behavior.
- Browser review of desktop and mobile navigation, mental health page, support continuum and homepage.

No deployment or push is included in this implementation request. Present the concrete local version for review before committing/releasing.

### Local verification results

Typecheck and production build passed. The existing 39-test suite passed, and the added preview-indexing test passed separately. All 20 designed pages passed editable-field/layout checks. Care migration checks preserved each legacy slot, historical schemas, client-edited titles and independent draft inputs; repeating the migration was safe. The read-only inventory reported nine affected existing documents and no record writes.

19 public destinations returned HTTP 200 with server-rendered content in both English and Spanish (38 checks); new paths appeared in the sitemap. Browser checks verified Spanish mobile treatment navigation, keyboard Enter/Escape behavior, and the longer Spanish desktop navbar at 1100px. The support page had no horizontal overflow at 360, 768, 1440 and 2560px; the primary mental health page also fit 393px. Local browser review used the built site at port 5188 with Appwrite disabled and isolated storage. No real inquiries were submitted. No numeric LCP improvement is claimed; no new animation/graph dependency was added.

Review images: `docs/design-preview/mental-health-home.png`, `ojv-continuum.png`, `mental-health-mobile-menu.png`.
