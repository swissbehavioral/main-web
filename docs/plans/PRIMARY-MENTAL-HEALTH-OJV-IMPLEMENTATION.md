# Primary Mental Health and OJV — implementation plan

Historical plan. The [December review](../operations/SBH-DECEMBER-REVIEW.md) supersedes these launch instructions.

Prepared: 7 November 2026. Status: local implementation prepared following user approval; Appwrite records and deployment remain unchanged. See `../operations/MENTAL-HEALTH-OJV.md` for implementation and release notes.

## 1. Outcome and scope

Present SBH as a deliberately small, clinically focused center for personalized mental health and substance use treatment. An adult seeking help with anxiety, depression, trauma-related concerns, grief, or other emotional difficulties must recognize a relevant path without having a substance use diagnosis.

Carry this positioning through the homepage, desktop/mobile navigation, service pages, levels of care, therapy/family content, admissions, FAQs, contact options, footer, CMS, English/Spanish content, metadata and structured data. Preserve the treatment experience: personal clinical attention, wellness, appropriate family involvement, the Oldsmar clinical office and separately located Safety Harbor supportive lodging.

OJV belongs within the wider support story. SBH provides clinical care; joint coordination and nonclinical community connections must not be described as OJV clinical treatment or an established adult aftercare program.

This is an amendment to the existing site, not a replacement design or backend rewrite. Keep working authentication, staff permissions, leads, encrypted insurance submissions, notifications, chat, blog publishing and galleries.

## 2. Inputs and publication dependencies

### Confirmed direction

- Three treatment areas: Substance Use, Primary Mental Health, Co-Occurring Conditions.
- Initial primary mental health scope: adult assessment and individual therapy, with appropriate family involvement.
- Substance use diagnosis is not required for the primary mental health pathway.
- Psychiatric assessment and medication management depend on confirmed availability.
- Do not advertise primary mental health PHP or IOP without separate confirmation.
- Clinical care occurs in Oldsmar; supportive lodging is separately located in Safety Harbor and is for suitable participants.
- OJV collaboration is developing; specific adult activities and aftercare arrangements are not established.
- Continuum: blue → amber → green, three named areas, no numerical scale, overlapping care/support.
- User confirmed licensing work is “in progress” on 7 November. This does not confirm a submitted AHCA application, an active license, or current service availability.
- OJV logo and Liz’s continuum were supplied and reviewed on 7 November; see the asset review below. Receipt of the files does not resolve the client’s stated final wording/logo-use agreement with Liz.

### Required before the affected claims are published

| Input | Needed from | What it controls | Safe implementation meanwhile |
|---|---|---|---|
| Actual current availability of assessment, individual/family therapy and substance-use PHP/IOP/OP | SBH clinical lead | Available versus planned language and CTAs | Build page structure; avoid declaring services open |
| AHCA application category, preparation/submission stage and applicable entity/location | SBH | Exact AHCA listing | Describe application work as in progress without claiming submission or approval |
| Current DCF status, scope and license/reference if issued | SBH | Substance-use program claims and notices | Keep unresolved status explicit; do not infer approval from code |
| Psychiatric provider availability, assessment/medication scope and start date if known | SBH | Psychiatry section | Planned wording only; no booking or prescribing promises |
| Approved OJV asset, usage rules and collaboration wording | Liz/OJV and SBH | Logo and public collaboration statement | Prepare layout and text variant; no unapproved public logo |
| Liz’s source continuum and permission to adapt | Liz | Final labels, progression, attribution if requested | Prepare three-part accessible layout from written brief |
| Approved adult resource/continuing-support scope and coordination process | SBH/OJV | Concrete activities and introductions | Describe developing collaboration and possible resource identification, not a live service menu |

All other implementation work can proceed without waiting for optional marketing detail. Affected unconfirmed claims remain planned or unpublished until resolved. Do not add internal draft instructions or developer notes to public pages.

## 3. Findings from the current application

1. The homepage hero, global descriptor, about summary, footer and metadata emphasize substance use recovery/co-occurring needs; primary mental health is not a clear standalone entry point.
2. Navigation is defined in both `app/data/navigation.ts` and `app/data/site.ts`. Header/mobile/footer destinations must be updated together rather than adding one desktop link.
3. `/treatment` and `/treatment/php`, `/treatment/iop`, `/treatment/op` already exist. Preserve those URLs and explain treatment intensity there.
4. `app/data/programs.ts` marks program levels `licensed: true` and describes a licensed set. `app/data/licensing.ts` and `notice` in `app/data/site.ts` describe DCF approval as pending. Resolve this conflict against current client evidence.
5. The present licensing page has no AHCA entry. Do not replace DCF with AHCA or use a single generic approval status for all services.
6. The homepage combines CMS content with designed components. Fixed block positions and slot validation in `app/lib/page-copy.ts` protect layouts; careless section insertion can misalign saved edits.
7. New seed copy alone does not overwrite existing Appwrite-published content. Existing draft/published records and bundled fallback content must all be handled deliberately.
8. English/Spanish localization uses exact source-text lookup. Changed English text needs corresponding Spanish entries, including metadata, navigation, notices, FAQs and accessibility labels.
9. Existing FAQ answers say no medical information is collected and prohibit insurance IDs in any website form. The dedicated insurance form now requests patient/policy details. Correct this inconsistency within the FAQ/privacy cross-check; general inquiry/chat warnings remain distinct.
10. `PublicSchema` builds a public organization/page graph and uses a fixed main-domain origin. New pages need coherent breadcrumbs, canonical deployment handling and no invented partnership, accreditation or medical-service assertions.
11. OJV/continuum assets are now supplied in Downloads and reviewed below; they have not been added to public website assets.

## 4. Information architecture and navigation

Use explicit, short navigation groups. Preserve the existing left-aligned logo, insurance CTA priority, language switch behavior, accessible hover/focus menus and mobile layout.

| Group | Destinations |
|---|---|
| What We Treat | Substance Use; Primary Mental Health; Co-Occurring Conditions |
| Levels of Care | Overview; PHP; IOP; Outpatient |
| About & Support | About SBH; Our Team; Support Beyond Treatment; Licensing & Accreditation |
| Existing direct/utility links | Admissions; Resources; FAQs; Contact; language control; Verify Insurance |

The grouping can use the current dropdown mechanism; avoid adding a crowded row of every destination. Keep Contact with the existing informational links. On mobile, use clearly labeled accordion groups and retain Verify Insurance without shrinking the logo.

### Route map

| Route | Action | Purpose |
|---|---|---|
| `/` | Amend | Balanced positioning, three treatment areas, locations and OJV connection |
| `/what-we-treat` | New | Short overview separating presenting concerns from care intensity |
| `/what-we-treat/substance-use` | New | Alcohol/drug concerns and appropriate existing program links |
| `/what-we-treat/primary-mental-health` | New | Adult assessment/individual therapy pathway, no SUD diagnosis required |
| `/what-we-treat/co-occurring-conditions` | New | Coordinated care for both types of concern |
| `/treatment` | Retain URL; relabel Levels of Care | Explain PHP/IOP/OP as intensity, with service-specific availability |
| `/treatment/php`, `/treatment/iop`, `/treatment/op` | Amend | Remove ambiguity about which treatment areas each level serves |
| `/support-beyond-treatment` | New | OJV collaboration, continuum, family/community support boundaries |
| `/about`, `/admissions`, `/faq`, `/contact` | Amend | Consistent audience, next steps and locations |
| `/speak-with-admissions`, `/insurance`, `/verify-insurance` | Amend surrounding copy | Relevant contact paths without coverage promises |
| `/licensing` | Amend | Authority-specific status and applicability |
| `/gallery/office`, `/gallery/lodging` | Retain | Accurate clinical-office versus separate lodging context |

Add the explicit overview/detail routes before `/:page` in the React Router configuration. These URLs will not be served by the existing single-segment `/:page` catch-all. Use stable content IDs, real server loaders and existing locale-aware links. Do not repurpose `/treatment/:program` to mix conditions with levels of care.

## 5. Homepage composition

1. **Hero:** retain the client’s main “Small by Design. Personal by Nature.” wording and existing photography. Update the supporting positioning to name mental health and substance use together. Include a short adult therapy path without adding a long paragraph or enlarging the hero.
2. **Collaboration signature:** small OJV logo with the exact label “In collaboration with Operation Jack’s Village.” Place near the top within the hero’s supporting area, not as another navbar item or a second competing headline. Link to the fuller support page. Preview first; public asset/wording follows Liz’s approval.
3. **What We Treat:** three equal visual paths. Primary Mental Health gets equal prominence; each has one clear link to its own page. No diagnosis quiz or condition carousel.
4. **Clinical highlights:** retain personal attention and small setting. Scope any twice-weekly therapy statement to the confirmed program, rather than all outpatient therapy. Label 14 as supportive lodging capacity, not a cap on all SBH clients.
5. **About/approach and leadership:** adapt only the wording needed for the broader audience. Preserve approved biographies, credentials and unrelated client copy.
6. **Levels of Care:** distinct from the three treatment areas. Link to the existing program routes and make the primary mental health availability limitation explicit where needed.
7. **Therapies/wellness/family:** keep these connected as parts of personalized care, without implying identical schedules or access across every pathway.
8. **Setting:** show the Oldsmar clinical office and Safety Harbor supportive lodging as two locations. Keep selective image previews and separate galleries. Do not depict lodging as inpatient/residential treatment or required for individual therapy.
9. **Support Beyond Treatment:** concise three-part continuum and developing OJV context, linking to the full page; this is the main collaboration explanation, not a second generic social-proof strip.
10. **Admissions, insurance, FAQs and final contact:** inclusive entry points, accurate availability and neutral contact language.

Consolidate overlapping explanatory content where possible so the additional scope does not create repeated long sections. Preserve recognizable visual hierarchy and existing mobile image behavior.

## 6. Dedicated service page content

### Primary Mental Health

- Plain-language introduction for adults experiencing depression, anxiety, trauma-related concerns, grief and emotional difficulties; these are presenting concerns, not a website diagnosis.
- Explicit statement that a substance use diagnosis is not required.
- Clear available/planned service summary based on confirmed facts.
- Assessment and individual therapy as the initial offering; family involvement where appropriate and with suitable consent.
- Separate planned psychiatric assessment/medication-management area. Do not imply psychiatry is currently bookable or that medication will be prescribed.
- Explicit boundary: primary mental health PHP/IOP is not being advertised as available.
- What the first conversation and assessment process involve, without promising admission or clinical outcomes.
- Oldsmar treatment location; lodging only for suitable participants, not a default therapy package.
- Relevant FAQs, clinician/team links, contact/admissions options and contextual licensing link.

### Substance Use

- Alcohol and drug use concerns, individualized clinical attention, family and wellness context.
- Existing PHP/IOP/OP links with their verified scope and current status.
- Co-occurring and primary mental health cross-links without implying everyone has both.
- Supportive lodging suitability and location, continuing-care support boundaries.
- No new detox, inpatient, 24/7 medical monitoring or prescribing claims.

### Co-Occurring Conditions

- Clearly explain the coexistence of mental health and substance use concerns.
- Assessment-led planning and how the care team considers both concerns.
- Use only confirmed therapy/psychiatry capability; do not promise universal integrated psychiatric provision.
- Links to relevant treatment areas, appropriate levels, team, support and admissions.

### Shared design

Use a consistent service-page family with a clear intro, readable clinical content, service-status summary, compact next-step panel and relevant FAQs. Use authentic existing office/team photography as appropriate. Avoid another generic grid of identical cards, decorative icons that add no meaning, and modal-based reading of essential information.

## 7. Support Beyond Treatment and continuum

### Three-part content

| Part | Ownership | Content | Boundary |
|---|---|---|---|
| Clinical Care — led by SBH | SBH | Assessment, therapy and psychiatric services where available | Clinical treatment is not supplied by OJV |
| Transition & Continuing Support — coordinated together | Coordination being developed | Continuing-care planning, identifying suitable resources and agreed introductions | No automatic enrollment, guaranteed placement or established aftercare schedule |
| Community Connection & Wellbeing — nonclinical support | OJV and other suitable organizations | Appropriate education, family resources, participation and meaningful relationships | No claim that OJV currently runs adult SBH activities |

### Visual behavior

- Use a lightweight semantic HTML/CSS three-part visual; no rasterized text, heavy animation library or numeric scale.
- Blue, amber, green are limited to the continuum’s accents. Keep the rest of the site in the SBH palette; retain the approved OJV asset’s original colors.
- Desktop: connected, visibly overlapping areas rather than a rigid discharge arrow. Mobile: vertically stacked areas with connecting treatment/support relationship and clear ownership labels.
- Explain in visible text that clinical care and community support can overlap; people do not necessarily move through a fixed sequence or graduate out of care.
- Dark readable text on pale accents, accessible contrast, keyboard-operable links, reduced-motion support. Essential explanation remains visible without hover.
- Include approved source attribution if Liz requests it after reviewing the attachment.

### Collaboration boundaries

Use “developing collaboration” context for arrangements not finalized. Do not invent activities, fees, eligibility, transport, schedules, capacity or outcome claims. Do not describe OJV as a licensed SBH clinical department, a clinical co-provider, or an adult program on the strength of its public website. Do not embed OJV forms, trackers or automatic referrals. Link visitors to SBH admissions for current arrangements; any external OJV link is clearly labeled.

## 8. Availability, licensing and factual consistency

Create a small shared service/status model separate from long-form CMS copy. Distinguish available, planned and not offered; store applicability and client-confirmed review information. Use the model for status summaries and to validate published claims, rather than treating the existing boolean `licensed` as sufficient evidence.

AHCA and DCF must have separate records describing only their verified scope and status. Retain the separate LegitScript status and avoid certification badges or approval implications. Do not infer applicability, licensure or an exemption from a clinician’s credentials or from another facility’s website.

Replace the blanket DCF notice only after reconciling actual service availability: a single “coming soon” statement may incorrectly suggest all therapy is unavailable, while an unqualified treatment CTA may incorrectly suggest planned services are open. Use one compact accurate notice linked to `/licensing`, not multiple warning bars.

Check visible copy, CMS draft/published copy, bundled fallback pages, Spanish, meta descriptions, structured data, FAQ answers and program labels for consistency. Internal operational review information belongs in documentation/admin context, not public implementation notices.

## 9. Admissions, contact, insurance and privacy

- Retain dedicated call/chat/general inquiry options on `/speak-with-admissions` and the separate insurance verification page.
- Change substance-use-only prompts to inclusive mental health/substance use language where applicable.
- Do not require a diagnosis or sensitive free-text history to choose a contact method.
- Default plan: reuse current contact/lead workflow; do not add a new sensitive “condition” field just for marketing attribution.
- Check that the page of origin is captured only through the existing approved source mechanism and not exposed in desktop alert text or public logs.
- Do not send lead, insurance or chat details to OJV automatically. Any future sharing/introductions need an agreed operational process and appropriate authorization.
- Benefits verification does not imply coverage for planned services, lodging or OJV support. Keep existing authorization and encryption intact.
- Correct FAQ claims about what the insurance form collects so they match the actual form and privacy policy.
- Preserve appropriate emergency guidance; do not portray chat, OJV or website inquiries as crisis monitoring.

## 10. CMS and Appwrite implementation

1. Inventory current published and draft records, IDs, slots and client edits before changing the seed shape. Take a restricted backup for restoration; do not commit submitted leads or credentials.
2. Assign stable document IDs to the new pages and register their designed templates so ordinary text edits cannot switch layouts.
3. For existing pages, use an explicit, repeatable migration mapping old slots to the new structure. Do not insert blocks and rely on array indexes shifting correctly.
4. Preserve draft and published states independently. Preserve client-customized unrelated text; change exact stock wording automatically only where unambiguous. Flag genuine conflicts for editorial resolution instead of silently replacing client edits.
5. Add new editable fields for the treatment areas and continuing-support text, with meaningful editor labels. Keep destinations, structural ownership labels, controlled status values and logo paths out of unrestricted prose editing.
6. Treat licensing/service status as controlled shared data with admin-only changes if editable in this release; it is not a free-form toggle available to every editor.
7. Ensure new pages are visible in the existing Pages library with sensible categorization; retain preview and publish workflows.
8. Update bundled fallback content as well as Appwrite records; an Appwrite outage must not revive old licensing claims.
9. Provide dry-run output listing record IDs and proposed changes; apply only after review. Avoid changing leads, staff, insurance or chat collections for this content amendment.
10. Test a second migration run is a no-op; keep a rollback record containing previous draft/published state.

## 11. English/Spanish, SSR and SEO

- Translate every new/changed public sentence and control, including the collaboration caption, continuum ownership labels, availability descriptions, FAQs, image alt text, contact prompts and metadata.
- Preserve proper names, license identifiers, organization names, stable slugs and source destinations. Do not let translated wording overstate availability.
- Keep query-based language switching consistent across new internal links and browser history. Check long Spanish labels at narrow widths.
- Use existing server loaders and metadata helpers. All essential page content and links must appear in initial HTML, not only after client JavaScript runs.
- Add unique titles/descriptions, correct canonical and English/Spanish alternates, breadcrumbs and sitemap entries for published pages.
- Amend organization/about text without inventing medical specialties, ratings, outcomes, partner accreditation or service availability in JSON-LD. Do not equate a developing collaboration to an established clinical partnership in schema.
- Keep admin/API routes excluded from public indexing. Review staging indexing/canonical handling before release so workers.dev is not inadvertently positioned as the primary domain.
- Validate that metadata comes from the rendered published content, not an older seed.

## 12. File-level implementation map

| Area | Existing files | Intended work |
|---|---|---|
| Routing | `app/routes.ts`; new overview/detail route modules | Explicit server-rendered treatment-area routes with correct 404 behavior |
| Content and editorial model | `app/data/site.ts`, `programs.ts`, `licensing.ts`, `faqs.ts`, `content-seeds.ts` | Broaden positioning, separate scope/status, add page content |
| Homepage | `components/original-pages/home.tsx`, `hero.tsx`, `statistics.tsx`, `programs-section.tsx`, `facility-experience.tsx` | New treatment-area entry points, scoped highlights, locations and support summary |
| New UI | New treatment-area/support page components and continuum component | Consistent designed templates and accessible responsive continuum |
| Navigation/footer | `app/data/navigation.ts`, `components/site-header.tsx`, `components/site-footer.tsx` | Same taxonomy across desktop/mobile/footer |
| Existing designed pages | `components/original-pages/*`, `components/contract-page.tsx` | Service, admissions, licensing and FAQ consistency |
| CMS safety | `lib/content-migrations.ts`, `content.server.ts`, `page-copy.ts`, template registry | Versioned migrations and preserved client edits |
| Contact paths | `routes/speak-with-admissions.tsx`, contact/lead form components | Inclusive copy, existing destinations and permission-safe workflows |
| Spanish | `app/locales/es.json`, shared locale helpers | Complete wording and metadata parity |
| SEO | `components/public-schema.tsx`, `lib/content-meta.ts`, `routes/sitemap.ts` | New page graph, breadcrumbs and indexing consistency |
| Styles/assets | `app/app.css`, approved public OJV asset | Scoped styling; no global theme override or large JS dependency |
| Verification/docs | `tests/*`, `scripts/test-page-layout.mjs`, release/context documents | Migration, rendering, language and claims regression checks |

Paths in this table are relative to the repository’s `app/` directory where the `app/` prefix is omitted for readability.

## 13. Ordered execution and review gates

| Phase | Work | Completion evidence |
|---|---|---|
| A. Baseline and inputs | Inspect logo/continuum attachments; capture current key pages; inventory CMS edits; build confirmed/planned service matrix | Source/asset register, approved factual distinctions and baseline screenshots |
| B. Information architecture | Finalize route map, nav grouping, page outlines, availability wording and location labels | Complete English content map; no unsupported primary mental health PHP/IOP claims |
| C. Content foundation | Add status data and new seeds; implement dry-run migration and template registration | Existing edits survive, draft/published separation and migration repeatability proven |
| D. Main experience | Implement service pages, homepage, navigation/footer and three-part support visual | Coherent desktop/mobile journey; approved client text preserved outside scope |
| E. Existing-page alignment | Update programs, therapy/family/admissions/contact/insurance/FAQ/licensing copy | Every entry path reflects the same audience, locations and status |
| F. Spanish and SEO | Translate all additions, verify SSR HTML, metadata, schema, alternates and sitemap | No untranslated changed UI; correct published routes and crawler-visible content |
| G. Integrated QA | Responsive, keyboard, performance, CMS edit/publish and form/chat regressions | Recorded passes and focused screenshots of changed areas |
| H. Client review and release | Review factual wording/assets and actual local/staging pages, then request deploy approval | Approved concrete build, rollback checkpoint, authorized target account/Worker |

No production deployment is authorized by this planning request. The prior release’s authorization does not automatically publish these new clinical/collaboration amendments.

## 14. Acceptance checks

### Visitor journeys

- Adult seeking help for anxiety/depression sees mental health in the first screen and reaches its dedicated page within two meaningful actions on desktop and mobile.
- That visitor can contact SBH without selecting a substance use diagnosis or a PHP/IOP level.
- Visitor seeking alcohol/drug treatment still finds existing program information, therapies, lodging and admissions easily.
- Visitor understands the difference between a presenting concern and treatment intensity.
- Every mental health PHP/IOP implication is removed unless separately confirmed; outpatient psychiatry is clearly planned if unavailable.
- Families understand involvement is appropriate/consent-based rather than automatic access to clinical information.
- OJV is visibly nonclinical in the community area; no invented adult activities or automatic aftercare enrollment.
- Office and lodging are distinguishable, and the 14-bed statement refers to lodging.

### CMS and regression

- Publishing a one-word edit on every changed designed page preserves layout, images and links.
- Old fixture records with customized copy survive migration; draft/public differences survive; rerun is safe.
- New pages support preview, publish, archive behavior and sitemap inclusion correctly.
- Existing admin login/roles, leads, chat, insurance encryption and notifications retain their behavior; no real patient data used for QA.
- Public content-service failure uses current safe fallback copy and does not expose a stack trace.

### Visual/accessibility/performance

- Review 360/393px mobile, tablet, 1280/1440px desktop and a wide desktop viewport. Check Spanish wrapping, dropdown pointer gaps, touch targets, no overflow or obscured CTAs.
- Essential content does not require hover; headings, focus order, keyboard menus and continuum reading order are coherent.
- Verify contrast for amber/green accents and status text; color alone never conveys ownership or availability.
- Logo has meaningful alt text, reserved dimensions and no unnecessary third-party requests.
- Measure homepage LCP/CLS against the captured baseline with the same conditions. Preserve hero image priority; keep below-fold support visuals lightweight and respect reduced motion.
- Run typecheck, build, existing tests and targeted migration/SSR/layout tests; add tests for meaningful behavior rather than static class names.

### Release checks

- Verify the approved account/Worker and bindings before deployment; do not touch production DNS or attach a custom domain without explicit instruction.
- Confirm planned-service and collaboration wording in both languages, rendered HTML, sitemap and schema.
- Check public pages return success and private admin routes still require authentication.
- Record deployed commit/version, review screenshots and recovery procedure in the project context documentation.

## 15. Sources and interpretation

The client’s supplied brief is the authority for desired SBH positioning. Public references are used for information organization, not evidence of SBH services or permission to use another organization’s assets.

- AHCA Health Care Clinics: https://ahca.myflorida.com/health-quality-assurance/bureau-of-health-facility-regulation/hospital-outpatient-services-unit/health-care-clinics.html — official context for clinic licensure; does not establish SBH’s category, application status or approval.
- AHCA applications: https://ahca.myflorida.com/health-quality-assurance/hqa-applications-for-licensure.html — separate application categories reinforce the need for the client’s exact application details.
- OJV: https://operationjacksvillage.org/ — public youth/family orientation does not establish adult SBH support arrangements. Exact collaboration terms remain dependent on SBH/Liz approval.
- Tampa Bay Recovery: https://tampa-recovery.com/ — reference for separating programs, therapies and mental health in navigation; do not import its conditions list or services.
- Tranquil Shores: https://www.tranquilshores.org/ — reference for connecting care, team, environment and continuing support; do not import schedules or outcomes.
- Footprints Beachside: https://footprintsbeachside.com/ — reference for a small-center treatment/environment story and clear next steps; do not import capacity, coverage or amenities.

## 16. Supplied asset review and final adaptation specification

Reviewed on 7 November 2026:

| Asset | Location | Native dimensions | Intended use |
|---|---|---|---|
| Continuum reference | `/Users/fidaali/Downloads/the SBH-OJV CONTINUUM.png` | 624 × 324 px | Reference for the relationship and color progression; rebuild as accessible HTML/CSS |
| OJV mark | `/Users/fidaali/Downloads/OJV+2026+SOCIAL+MEDIA+ICON.webp` | 165 × 87 px | Small collaboration mark beside the full organization name |

### Continuum interpretation

The source has a blue clinical area managed by SBH, amber transition/collaboration overlap, and green nonclinical area managed by OJV. It also includes a −10 to +10 scale, a central zero/pivot point, risk-stratification language and an optimization label.

Follow the client’s written directions when adapting it:

- Retain the blue–amber–green progression and the concept of overlap.
- Replace the source labels with exactly the three client-specified titles and ownership lines in section 7.
- Omit the numerical axis, tick marks, zero and pivot-point marker. Do not reproduce a risk score, diagnostic assessment or clinical decision scale.
- Use the audience-facing title “Support Beyond Treatment”; explain the relationship in ordinary language rather than “pathology” or “optimization.”
- Do not label all community support as exclusively managed by OJV: the brief includes other suitable community organizations and arrangements still being developed.
- Display overlapping transitions and an explicit sentence that care and support can occur together. Do not portray the center as discharge or a required handoff away from clinical care.
- Recreate text as selectable, translated HTML. Use subtle connected color areas, with no animated patient marker, progress percentage, implied score or compulsory one-way journey.
- On mobile, stack the three areas in the same reading order; preserve ownership and overlap explanations without requiring horizontal scrolling.

### OJV mark placement and quality

The supplied image is a small raster mark with a white background and thin dark edge. Its lifesaver and flag-styled lettering contain red and blue; retain the supplied artwork rather than recoloring or redrawing it to fit SBH’s palette. Its original colors are an asset-specific exception; do not introduce them into the site theme.

- Preview on a white surface with its original aspect ratio, without an added decorative badge or a box competing with SBH’s identity.
- Aim for approximately 72–82 CSS pixels wide (38–43 px high) near the hero support text, alongside “In collaboration with Operation Jack’s Village.” Use responsive wrapping so the caption stays readable on small screens.
- Native width 165 px supports roughly 82 CSS px at 2× density. Do not enlarge it into a main header logo, a large partner banner or a blurry full-width image.
- If a larger treatment is desired, obtain an approved higher-resolution or vector asset; the current file is sufficient for the proposed small placement.
- Give the collaboration link a complete accessible name using the organization’s written name; do not rely on readers decoding the graphic. Avoid repeating its name twice to screen readers when adjacent linked text already names OJV.
- Reserve image dimensions to prevent layout shifts. Self-host the approved file; no external embed, tracking or new image-generation dependency is required.
- Keep SBH’s navbar logo as the primary identity. Link the collaboration signature to `/support-beyond-treatment`, not to a clinical booking flow or an automatic external referral.

### Remaining factual inputs

The asset inspection is complete. Service availability, the exact AHCA application stage/category, current DCF scope/status and final SBH/Liz collaboration wording/logo-use agreement remain separate publication inputs. They do not prevent local implementation of the page structure and reference-based visual, but they must govern the public claims. No fabricated adult OJV activity list or current psychiatry offering should be filled in to complete the layout.

Next implementation step: build the routes and shared content foundation from phases B/C, then implement the homepage/service/support experience using these asset specifications. Review the concrete result before deployment.


## 17. Recommended corrections included in implementation scope

These are recommendations from the technical/content review, in addition to the client’s requested additions. Implement the consistency, usability and technical corrections as part of the amendment. Where the correction depends on a clinical, licensing or collaboration fact, use confirmed evidence before publishing the affected claim; do not guess.

| Correction | Reason | Implementation and acceptance |
|---|---|---|
| Resolve the contradictory program/licensing statements | Program data currently implies confirmed licensure while the public licensing page says pending | Replace the single licensed boolean as the source of public availability with authority-specific licensing and service-specific availability. Audit pages, CMS records, translations, notice, metadata and fallback content together. Publish no active-license claim without confirmation. |
| Separate “application in progress” from “application submitted” | The user confirmed only “in progress” | Record that wording without implying a submitted AHCA application or approval. Add category, submission date/reference or issued license only when supplied and verified with SBH. |
| Avoid a blanket “Coming Soon” message if some services are available | A global notice can incorrectly close the door to individual therapy, while removing it can imply every program is open | Derive one concise notice from confirmed service status. Put detailed authority/scope information on the licensing page. Do not remove required clarity merely to improve presentation. |
| Preserve the tagline but broaden the supporting descriptor | The established identity can remain while making the new audience immediately visible | Retain “Small by Design. Personal by Nature.” Use a proposed supporting descriptor such as “Personalized mental health and substance use care in Oldsmar,” adjusted for planned/current availability. Keep this proposed wording subject to ordinary client editorial review. |
| Do not promise twice-weekly therapy to every client | A program-specific frequency can be misleading for assessment/individual outpatient therapy | Qualify the statement by its confirmed program. Describe other therapy frequency as individually agreed where confirmed. Do not invent a new schedule or imply identical programming across all pathways. |
| Define 14 beds as lodging capacity | Visitors may mistake it for a cap on all patients or a residential treatment license | Associate the number with supportive lodging in Safety Harbor. Do not describe 14 as clinical caseload, inpatient beds or a limit on adults receiving individual therapy. |
| Describe two locations without implying treatment happens at the lodging property | The office and housing are distinct parts of the experience | Label Oldsmar as the clinical office and Safety Harbor as supportive lodging in copy, galleries, contact details and any relevant structured data. Do not assign the office street address to lodging. |
| Remove unsupported precision about the journey between locations | A fixed two-minute drive is traffic-dependent and unnecessary for understanding the service | Prefer “a short drive from the Oldsmar clinical office” unless the client specifically approves the existing approximate journey claim. Do not imply transport is provided. |
| Make lodging optional and suitability-based | Someone seeking outpatient mental health therapy should not infer that housing is compulsory or automatically included | Explain clinical suitability, availability and separate location without inventing eligibility rules, fees, transport or insurance coverage. Retain lodging prominently in the wider treatment story. |
| Keep treatment-area pages and level-of-care pages distinct | A shared “treatment” menu alone conflates concerns with intensity | Use What We Treat versus Levels of Care throughout navigation, breadcrumbs, overview content and footer. Link relevant routes without assigning all three levels to primary mental health. |
| Keep the initial mental health scope narrow and accurate | Listing conditions can accidentally become a claim of specialist programs | Use the client’s specified adult presenting concerns. Do not add bipolar disorder, OCD, eating disorders, psychosis, adolescent services or specialist trauma modalities merely because reference centers list them. |
| Present psychiatry as planned until availability is confirmed | “Where available” can be too ambiguous if the service is not available at SBH yet | Use a clearly labeled planned-service statement and a neutral admissions inquiry. Do not offer a psychiatry booking button, prescribing promise or guaranteed medication management. |
| Present the OJV relationship as developing | A logo and an unqualified collaboration heading could imply established adult services | Retain the client’s requested collaboration caption, with nearby or linked explanation of the developing scope. Final wording/logo use follows SBH/Liz agreement; no activity schedule or automatic aftercare enrollment. |
| Replace clinical jargon and the source scale in the public continuum | “Pathology,” “optimization,” a −10/+10 score and a pivot point can imply diagnosis, ranking or a compulsory handoff | Use the client’s plain-language titles, remove scale/ticks/pivot and explain overlapping care. Do not imply that community participation replaces treatment or predicts recovery. |
| Avoid describing OJV as the exclusive community-support provider | The brief includes other community organizations and adult arrangements are still being agreed | Attribute the nonclinical area to OJV and other appropriate resources. SBH retains clinical responsibility; shared coordination is not a shared clinical license. |
| Use the supplied OJV mark at a size it supports | Enlarging a 165 × 87 raster asset will look blurred | Use approximately 72–82 CSS px width with written organization name. Preserve original artwork. Obtain a larger approved asset only if a larger presentation is required; do not upscale or generate a substitute logo. |
| Avoid repeating the same three-area explanation across the homepage | Additional content could lengthen the site and recreate earlier repetition issues | Keep one short treatment-area introduction and one support-continuum summary on the homepage, each linking to substantive dedicated pages. Consolidate overlapping copy without silently rewriting unrelated client text. |
| Correct FAQ statements about online data collection | Current blanket prohibitions/no-health-data claims conflict with the dedicated insurance form | Explain that general inquiries/chat should exclude sensitive records and identifiers, while the dedicated verification form requests specified patient/policy information. Align FAQs, consent copy and privacy policy with actual handling; do not claim website-wide clinical-record functionality. |
| Keep benefits review separate from coverage promises | New services and lodging may have different payment/coverage arrangements | Do not imply that verification establishes eligibility, authorizes treatment, covers planned psychiatry or includes housing/OJV support. Preserve the existing coverage-review process and authorization. |
| Avoid adding diagnostic marketing fields or automatic OJV sharing | These are unnecessary for the requested visitor journey and would expand sensitive data handling | Reuse current leads/contact flow. No mandatory diagnosis dropdown, OJV forwarding, new external trackers or partner access to the dashboard. A future agreed introduction process is a separate operational scope. |
| Make publishing and outage behavior agree | Updating seeds alone leaves stored CMS copy unchanged; older fallbacks can revive obsolete claims | Migrate drafts and published records independently, preserve client edits, verify fallback content and test repeatability/rollback. A one-word CMS edit must keep the designed layout. |
| Translate the complete change rather than only page bodies | Exact-match Spanish lookup can silently leave changed English text untranslated | Include navigation, statuses, collaboration caption, continuum labels, FAQs, alternative text and SEO metadata. Check narrow-screen Spanish wrapping and factual equivalence. |
| Align metadata/schema with actual services and release domain | Search engines must not see broader claims than visitors; previews should not compete with the main site | Use truthful published content in server-rendered metadata and schema. Check canonicals, alternates and preview indexing deliberately for the authorized release target. Do not add invented ratings, credentials or partnership properties. |
| Keep the visual addition lightweight | The project already has performance and mobile-layout requirements | Use semantic HTML/CSS, reserved image dimensions and existing assets/components. Avoid a heavy graph/animation library, rasterized continuum text or a hero animation that increases LCP/CLS. |

### Implementation handling

- Include every applicable correction above in the phase checklist and final QA report; it is part of the planned work, not a list of optional future improvements.
- Technical consistency and usability corrections can be implemented locally within this amendment. Preserve unrelated client-approved wording and biographies.
- For factual conflicts, record the confirmed resolution and affected surfaces before publishing. Pending confirmation does not justify replacing a claim with another unsupported claim.
- Review final English/Spanish wording and the actual rendered page together. Final logo/collaboration approval, service availability and licensing evidence remain factual publication gates from the client brief, not a requirement to stop all implementation work.
- Do not deploy from this planning request. Present the completed, tested amendment for review and request deployment approval for the specified account/Worker.


## 18. Implementation checkpoint — 7 November 2026

The approved amendment is implemented locally. New treatment-area routes and support page, shared homepage/nav/footer changes, licensing/availability corrections, Spanish content, SSR metadata/breadcrumbs, CMS compatibility adapter and scoped continuum styling are in place. The compatibility adapter upgrades records on read without writing to Appwrite and preserves independent drafts/publication. A read-only migration preview and operational release/rollback notes are provided. Final service-status facts and Liz’s final wording/logo-use agreement remain publication inputs; the local design uses the supplied artwork for review. Deployment is a separate approval step.

## 19. Follow-through — 8 November 2026

The current completion and exception register is `../operations/MENTAL-HEALTH-OJV-ACCEPTANCE.md`, including section 17 recommendations. Later user direction simplifies dropdowns to service choices only and moves supporting treatment information into disclosures. Spanish FAQ schema, program heading hierarchy and contextual FAQ/support links have also been corrected. Remaining factual inputs and release-only checks are explicitly recorded there.
