/**
 * Previous stock text for the adult substance use and detox update. Server only.
 * Sources are indexed by current slot. A null entry is new content, including
 * replacement staff, and must never inherit an earlier person's details.
 */
export interface ScopeRevision {
  length: number;
  fields?: Partial<Record<"title" | "eyebrow" | "summary" | "metaDescription" | "seoTitle", string>>;
  blocks?: Record<number, string>;
  sources?: (number | null)[];
}

export const scopeRevisions: Record<string, ScopeRevision> = {
  "page-what-we-treat": {
    length: 6,
    sources: [0, 1, 4, 5],
    fields: {
      eyebrow: "Personalized mental health & substance use care",
    },
    blocks: {
      4: "Co-Occurring Conditions",
      5: "Thoughtful care planning for adults experiencing both mental health and substance use concerns.",
    },
  },
  "page-area-substance-use": {
    length: 8,
    blocks: {
      3: "Explore PHP, IOP and outpatient levels of care to understand differences in treatment intensity. Availability and suitability are confirmed with admissions; this information is not a promise of admission or a particular schedule.",
      5: "Some people experience mental health and substance use concerns together. Our co-occurring conditions pathway explains how both concerns inform assessment and care planning.",
      7: "Clinical treatment takes place at our Oldsmar office. Supportive lodging is separately located in Safety Harbor and is available to suitable program participants, subject to availability. Lodging is not required for individual outpatient therapy.",
    },
  },
  "page-area-co-occurring-conditions": {
    length: 8,
    fields: {
      title: "Co-Occurring Conditions",
      summary: "Thoughtful care planning for adults experiencing both mental health and substance use concerns.",
      metaDescription: "Thoughtful care planning for adults experiencing both mental health and substance use concerns.",
    },
    blocks: {
      3: "Individual therapy, appropriate family involvement and wellness can form part of a care plan according to clinical need and the services available. Psychiatric assessment and medication management remain planned, subject to confirmed availability.",
      7: "Clinical treatment takes place at our Oldsmar office. Supportive lodging is separately located in Safety Harbor and is available to suitable program participants, subject to availability. Lodging is not required for individual outpatient therapy.",
    },
  },
  "page-support-beyond-treatment": {
    length: 14,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, null, null, null],
    fields: {
      summary: "Clinical care connects with everyday life through appropriate education, family resources, community participation and meaningful relationships.",
      metaDescription: "Clinical care connects with everyday life through appropriate education, family resources, community participation and meaningful relationships.",
    },
    blocks: {
      1: "Clinical care connects with everyday life through appropriate education, family resources, community participation and meaningful relationships.",
      2: "SBH is developing a collaboration with Operation Jack’s Village (OJV). The intention is to connect personalized clinical care with suitable nonclinical resources and relationships. Specific adult activities and aftercare arrangements are still being agreed.",
      5: "Assessment, therapy and psychiatric services where available. Psychiatric assessment and medication management are planned, subject to confirmed availability.",
      6: "Transition & Continuing Support",
      7: "Coordinated together",
      8: "Continuing-care planning, identifying suitable resources and agreed introductions. The collaboration and specific arrangements are being developed.",
      9: "Community Connection & Wellbeing",
      10: "Nonclinical support",
      11: "Appropriate education, family resources, activities and relationships through OJV and other community organizations, as suitable arrangements are agreed.",
      12: "Clinical care and community support can overlap. This is not a score, a fixed sequence or a requirement to leave treatment before connecting with support.",
      13: "SBH leads clinical care. OJV does not provide SBH’s clinical treatment. Any introductions depend on suitability, agreed arrangements and appropriate authorization; information is not automatically shared with OJV.",
    },
  },
  "page-home": {
    length: 80,
    sources: [null, 60, 61, 64, 65, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 17, 18, 19, 20, 21, 22, 23, 24, null, null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 43, 44, 45, 46, 47, null, null, null, 25, 26, 54, 55, 56, 57, 58, 59, 27, 28, null, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 29, 30],
    fields: {
      eyebrow: "Behavioral health · Tampa Bay, Florida",
      metaDescription: "Personalized primary mental health, substance use and co-occurring care in Oldsmar, Florida, with separate supportive lodging in Safety Harbor. Ask about current service availability.",
    },
    blocks: {
      64: "Co-Occurring Conditions",
      65: "Thoughtful care planning for adults experiencing both mental health and substance use concerns.",
      31: "Taking the First Step",
      32: "Beginning treatment should feel clear, confidential, and personal from the first conversation.",
      33: "Contact SBH",
      34: "Request a confidential conversation with the Admissions team.",
      35: "Initial Conversation",
      36: "Discuss current needs and whether SBH may be an appropriate fit.",
      37: "Insurance or Payment",
      38: "Review verification or payment options when applicable.",
      39: "Determine Next Steps",
      40: "Identify the appropriate level of care and recommended next step.",
      41: "Coordinate Start",
      42: "Coordinate the beginning of services when SBH is appropriate.",
      59: "Supportive lodging is presented separately from the clinical levels of care and is not described as a residential treatment program.",
      67: "Clinical care connects with everyday life through appropriate education, family resources, community participation and meaningful relationships.",
      68: "SBH is developing a collaboration with Operation Jack’s Village (OJV). The intention is to connect personalized clinical care with suitable nonclinical resources and relationships. Specific adult activities and aftercare arrangements are still being agreed.",
      71: "Assessment, therapy and psychiatric services where available. Psychiatric assessment and medication management are planned, subject to confirmed availability.",
      72: "Transition & Continuing Support",
      73: "Coordinated together",
      74: "Continuing-care planning, identifying suitable resources and agreed introductions. The collaboration and specific arrangements are being developed.",
      75: "Community Connection & Wellbeing",
      76: "Nonclinical support",
      77: "Appropriate education, family resources, activities and relationships through OJV and other community organizations, as suitable arrangements are agreed.",
      78: "Clinical care and community support can overlap. This is not a score, a fixed sequence or a requirement to leave treatment before connecting with support.",
      79: "SBH leads clinical care. OJV does not provide SBH’s clinical treatment. Any introductions depend on suitability, agreed arrangements and appropriate authorization; information is not automatically shared with OJV.",
    },
  },
  "page-about": {
    length: 24,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, null, null, null],
    fields: {
      summary: "Personalized Mental Health & Substance Use Care in Oldsmar, FL. An intentionally small behavioral health program offering highly individualized treatment, exceptional access to our clinical team, and 14-bed supportive lodging beside Philippe Park in Safety Harbor, Florida.",
    },
  },
  "page-team": {
    length: 26,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, null, null, null, null],
    blocks: {
      4: "Medical & psychiatric leadership",
      5: "Clinical leadership and appropriate coordination of care. Psychiatric assessment and medication management are planned, subject to confirmed availability.",
    },
  },
  "page-licensing": {
    length: 18,
    blocks: {
      7: "Primary mental health services — licensing work",
      8: "AHCA licensing work is in progress. This does not indicate an issued license or confirm that a particular service is available. Ask SBH about current assessment, therapy and planned psychiatric services.",
    },
  },
  "page-treatment": {
    length: 26,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, null, null, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, null, 20, 21, 22, 23, 24, 25],
    fields: {
      metaDescription: "Swiss Behavioral Health offers a continuum of care across Partial Hospitalization (PHP), Intensive Outpatient (IOP), and Outpatient (OP) levels, with evidence-based, individualized therapies.",
    },
    blocks: {
      25: "Supportive lodging is presented separately from the clinical levels of care and is not described as a residential treatment program.",
    },
  },
  "page-php": {
    length: 15,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, null, null, 9, 10, 11, 12, 13, 14],
    blocks: {
      1: "A partial hospitalization program (PHP) is the most intensive form of outpatient care. It provides a full day of structured clinical programming while allowing the individual to return to supportive lodging or home in the evening. PHP is often used as a step-down from inpatient care, or as an alternative when a hospital stay is not clinically necessary.",
      2: "Frequency: Typically 5 days per week",
      3: "Programming: Approximately 5–6 hours per day",
      4: "Setting: Group-based with individual sessions",
      5: "Typical structure for this level of care. Your specific schedule is confirmed by our clinical team during admissions.",
      6: "Individuals needing significant clinical support outside a hospital setting\nThose stepping down from a higher level of care\nPeople needing daily structure while remaining in supportive lodging",
      7: "Individual therapy with frequency agreed according to the program and clinical needs\nDaily group therapy\nFamily therapy and psychoeducation where clinically appropriate\nClinical review and appropriate coordination; psychiatric services are planned subject to availability\nWellness programming, including movement, mindfulness and recreation",
      10: "No. PHP provides intensive clinical programming without requiring an overnight hospital stay. You return to supportive lodging or home in the evening.",
      14: "Swiss Behavioral Health offers 14-bed supportive lodging with en-suite bathrooms beside Philippe Park in Safety Harbor, Florida, subject to availability and clinical appropriateness.",
    },
  },
  "page-iop": {
    length: 15,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, null, null, 9, 10, 11, 12, 13, 14],
    blocks: {
      1: "An intensive outpatient program (IOP) delivers structured group therapy, individual therapy and recovery planning on a part-time schedule. It offers meaningful clinical intensity while allowing participants to maintain work, study, family responsibilities and community life.",
      2: "Frequency: Typically 3 days per week",
      3: "Programming: Approximately 3 hours per session",
      4: "Setting: Group-based with individual sessions",
      5: "Typical structure for this level of care. Your specific schedule is confirmed by our clinical team during admissions.",
    },
  },
  "page-op": {
    length: 15,
    sources: [0, 1, 2, 3, 4, 5, 6, 7, 8, null, null, 9, 10, 11, 12, 13, 14],
    blocks: {
      1: "An outpatient program (OP) provides ongoing therapy and clinical support at a lower intensity. It is often used for continued care after a more intensive program, or for individuals whose needs can be met with a lighter treatment schedule.",
      2: "Frequency: Typically 1–2 sessions per week",
      3: "Programming: Approximately 1 hour per session",
      4: "Setting: Individual therapy, with groups as appropriate",
      5: "Typical structure for this level of care. Your specific schedule is confirmed by our clinical team during admissions.",
      14: "Yes. Outpatient is commonly used as continued care once a more intensive program has been completed.",
    },
  },
  "page-admissions": {
    length: 18,
    fields: {
      title: "Taking the First Step",
      summary: "Beginning treatment should feel clear, confidential, and personal from the first conversation.",
      seoTitle: "Admissions · Taking the First Step | Swiss Behavioral Health",
      metaDescription: "Beginning treatment should feel clear, confidential, and personal from the first conversation. Learn how to start the admissions process with Swiss Behavioral Health.",
    },
    blocks: {
      0: "Contact SBH",
      1: "Request a confidential conversation with the Admissions team.",
      2: "Initial Conversation",
      3: "Discuss current needs and whether SBH may be an appropriate fit.",
      4: "Insurance or Payment",
      5: "Review verification or payment options when applicable.",
      6: "Determine Next Steps",
      7: "Identify the appropriate level of care and recommended next step.",
      8: "Coordinate Start",
      9: "Coordinate the beginning of services when SBH is appropriate.",
    },
  },
  "page-faq": {
    length: 45,
    blocks: {
      11: "PHP, IOP and outpatient describe treatment intensity. Confirm current program scope and availability with admissions. Primary mental health PHP and IOP are not currently advertised as available.",
      34: "Mental Health & Continuing Support",
      35: "Do I need a substance use diagnosis?",
      36: "No. Adults can ask about primary mental health assessment and individual therapy for depression, anxiety, trauma-related concerns, grief or emotional difficulties without a substance use diagnosis. Contact admissions for current availability.",
      37: "Is primary mental health PHP or IOP available?",
      38: "Primary mental health PHP and IOP are not currently advertised as available. The initial focus is adult assessment and individual outpatient therapy; confirm current availability with SBH.",
      40: "These services are planned, subject to confirmed provider availability and applicable licensing. They are not currently advertised as available.",
      41: "Does OJV provide clinical treatment?",
      42: "No. SBH leads clinical care. The developing collaboration with Operation Jack’s Village concerns suitable nonclinical resources, education and community connections. Specific adult activities and aftercare arrangements are still being agreed.",
      44: "Clinical treatment takes place in Oldsmar. Supportive lodging is separately located in Safety Harbor for suitable program participants, subject to availability. Lodging is not required for individual outpatient therapy.",
    },
  },
  "page-speak-with-admissions": {
    length: 10,
    fields: {
      summary: "Ask about mental health, substance use, current services or supportive lodging. Choose how you would like to connect with our team.",
      metaDescription: "Ask about mental health, substance use, current services or supportive lodging. Choose how you would like to connect with our team.",
    },
  },
  "page-gallery-office": {
    length: 11,
    sources: [0, null, null, null, null, null],
  },
  "page-gallery-lodging": {
    length: 6,
    // These records predate the two Philippe Park fields.
    sources: [0, 1, 2, 3, 4, 5, null, null],
    blocks: {
      1: "Supportive lodging building exterior",
      2: "Lodging kitchen",
      3: "Lodging bedroom with two beds",
      4: "Lodging bedroom with one bed",
      5: "Lodging bedroom with two beds, window-side view",
    },
  },
  "post-seed-2": {
    length: 10,
    blocks: {
      2: "The most intensive form of outpatient care. It provides a full day of structured clinical programming — typically five days a week — while allowing the person to return to supportive lodging or home in the evening.",
      4: "A part-time but still structured schedule, often around three days a week. It offers meaningful clinical intensity while leaving room for work, study and family responsibilities.",
      6: "Ongoing therapy at a lower intensity, often one or two sessions a week. Frequently used as continued care after a more intensive program.",
    },
  },
};
