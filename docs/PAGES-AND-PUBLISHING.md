# Pages and publishing

Updated 26 December 2026 for the v8 review. The original contract list below is followed by the current public care pages.

## Contract pages

| Exhibit A | Page | URL |
|---|---|---|
| 1 | Home | `/` |
| 2 | About Us | `/about` |
| 3 | Our Team | `/team` |
| 4 | Licensing & Accreditation | `/licensing` |
| 5 | Treatment overview | `/treatment` |
| 6 | PHP | `/treatment/php` |
| 7 | IOP | `/treatment/iop` |
| 8 | Outpatient | `/treatment/op` |
| 9 | Previous program template, withdrawn from public view | `/treatment/additional-program` |
| 10 | Admissions | `/admissions` |
| 11 | Insurance & Payment | `/insurance` |
| 12 | Contact & Location | `/contact` |
| 13 | FAQ | `/faq` |
| 14 | Resources / Blog | `/resources` |
| 15 | Privacy Policy & Notice of Privacy Practices | `/privacy` |
| 16 | Terms of Use | `/terms` |

## Public care pages

- The homepage links to Detox Coordination, PHP, IOP and OP in that order. `/treatment/detox-coordination` describes coordination with a separate provider. It does not promise on-site detox.
- `/what-we-treat` groups the educational guides under Alcohol Addiction, Drug Addiction and Co-Occurring Mental Health. The old standalone primary mental health page remains withdrawn.
- `/treatment-experience` contains the clinical, wellness, family and sample-week details. The homepage links directly to `#clinical`, `#wellness`, `#family`, `#life-beyond-addiction` and `#week`. Each anchor also works with `?lang=es` before the fragment.
- The homepage gallery links to `/gallery/office` and `/gallery/lodging`. See [the photo inventory](PHOTO-INVENTORY.md) for the full placement guide.

## Editing

Open `/admin/content` as an administrator or manager. Choose an existing page or **Create blog post**. The block editor supports paragraphs, headings, lists, quotations, and notices, with reordering and previews.

**Save draft** keeps changes private. **Preview saved draft** requires authorized staff access and sends no-store headers. **Publish changes** requires explicit confirmation. Articles marked for review cannot be published. Published articles appear in Resources and the sitemap. Unpublish and archive remove public visibility; restore retains the content.

Existing page layouts and wording render by default through `app/components/original-pages/`. Initial editor content comes from existing source data in `app/data/content-seeds.ts`. Only an explicit publish sets `customized: true` and applies edited content. Saving a draft alone preserves the original public page. Contract page URLs cannot be archived or removed through this editor.

### Editing the treatment experience

Select the page in **Website → Pages**, then choose the section. Each clinical or wellness topic has individual text fields. In **Sample PHP week**, choose a weekday and edit its six sessions. Switching days keeps unsaved changes. Search covers all five days. Empty entries prevent saving. The weekday order and times stay fixed. Use the saved draft preview to verify your changes in context.

The week describes an illustrative PHP schedule only. Keep the approval and facilitator availability notes with it. Do not infer IOP, outpatient or Saturday schedules from the sample.

## Storage and verification

The private Appwrite `content` collection stores separate draft and published JSON snapshots. Setup: `npm run setup:content`. Local development without Appwrite uses `storage/content.json`; it is intended for one process. Never silently fall back to files when configured Appwrite is unavailable.

Use `npm test`, `npm run test:public`, `npm run test:workspace` and `npm run test:content` to exercise the public pages and publishing workflow with local data. Public reads from the Appwrite-connected preview succeeded. Live Appwrite publishing writes have not been tested: automatic review rejected creating remote test staff accounts and temporary published content. Do not bypass that rejection.

## Content requiring client confirmation

The Team page contains six individual biographies. Choose the person’s section in the editor, separate paragraphs with a blank line and preview the saved profile before publishing the Team page. Published names, roles and credentials also appear in the homepage carousel. A name or role explicitly edited on the homepage takes precedence on that page. Alaa Barhoom’s card shows her initials pending her photo. See the [photo inventory](PHOTO-INVENTORY.md#staff-portraits).

Verify changes to licensing, staff credentials, service locations, insurance participation, costs and the privacy notice with the client. Website structure alone cannot establish [LegitScript certification](https://www.legitscript.com/certification/addiction-treatment-certification/).

Privacy update (October 25, 2026): `/privacy` now documents the actual website storage and processing. The separate healthcare notice is a draft requiring SBH's legal entity, privacy contact, effective date and confidentiality review. Cookie preferences can be reopened from the footer; optional Maps is off without consent. Google Fonts delivery remains separately disclosed. Change the consent version and request fresh choices if optional purposes change. Contract-page rendering recovers from CMS outages using an in-memory published snapshot or bundled page; admin operations and submitted records still require the configured backend. Run `node scripts/test-content-outage.mjs` to verify this distinction without contacting Appwrite.

### Editing text without replacing the design
Existing website pages now always retain their designed components. Publishing a word change no longer selects a generic block template. Edit the title, introduction, section labels and existing body text, then save and open **Preview saved draft** to see the real page before publishing. Section order, block types/count, list line counts, forms, destination URLs and styles are protected. The blog editor remains flexible.

Developers: `customized` indicates published text changes only; it must never select a different layout. Keep baseline page slot identities/order stable or provide an explicit migration. `npm test` includes layout and text-rendering regression coverage for all designed pages. Changes to the v8 homepage copy use `app/data/experience-revisions.ts` and `app/lib/care-migration.ts` on read to match earlier fields to their current positions. Draft and published records stay separate. The isolated `scripts/test-content-local.mjs` checks the real draft/publish workflow without remote writes. Longer copy can naturally change line wrapping, but publishing must preserve the page template and components.

The shared UI layer now includes shadcn/ui Calendar/Button/Popover components and an Aceternity Background Gradient adapted to SBH colors. Public sections alternate stronger brand and neutral backgrounds; solid brand CTAs use white text. Admin date fields remain normal named ISO form values, with inclusive America/New_York filtering. `node scripts/test-admin-date-filters.mjs` verifies filtering and CSV behavior against the isolated file-store server on 5182. Invalid/reversed ranges are reported rather than widening exports.
