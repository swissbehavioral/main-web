import type { ScopeRevision } from "./scope-revisions";

/** Server-only defaults before the seven-section homepage. Each source indexes
 * the previous template, not an arbitrary lookalike block on another page. */
const coOccurring = "Co-Occurring Mental Health & Substance Use";
const substanceUse = "Substance Use";
const benzodiazepines =
  "If you’re worried about your use of medicines such as Xanax or Valium, you can ask about support even if you started with a prescription.";
const cocaine =
  "You can ask for help with cocaine or crack use whether it happens on certain nights out, at home or more often than you planned.";
const methamphetamine =
  "Changes in sleep, work or time with family can be a place to start a conversation about methamphetamine, also called meth.";
const stimulants =
  "If you’re taking a stimulant such as Adderall more often than prescribed or using someone else’s medication, you can talk about it with a clinician.";
const wellness =
  "Recovery extends far beyond the traditional therapy room. We recognize that true, lasting healing requires a holistic framework that integrates physical vitality, mental clarity, and emotional resilience. As clinically appropriate, each client's treatment plan incorporates purposeful movement, structured mindfulness routines, restorative recreation, and complementary wellness practices within our wellness rooms — from somatic bodywork and sound and breath work, to outdoor experiential therapies, trauma informed yoga, and nutritional support.";

export const editorialRevisions: Record<string, ScopeRevision> = {
  "page-what-we-treat": {
    length: 4,
    sources: [null, null, null, null, null, null, 2, 3],
    blocks: {
      2: coOccurring,
    },
  },
  "page-topic-alcohol": {
    length: 4,
    fields: {
      title: "Alcohol use treatment",
      eyebrow: substanceUse,
    },
  },
  "page-topic-drugs": {
    length: 4,
    fields: {
      title: "Drug use treatment",
      eyebrow: substanceUse,
    },
  },
  "page-topic-benzodiazepines": {
    length: 4,
    fields: {
      summary: benzodiazepines,
      eyebrow: substanceUse,
      metaDescription: benzodiazepines,
    },
  },
  "page-topic-cannabis": {
    length: 4,
    fields: {
      eyebrow: substanceUse,
    },
  },
  "page-topic-cocaine": {
    length: 4,
    fields: {
      title: "Cocaine and crack use",
      summary: cocaine,
      eyebrow: substanceUse,
      metaDescription: cocaine,
    },
    blocks: {
      3: "If invitations from certain friends or getting paid tend to bring up urges, ask how therapy could help you plan for those moments. You can also talk about who you would like to have on your side.",
    },
  },
  "page-topic-fentanyl": {
    length: 4,
    fields: {
      eyebrow: substanceUse,
    },
  },
  "page-topic-heroin": {
    length: 4,
    fields: {
      eyebrow: substanceUse,
    },
  },
  "page-topic-methamphetamine": {
    length: 4,
    fields: {
      summary: methamphetamine,
      eyebrow: substanceUse,
      metaDescription: methamphetamine,
    },
    blocks: {
      1: "Describe when you used meth, how you felt afterward and how much rest you were able to get. Share any concerns about your mood or safety with a healthcare professional.",
    },
  },
  "page-topic-opioids": {
    length: 4,
    fields: {
      eyebrow: substanceUse,
    },
  },
  "page-topic-prescription-drugs": {
    length: 4,
    fields: {
      title: "Prescription drug misuse",
      eyebrow: substanceUse,
    },
  },
  "page-topic-prescription-stimulants": {
    length: 4,
    fields: {
      summary: stimulants,
      eyebrow: substanceUse,
      metaDescription: stimulants,
    },
  },
  "page-topic-multiple-substances": {
    length: 4,
    fields: {
      title: "Using more than one substance",
      eyebrow: substanceUse,
    },
  },
  "page-topic-anxiety": {
    length: 4,
    fields: {
      eyebrow: coOccurring,
    },
  },
  "page-topic-depression": {
    length: 4,
    fields: {
      eyebrow: coOccurring,
    },
  },
  "page-topic-trauma": {
    length: 4,
    fields: {
      eyebrow: coOccurring,
    },
  },
  "page-area-co-occurring-conditions": {
    length: 8,
    fields: {
      title: coOccurring,
    },
  },
  "page-home": {
    length: 79,
    sources: [
      null,
      31,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      25,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      38,
      null,
      40,
      null,
      null,
      null,
      null,
      null,
      null,
      46,
      47,
      49,
      50,
      null,
      null,
      null,
      null,
    ],
    fields: {
      title: "Small by design. Personal by nature.",
      summary:
        "Individualized treatment. Meaningful connection. A smaller setting with the space to focus on you.",
    },
  },
  "page-about": {
    length: 21,
    blocks: {
      10: wellness,
    },
  },
  "page-team": {
    length: 22,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, null, null],
    fields: {
      metaDescription:
        "Meet the multidisciplinary clinical team at Swiss Behavioral Health — medical leadership, primary clinicians, group and family therapists, nursing and wellness practitioners.",
    },
    blocks: {
      12: "Wellness practitioners",
      13: "Movement, mindfulness, restorative recreation and complementary wellness practices.",
    },
  },
  "page-licensing": {
    length: 18,
    // Omit the unawarded certification and its placeholder notice.
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17],
    fields: {
      title: "Transparency About Where We Stand",
      eyebrow: "Licensing & Accreditation",
      seoTitle: "Licensing & Accreditation | Swiss Behavioral Health",
      summary:
        "Swiss Behavioral Health is committed to publishing accurate licensing and accreditation information. Everything below reflects our current, verified status — including what is still in progress.",
      metaDescription:
        "Current licensing and accreditation status for Swiss Behavioral Health, including Florida DCF licensure and LegitScript certification progress.",
    },
    blocks: {
      2: "Pending",
      3: "Substance use treatment licensure",
      4: "Substance use treatment licensing work is in progress. Contact SBH for the current program scope and status before arranging care.",
      8: "The AHCA application is in progress. A license has not been issued. Contact Admissions to confirm currently available services.",
      16: "Swiss Behavioral Health operates a 14-bed supportive lodging setting beside Philippe Park in Safety Harbor, Florida, with clinical services coordinated from our Oldsmar location.",
    },
  },
  "page-treatment": {
    length: 29,
    blocks: {
      15: wellness,
      19: "Treatment may draw from the following approaches when clinically appropriate and when delivered by qualified SBH clinicians.",
    },
  },
  "page-php": {
    length: 17,
    blocks: {
      7: "Individual therapy with frequency agreed according to the program and clinical needs\nGroup therapy focused on recovery skills\nFamily therapy and psychoeducation where clinically appropriate\nClinical review and coordination with other providers when appropriate\nWellness programming, including movement, mindfulness and recreation",
    },
  },
  "page-iop": {
    length: 17,
    blocks: {
      7: "Individual therapy with frequency agreed according to the program and clinical needs\nGroup therapy focused on coping skills and recovery planning\nRelapse prevention and psychoeducation\nFamily support where clinically appropriate\nWellness practices integrated into the treatment plan",
    },
  },
  "page-admissions": {
    length: 18,
    blocks: {
      15: wellness,
    },
  },
  "page-faq": {
    length: 45,
    blocks: {
      19: "Treatment may draw from individual, group and family therapy, CBT, DBT, trauma-informed care, relapse prevention and psychoeducation, and wellness practices — when clinically appropriate and delivered by qualified clinicians.",
      40: "Please ask Admissions whether psychiatric assessment or medication management is currently available as part of your substance use treatment plan.",
    },
  },
};
