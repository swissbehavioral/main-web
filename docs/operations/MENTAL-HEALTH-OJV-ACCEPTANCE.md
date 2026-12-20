# Mental health and OJV requirements audit

Historical record. The [December review](SBH-DECEMBER-REVIEW.md) supersedes this audit for publication.

Reviewed 8 November 2026 against the client’s six-part brief. This records implementation, not a certification of clinical availability or permission to publish partner branding.

| Requirement | Implementation evidence | Result |
| --- | --- | --- |
| Broader positioning | Homepage hero and What We Treat describe mental health and substance use, individual attention and separate supportive lodging. Anxiety, depression, trauma-related concerns and grief appear in the primary mental health pathway. | Implemented |
| Three treatment areas, separate intensity | Navigation, homepage and footer link to dedicated Substance Use, Primary Mental Health and Co-Occurring Conditions pages. Levels of Care separately explains PHP, IOP and OP. | Implemented |
| Primary mental health scope | Dedicated page describes adult assessment, individual outpatient therapy, appropriate family involvement and no substance use diagnosis requirement. Psychiatry and medication management remain planned. Primary mental health PHP/IOP is explicitly not advertised as available. AHCA licensing work is described as in progress, not approved. | Implemented with availability to be confirmed by SBH |
| OJV collaboration | Small supplied logo and exact collaboration label link to Support Beyond Treatment. Homepage placement follows the later request to show it after hero photos/details and before What We Treat. Full page describes a developing collaboration. | Implemented; final wording/logo agreement with Liz remains external |
| Continuum | Three labeled stages identify SBH clinical leadership, joint coordination and nonclinical community support. Blue–amber–green progression, no numeric scale, explicit overlapping care and support. No established adult activity schedule or automatic data sharing is promised. | Implemented |
| Full treatment experience | Office, lodging, therapy, wellness and family sections remain connected. Oldsmar clinical care and separate Safety Harbor supportive lodging are distinguished in the hero, care pages, contact path and footer. FAQs address eligibility, psychiatry, OJV and locations. | Implemented |

## Gaps corrected during this audit

- General inquiry choices now explicitly include Primary Mental Health, Substance Use, Co-Occurring Conditions, Levels of Care, Supportive Lodging and Support Beyond Treatment. Existing admissions, insurance/payment and general-question choices remain.
- Contact guidance now distinguishes general inquiries/chat from the dedicated insurance verification form instead of contradicting its requested patient/policy fields. Spanish text updated too.
- The lead API already accepts bounded reason strings, and both persistence adapters retain the reason. No schema change or new diagnostic field is needed.

## Checks

- TypeScript checks passed.
- All 16 audited public routes returned HTTP 200 and server-rendered headings in English and Spanish (32 checks).
- All 40 existing tests passed, including insurance persistence and validation, access controls, translation and content protection.
- All 24 editable page layout checks passed. Care migration and Spanish core-care parity checks passed.
- Browser review confirmed the current homepage renders the broader positioning, all three pathways, OJV signature/continuum, scope qualification, separate locations and footer links.

No patient information or stored CMS content was changed. No deployment included. Final actual service availability, licensure status and Liz’s partner publication approval must come from the respective owners; code cannot establish those facts.

## Recommended corrections follow-through — 8 November

The recommendations in plan section 17 were reviewed against the implementation, including subsequent navigation changes.

| Recommendation group | Current disposition |
| --- | --- |
| Licensing contradictions, application stage, general notice, planned psychiatry and narrow adult scope | Implemented in shared care/program/licensing data. Actual availability and authority-specific facts remain SBH inputs. |
| Broader descriptor, therapy frequency, lodging capacity, separate locations, optional lodging and travel wording | Implemented. No fixed two-minute travel promise or uniform therapy schedule remains in current component/data sources. Historical migration baselines are intentionally retained. |
| Concern-versus-intensity taxonomy and repeated explanations | Implemented. Desktop/mobile menus share one definition, contain only the three relevant care choices, and omit duplicate overview entries. Admissions/insurance no longer repeat the treatment-area directory. Supporting treatment details use disclosure sections while retaining CMS copy. |
| Developing OJV scope, nonclinical ownership, overlapping continuum and original small logo | Implemented. Both logo placements use 78 CSS pixels with reserved aspect ratio. Final partner wording/use approval remains external. |
| Insurance privacy distinction, benefits-review boundaries and no automatic OJV sharing | Implemented. General inquiries and insurance collection have distinct guidance. No new partner forwarding or diagnostic requirement added. |
| CMS compatibility, safe fallback and translated copy | Existing migration and 24-page editing/layout checks cover preserved fields and draft boundaries. Current fallback seeds include the broader scope and planned-service distinctions. |
| Localized metadata and schema | Existing page metadata and graph retained. Fixed FAQ JSON-LD to translate the same CMS-mapped questions and answers shown to Spanish readers. Added a rendered-schema regression check. |
| Lightweight visuals and heading structure | Existing self-hosted assets and semantic continuum retained with no new dependency. Fixed standalone Levels of Care program headings from h3 to h2 without altering their visual styling. |
| Relevant FAQs and continuing-support paths on treatment-area pages | Added direct locale-aware links to the relevant FAQ group and Support Beyond Treatment from the next-step area. Answers remain on their dedicated page rather than duplicated into every service page. |

### Remaining release work and factual inputs

- Obtain SBH’s actual service availability and licensing details, and Liz/OJV’s final wording/logo-use agreement. These cannot be supplied by an implementation change.
- Deployment, target-account verification, production smoke checks and a restricted backup of live CMS records belong to the authorized release step. No release or live CMS rewrite is performed here.
- No comparable pre-amendment LCP/CLS measurement is available in this audit. A numerical before/after performance claim remains unverified; check the production build under matched conditions before release. The implementation adds no animation or graph dependency and retains reserved image dimensions.

This supersedes the plan’s older navigation proposal to put an overview inside the Levels of Care dropdown. Overview routes remain available through contextual links and the footer.
