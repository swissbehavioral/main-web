import type { ScopeRevision } from "./scope-revisions";

/** Text-only updates with the same slot in both the old and current layouts.
 * Compare complete defaults so customized biographies and captions survive. */
export const previousDescriptions: Record<string, Record<number, string>> = {
  "page-team": {
    25: "Cecilia is a dual-certified Family and Psychiatric Mental Health Nurse Practitioner. She earned her Doctor of Nursing Practice from Gannon University and completed her postgraduate psychiatric nursing certification at the University of Miami.\n\nHer extensive clinical experience spans addiction treatment, inpatient and outpatient behavioral healthcare, and community medicine. Cecilia takes a holistic, patient-centered approach, recognizing the importance of physical health, emotional well-being and lifestyle in long-term recovery.\n\nAt Swiss Behavioral Health, she provides psychiatric evaluations and medication management, working collaboratively with the clinical team to support individualized treatment and recovery.",
    31: "Administrator",
  },
  "page-faq": {
    39: "Are psychiatric assessment and medication management available?",
    40: "Cecilia Williams, our psychiatric nurse practitioner, provides psychiatric evaluations and medication management as part of individualized care. Ask Admissions how these services may fit into your substance use treatment plan.",
  },
  "page-gallery-lodging": {
    2: "Two single beds with a shared nightstand in a lodging bedroom",
  },
};

/** Server-only defaults before the treatment experience update. The four
 * new homepage fields have no old source. Never move a name into a role
 * or use a member's title for the lodging description. */
export const experienceRevisions: Record<string, ScopeRevision> = {
  "page-what-we-treat": {
    length: 8,
    fields: {
      title: "What We Treat",
      summary: "A deliberately small setting, individual attention and care shaped around the person.",
      eyebrow: "Substance use treatment for adults",
      metaDescription:
        "A deliberately small setting, individual attention and care shaped around the person.",
    },
    blocks: {
      "0": "Treatment for adults",
      "1": "We help adults with alcohol or drug use concerns, including people who are also facing mental health challenges.",
      "3": "If drinking is affecting your daily routine, work or relationships, you can talk with our admissions team about treatment for alcohol use in Oldsmar.",
      "5": "Adults seeking help with drug use can speak with Swiss Behavioral Health about their concerns, previous care and the support they need now.",
      "6": "Co-Occurring Mental Health",
      "7": "Our substance use programs are designed for adults, including those who also experience anxiety, depression, trauma-related concerns, or other mental health challenges.",
    },
  },
  "page-home": {
    length: 38,
    sources: [
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20,
      null,
      21,
      22,
      23,
      24,
      25,
      26,
      null,
      null,
      27,
      28,
      null,
      29,
      30,
      31,
      32,
      33,
      34,
      35,
      36,
      37,
    ],
    fields: {
      eyebrow: "Substance use treatment for adults",
    },
    blocks: {
      "9": "Our Treatment Programs",
      "11": "Comprehensive treatment for adults struggling with alcohol and drug addiction, including those with co-occurring mental health conditions.",
      "13": "We coordinate with trusted detox providers to support a safe transition into treatment.",
      "15": "Intensive, structured clinical care and comprehensive therapeutic support.",
      "19": "Ongoing therapeutic support for sustained recovery.",
      "22": "Individual attention from a team that gets to know you.",
      "24": "Time to rest, reflect and build routines that support recovery.",
      "26": "A place for the people you love to learn how to support you.",
      "28": "Our clinical center in Oldsmar and serene supportive lodging in Safety Harbor provide thoughtfully designed spaces for treatment, connection and personal reflection.",
      "29": "Meet Our Clinical Team",
      "36": "Admissions and Insurance",
      "37": "Tell us what’s happening. We’ll talk through your options, check your insurance benefits and help you decide what comes next.",
    },
  },
  "page-about": {
    length: 21,
    blocks: {
      "20": "LCSW, MCAP",
    },
  },
  "page-team": {
    length: 24,
    // Original fields through Cecilia's role, followed by newly supplied profiles.
    sources: [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
      null, null, null, null, null, null, null, null, null, null, null, null, null,
    ],
    fields: {
      seoTitle: "Our Team · Clinical & Medical Staff | Swiss Behavioral Health",
      metaDescription: "Meet the medical and clinical team supporting adults in substance use treatment at Swiss Behavioral Health in Oldsmar, Florida.",
    },
    blocks: {
      "20": "LCSW, MCAP",
    },
  },
  "page-treatment": {
    length: 29,
    blocks: {
      "27": "SBH offers supportive lodging in Safety Harbor, near Philippe Park and Tampa Bay. The 14-bed scale is intended to feel comfortable, personal, and connected rather than institutional.",
    },
  },
  "page-verify-insurance": {
    length: 2,
    fields: {
      eyebrow: "START A COVERAGE REVIEW",
    },
  },
  "page-faq": {
    length: 45,
    blocks: { 40: "Florida’s DCF directory does not list psychiatric services at our Oldsmar facility. Please ask Admissions about coordinating care with your own provider if you need psychiatric assessment or medication management." },
  },
  "page-licensing": {
    length: 12,
    // Keep the DCF and facility fields. Retire the four application fields
    // without moving old application text into the address or facility copy.
    sources: [0, 1, 2, 3, 4, 9, 10, 11, null, null, null],
    fields: {
      seoTitle: "Florida Licensing and Scope of Care | Swiss Behavioral Health",
      metaDescription: "View Swiss Behavioral Health’s Florida DCF license, the substance use treatment services it covers in Oldsmar, and how to verify the license.",
    },
  },
  // Each gallery follows the new tile order. Match the five original captions
  // to their photographs and keep any edits to the original park fields.
  "page-gallery-office": {
    length: 6,
    sources: [0, 3, 2, 4, null, 1, null, null, 5, null],
  },
  "page-gallery-lodging": {
    length: 8,
    sources: [0, 3, 2, 4, null, 1, null, null, 5, null, 6, 7, null, null],
    fields: {
      summary:
        "Supportive lodging is separately located in Safety Harbor, a short drive from the Oldsmar clinical office.",
      metaDescription:
        "Supportive lodging is separately located in Safety Harbor, a short drive from the Oldsmar clinical office.",
    },
  },
  "post-seed-4": {
    length: 7,
    blocks: {
      "6": "Please do not submit member IDs, policy documents or any medical information through website forms. Use the verification request form to start the conversation, and our team will follow up securely.",
    },
  },
};
