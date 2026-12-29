# Swiss Behavioral Health · December review

Updated 29 December 2026. The current review covers the public experience on `main`. The earlier November scope and the alternate design are historical.

## Review the visitor experience

The hero, Three Pillars and clinical team use the v8 prototype’s ivory `#F7F5F0`. Programs and the facility tour stay white. Check the transitions on both desktop and mobile. On phones under 375 pixels wide, each pillar’s description starts below its icon and heading.

1. Open the homepage in English and Spanish. Check the founder video, the 14-bed highlight, the four linked programs, three pillars, facility tour, clinical team and Admissions and Insurance. On phones the two actions precede the video. Cookie preferences follow Admissions and Insurance on first visit. Tap **Play with sound** to start at the beginning, then confirm pause, mute and replay work without bringing up the browser menu. Check that the three icons retain the homepage introductions and open Clinical Excellence, Wellness and Family in Treatment Experience.
2. Open **What We Treat** for Alcohol Addiction, Drug Addiction and Co-Occurring Mental Health. The Drug Addiction page links to ten educational guides. Keep primary mental health services off the site until separately approved.
3. Verify that detox leads to coordination with an outside provider. **What Happens When You Call** is on the Admissions page. The full continuing-care visual is on **Support Beyond Treatment**.
4. Follow the Oldsmar and Safety Harbor links. The two locations serve different purposes. See the [photo inventory](../PHOTO-INVENTORY.md) for all 15 placements.
5. Open the homepage team section. Ali Mirza appears first and the cards stay in place until someone swipes, presses an arrow or uses the keyboard. Check all six profiles in both languages. **Meet the full team** beside the heading opens the directory. Each profile ends with **Speak with Admissions** and **Back to our team**.
6. On `/team`, switch between **Portraits** and **List**. Filter by clinical staff or leadership. Both groups have three people. Open a biography, change languages, and return to the same group and layout. Use **All team members** to restore the six profiles. The five care roles follow the directory.

## Licensing and open items

- The [Florida DCF provider directory](https://sudprovidersearch.myflfamilies.com/) showed an active probationary license for Swiss Behavioral Health LLC, Oldsmar, on 24 December 2026. Search for license **LIC-01059715**. Its term runs from 4 December 2026 through 3 March 2027. Recheck the listing on renewal before updating `app/data/licensing.ts` and its Spanish text.
- DCF lists Day or Night Treatment, Intensive Outpatient Treatment and Outpatient Treatment. The AHCA application is omitted from the public licensing list.
- The [FARR directory](https://farr-portal.org/certified-homes?q=Swiss) lists Swiss Behavioral Health at Level IV. This certification applies to the [Safety Harbor recovery residence](https://www.soberpinellas.org/directory/31). The homepage and lodging gallery link to `/licensing#farr`.
- The supplied biography confirms Cecilia Williams provides psychiatric evaluations and medication management within individualized treatment. Exact schedules and transportation arrangements still need confirmation.
- Alaa Barhoom’s photo is pending. Brian Gadbois and Kelly Caleb now use their supplied portraits with the original clothing and backgrounds. Review Cecilia Williams’s enlarged photo against the supplied JPEG before release.

## Reviewing and editing

Use **Pages & blog** to edit the homepage introduction or one of the six sections below it. Preview links target the selected section. Admissions steps remain editable on the Admissions page. The gallery editors pair each photo with its accessible description.

The read-time migration in `app/lib/care-migration.ts` keeps drafts and published records separate. It maps saved edits to matching slots and leaves removed slots out. Do not write migrated content back to Appwrite as part of a review.

Run `npm run test:content` to exercise the built routes, drafts, publishing, visibility changes and a synthetic insurance request in temporary storage. The hosted preview shares Appwrite with the other frontend. Use local fixtures for test inquiries and messages.

## Ideas from the reference sites

| Reference | Applied to SBH | Next opportunity |
| --- | --- | --- |
| [The Lakes](https://thelakesbehavioralhealth.com/) lists detox placement separately from treatment levels. | The first conversation can lead to a partner referral. The new page distinguishes the responsibilities of the partner and SBH. | When referral procedures are confirmed, explain what someone already at a detox facility can ask their discharge planner to do. |
| [Footprints Beachside](https://footprintsbeachside.com/) explains how admissions begins and offers a facility tour. | Visitors can find the first call early and see where clinical care and lodging take place. | When the client supplies video, offer short, captioned tours of each location that play on request. |
| [7 Summit Pathways](https://7summitpathways.com/) gives aftercare its own place alongside treatment programs. | Each level describes transitions, and Support Beyond Treatment gives continuing care its own page. | Once SBH confirms its follow-up process, explain who contacts participants after discharge and when. |
