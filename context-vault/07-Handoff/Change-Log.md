---
title: "Vault change log"
updated: 2026-12-24
tags: [sbh, context-vault]
---

# Vault change log

## 2026-10-18 — initial context audit

Reviewed source integration structure and existing project documentation. Ran typecheck/build successfully. Created the original single-file context note; no Appwrite/VPS deployment or runtime fixes performed.

## 2026-10-18 — structured context vault

Reorganized memory into a standalone `context-vault` with numbered folders, an entry point, linked architecture/integration/operations notes, explicit findings, evidence, decisions, handoff instructions and reusable templates. Added source-review observations on file-store corruption handling and cookie revocation. Original context-note path now points to this vault. Runtime behavior unchanged.

Validation: internal wiki-links, external relative source links, required folders and Obsidian JSON configuration checked programmatically. Code checks from the initial audit remain the latest recorded compilation evidence.

## 2026-10-19 — public and admin visual redesign

Modernized the brand system, hero, public sections and shared controls. Added a dedicated responsive staff workspace and login, with updated table/detail styling. Public shell is omitted on admin routes. Preserved backend logic and existing data flows. Verified desktop/mobile views, local inquiry capture, login/logout, filtering and lead status/notes updates. Removed the synthetic record after checks. Final typecheck/build passed. Added Visual Design System note and preview screenshots. Port 5180 is used for this project's preview.

## 2026-10-20 — Appwrite provisioning

Fixed the required consent boolean default in bootstrap; setup completed against configured remote instance. Leads collection read succeeded (zero records). Admin provisioning skipped because optional credentials were absent. Write/auth acceptance remains pending.

## 2026-10-20 — reference-inspired public navigation

Replaced public header with floating navy pill, centered white logo and teal insurance action. Added Explore/Treatment/About mega dropdowns, brand SVG card illustrations, mobile accordions and accessible dismissal/keyboard behavior. Typecheck/build passed; desktop/tablet/mobile browser checks completed. Details in Visual Design System note.

Navbar refinement: changed bar surface to white, restored the original color logo and navy text/mobile controls at user request. Updated desktop/mobile preview screenshots after visual verification.

## 2026-11-07 — Primary Mental Health and OJV amendment (local)

Implemented the broader mental health/substance use positioning, three dedicated treatment-area pages and overview, separate levels-of-care taxonomy, and Support Beyond Treatment page/continuum with the supplied OJV artwork. Updated English/Spanish navigation, homepage, footer, FAQ, licensing and contact paths. Psychiatry remains planned; primary mental health PHP/IOP is not advertised as available. Clinical care is Oldsmar; separate suitable-participant lodging is Safety Harbor.

CMS changes use a read-time compatibility adapter preserving every mapped prior content slot and independent draft/published state; no Appwrite rows were written. See [operational notes](../../docs/operations/MENTAL-HEALTH-OJV.md) and [full plan](../../docs/plans/PRIMARY-MENTAL-HEALTH-OJV-IMPLEMENTATION.md). Service availability and final SBH/Liz collaboration wording/logo use remain factual publication inputs. No commit/push/deployment for this amendment yet.

## 2026-12-24 — Seven-section public homepage

Used the client’s revised brief, prototype and photo guide on `main`. Retained the film, simplified the public palette and linked the three treatment categories to existing clinical resources. The 15 supplied photographs are mapped in the [photo inventory](../../docs/PHOTO-INVENTORY.md). The [December review](../../docs/operations/SBH-DECEMBER-REVIEW.md) records the DCF license, the separate AHCA application and the missing Cecilia Williams portrait and biography.

Local verification covered the English and Spanish sitemap, mobile and desktop interactions, layout preservation and draft publication in isolated storage. No live records were edited.
