import { detox } from "./care";
import { navigationPanels, type NavigationPanelId } from "./navigation";
import { galleries } from "./utility-pages";
/**
 * Swiss Behavioral Health — content hub.
 *
 * Shared details and editable copy for the public site.
 */

export const site = {
  name: "Swiss Behavioral Health",
  shortName: "SBH",
  descriptor: "Personalized Substance Use Treatment for Adults in Oldsmar, FL",
  region: "Tampa Bay",
  tagline: "Small by Design. Personal by Nature.",
  phone: {
    display: "(656) 232-3504",
    href: "tel:+16562323504",
  },
  email: {
    display: "info@swissbehavioralhealth.com",
    href: "mailto:info@swissbehavioralhealth.com",
  },
  address: {
    line1: "209 State St E",
    city: "Oldsmar",
    state: "FL",
    zip: "34677",
    full: "209 State St E, Oldsmar, FL 34677",
  },
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=209+State+St+E%2C+Oldsmar%2C+FL+34677",
  mapEmbedUrl:
    "https://www.google.com/maps?q=209%20State%20St%20E%2C%20Oldsmar%2C%20FL%2034677&output=embed",
  hours: "A team member responds during business hours; you can call or message anytime.",
  emergencyNote:
    "For emergencies, use emergency services rather than this website.",
} as const;

export interface NavChild {
  label: string;
  to: string;
}

export interface NavItem {
  label: string;
  to: string;
  panel?: NavigationPanelId;
}

/** Mobile menu order. Panel groups and their destinations are shared with desktop. */
export const navItems: NavItem[] = [
  ...([['care', '/what-we-treat'], ['treatment', '/treatment'], ['about', '/about']] as const).map(([id, to]) => ({
    label: navigationPanels[id].label,
    to,
    panel: id,
  })),
  { label: "Treatment Experience", to: "/treatment-experience" },
  { label: "Insurance", to: "/insurance" },
  { label: "Resources", to: "/resources" },
  { label: "FAQ", to: "/faq" },
  { label: "Contact", to: "/contact" },
];

/** The three anchors lead to the complete educational directories. */
export const footerNav: { title: string; links: NavChild[] }[] = [
  {
    title: navigationPanels.care.label,
    links: navigationPanels.care.groups[0].links,
  },
  {
    title: "Facility",
    links: [
      { label: "About Us", to: "/about" },
      { label: "Our Team", to: "/team" },
      { label: galleries.office.title, to: "/gallery/office" },
      { label: galleries.lodging.title, to: "/gallery/lodging" },
      { label: "Licensing & certification", to: "/licensing" },
      { label: "Support Beyond Treatment", to: "/support-beyond-treatment" },
      { label: "Contact & Location", to: "/contact" },
    ],
  },
  {
    title: "Levels of Care",
    links: [
      { label: "Programs Overview", to: "/treatment" },
      { label: "Treatment Experience", to: "/treatment-experience" },
      { label: detox.label, to: detox.path },
      { label: "Partial Hospitalization (PHP)", to: "/treatment/php" },
      { label: "Intensive Outpatient (IOP)", to: "/treatment/iop" },
      { label: "Outpatient (OP)", to: "/treatment/op" },
      { label: "Admissions Process", to: "/admissions" },
    ],
  },
  {
    title: "Information",
    links: [
      { label: "Insurance & Payment", to: "/insurance" },
      { label: "FAQ", to: "/faq" },
      { label: "Resources & Blog", to: "/resources" },
      { label: "Privacy & Notice of Privacy Practices", to: "/privacy" },
      { label: "Terms of Use", to: "/terms" },
    ],
  },
];

export const hero = {
  eyebrow: "",
  title: site.tagline,
  body: "An independently owned, family-run treatment center in the heart of Tampa Bay, offering personalized clinical care in an intimate setting with just 14 supportive lodging beds.",
  primaryCta: { label: "Speak With Admissions", to: "/speak-with-admissions" },
  secondaryCta: { label: "Verify Insurance", to: "/verify-insurance" },
} as const;

export const statistics = {
  eyebrow: "Clinically Led. Personally Delivered.",
  items: [
    { value: "14. By Design.", label: "Just 14 supportive lodging beds." },
    { value: "Low Patient-to-Therapist Ratio", label: "More time. More personal attention." },
    { value: "PHP · IOP · OP", label: "A comprehensive continuum of care." },
    { value: "Family Involvement", label: "Supporting individuals and their loved ones." },
  ],
} as const;

export const about = {
  eyebrow: "About Swiss Behavioral Health",
  heading: "14. By Design.",
  intro:
    "At Swiss Behavioral Health, our small scale is intentional. This model fosters deeper therapeutic relationships, ensures seamless continuity of care, and allows treatment to dynamically adapt to each individual's unique needs.",
  quote:
    "Our personal client centered approach is intentional that is why our lodging facility is limited to 14 person capacity.",
  body: "We have chosen depth over scale, prioritizing exceptional, personalized treatment. Limiting our lodging capacity helps preserve an intimate scale and supports greater access to therapists and clinical leadership without creating a high-volume institutional experience.",
  benefits: [
    "More individual clinical attention",
    "Greater continuity of care",
    "Closer access to clinical leadership",
    "Treatment built around the individual",
  ],
} as const;

export const approach = {
  eyebrow: "Our Approach to Recovery",
  heading: "Clinical Excellence · Wellness · Family",
  intro:
    "The Swiss Behavioral Health experience centers on three fundamental elements: expert clinical care, comprehensive whole-person healing, and supportive family integration tailored to each individual's needs.",
  pillars: [
    {
      number: "01",
      title: "Clinical Excellence",
      body: "Our commitment to clinical excellence ensures that every individual receives sophisticated, evidence-based care tailored precisely to their clinical needs. Guided by seasoned medical and addiction specialists, our multidisciplinary team delivers a low client-to-clinician ratio that allows for true therapeutic depth. Individual therapy frequency is agreed with a primary clinician according to the program and clinical needs. A strong therapeutic alliance supports deep emotional work and allows treatment strategies to evolve as progress is made.",
    },
    {
      number: "02",
      title: "Wellness",
      body: "Wellness is part of the way we plan for life between sessions. You and your clinician can talk about rest, daily routines and the people and places that help you feel supported. Together, you can choose small, practical changes to try during the week.",
    },
    {
      number: "03",
      title: "Family Integration & Support",
      body: "Healing is rarely a solitary journey. Where clinically appropriate, we actively involve family members as essential partners in the recovery process. Through structured family therapy sessions, dedicated psychoeducation, and guided communication strategies, we help loved ones unpack the dynamics of addiction and mental health, heal past boundary ruptures, and develop a shared understanding of sustained recovery — paving the way for a healthier, more supportive home environment.",
    },
  ],
} as const;

export const programs = {
  eyebrow: "Levels of Care",
  heading: "Levels of Care, Shaped Around the Individual",
  intro:
    "The appropriate level of care can change throughout recovery. PHP, IOP and outpatient describe different treatment intensities. Ask admissions about current scope and availability.",
  levels: [
    {
      code: "PHP",
      name: "Partial Hospitalization Program",
      description:
        "Structured, intensive behavioral health treatment for individuals who require significant clinical support outside a hospital setting.",
    },
    {
      code: "IOP",
      name: "Intensive Outpatient Program",
      description:
        "Structured therapy and recovery planning with greater independence and flexibility as clinically appropriate.",
    },
    {
      code: "OP",
      name: "Outpatient Program",
      description:
        "Ongoing therapy and clinical support for people who require a lower level of treatment intensity.",
    },
  ],
} as const;

export const therapies = {
  eyebrow: "Treatment & Therapies",
  heading: "Evidence-Based. Individualized. Human.",
  intro:
    "Care may include individual and group therapy, family involvement and recovery planning. Your clinician will discuss what fits your needs and your program.",
  note: "Ask Admissions about the therapy options in each program.",
  modalities: [
    { title: "Individual Therapy" },
    { title: "Group Therapy" },
    { title: "Family Therapy & Support" },
    { title: "Wellness" },
    { title: "Recovery Planning" },
  ],
} as const;

export const families = {
  eyebrow: "For Families",
  heading: "Recovery Rarely Happens in Isolation.",
  conversation: "Choose a quiet moment and start with what you’ve noticed. You might ask, “Would you like me to sit with you while you call?” Then give your loved one time to answer.",
  body: "Where clinically appropriate, family participation, with appropriate consent, may include therapy, education, communication, and guidance intended to help loved ones understand recovery and support healthy boundaries.",
  cta: { label: "Speak With Admissions", to: "/speak-with-admissions" },
} as const;

export const insurance = {
  eyebrow: "Insurance & Payment",
  heading: "Understand Your Options Before Treatment Begins",
  body: "Need help with insurance or payment questions? Speak directly with Admissions for the most current information.",
} as const;

export const admissions = {
  eyebrow: "Admissions",
  heading: "What Happens When You Call",
  intro:
    "You can call for yourself or a loved one. We’ll listen, answer your questions and talk through what to do next.",
  steps: [
    {
      number: "01",
      title: "Tell us what’s happening",
      body: "In a confidential conversation, share what you’re concerned about and what kind of support you’re looking for.",
    },
    {
      number: "02",
      title: "Discuss whether detox is needed first",
      body: "If detox may be needed, we can help connect you with a detox partner for evaluation and care.",
    },
    {
      number: "03",
      title: "Review insurance or payment",
      body: "We can help you check your benefits and discuss payment options.",
    },
    {
      number: "04",
      title: "Find the right level of care",
      body: "An assessment helps determine whether PHP, IOP or outpatient care fits your needs.",
    },
    {
      number: "05",
      title: "Plan your start",
      body: "If SBH is a clinical fit, we’ll discuss your schedule, where to go and whether separate supportive lodging is appropriate.",
    },
  ],
  callout: {
    title: "Ready to talk?",
    body: "Call or send a general inquiry.",
    primaryCta: { label: "Call Admissions", href: "tel:+16562323504" },
    secondaryCta: { label: "Send a General Inquiry", to: "/contact#general-inquiry" },
  },
} as const;

export const contact = {
  eyebrow: "Contact",
  heading: "Speak With Swiss Behavioral Health",
  body: "For general questions, admissions information, or help understanding next steps, contact SBH directly.",
  details: {
    address: {
      label: "Visit",
      value: "209 State St E, Oldsmar, FL 34677",
      mapLabel: "Open in Google Maps",
    },
    phone: {
      label: "Call",
      value: "(656) 232-3504",
    },
    email: {
      label: "Email",
      value: "info@swissbehavioralhealth.com",
    },
  },
  form: {
    note: "Please do not include medical records, diagnoses, insurance IDs, or other sensitive health information in this form.",
    consent:
      "I consent to Swiss Behavioral Health contacting me about this inquiry using the details I provide. I understand this form is not for emergencies and should not include medical records or sensitive identifiers.",
    submitLabel: "Send Inquiry",
  },
} as const;

export const footer = {
  licensing: "Florida DCF-licensed substance use treatment provider",
  headline: "A more personal path forward starts with a conversation.",
  body: "Speak confidentially with our admissions team about treatment, supportive lodging, insurance, and the next appropriate step.",
  primaryCta: { label: "Call Admissions", href: "tel:+16562323504" },
  secondaryCta: { label: "Verify Insurance", to: "/verify-insurance" },
  copyright: `© ${new Date().getFullYear()} Swiss Behavioral Health. All rights reserved.`,
} as const;

export const pageMeta = {
  "what-we-treat": {
    title: "What We Treat | Swiss Behavioral Health",
    description: "Explore care for adults with alcohol addiction, drug addiction and co-occurring mental health concerns at Swiss Behavioral Health in Oldsmar.",
  },
  "treatment-experience": {
    title: "Treatment Experience & Sample PHP Week | Swiss Behavioral Health",
    description: "Explore clinical care, wellness and family involvement at Swiss Behavioral Health. See proposed groups and an illustrative week of partial hospitalization in Oldsmar.",
  },
  "detox-coordination": {
    title: "Detox Coordination Before Treatment | Swiss Behavioral Health",
    description: "Admissions can connect you with a detox partner for evaluation and care, then help plan your next steps at Swiss Behavioral Health with your permission.",
  },
  home: {
    title: "Swiss Behavioral Health · Small by Design. Personal by Nature.",
    description:
      "Personalized substance use treatment for adults in Oldsmar, Florida, including care for co-occurring concerns. Separate supportive lodging in Safety Harbor.",
  },
  about: {
    title:
      "About Us · Small by Design. Personal by Nature. | Swiss Behavioral Health",
    description:
      "Learn why Swiss Behavioral Health is intentionally small — 14 beds by design, fostering deeper therapeutic relationships, seamless continuity of care, and treatment built around each individual.",
  },
  treatment: {
    title:
      "Levels of Care · PHP, IOP & OP | Swiss Behavioral Health",
    description:
      "Explore PHP, IOP and outpatient substance use treatment for adults in Oldsmar, plus help connecting with a detox partner when needed.",
  },
  insurance: {
    title: "Insurance & Payment | Swiss Behavioral Health",
    description:
      "Understand your insurance and payment options before treatment begins. Speak directly with Swiss Behavioral Health Admissions for the most current information.",
  },
  admissions: {
    title: "Admissions · What Happens When You Call | Swiss Behavioral Health",
    description:
      "Learn what happens when you call Swiss Behavioral Health about substance use treatment, detox coordination, insurance and next steps.",
  },
  contact: {
    title: "Contact · Speak With Swiss Behavioral Health",
    description:
      "Contact Swiss Behavioral Health for general questions, admissions information, or help understanding next steps in Oldsmar, Florida.",
  },
  team: {
    title: "Our Team · Clinical Staff & Leadership | Swiss Behavioral Health",
    description:
      "Meet the clinical team, leadership and administrative staff supporting adults in substance use treatment at Swiss Behavioral Health in Oldsmar, Florida.",
  },
  licensing: {
    title: "Florida DCF License & FARR Level IV Certification | Swiss Behavioral Health",
    description:
      "Verify Swiss Behavioral Health’s Florida DCF treatment license in Oldsmar and FARR Level IV certification for its recovery residence in Safety Harbor.",
  },
  faq: {
    title: "Frequently Asked Questions | Swiss Behavioral Health",
    description:
      "Answers to common questions about admissions, levels of care, insurance and confidentiality at Swiss Behavioral Health in Oldsmar, Florida.",
  },
  resources: {
    title: "Resources & Blog | Swiss Behavioral Health",
    description:
      "General education on recovery, levels of care, supporting a loved one, and understanding insurance for behavioral health treatment.",
  },
  privacy: {
    title: "Privacy Policy & Notice of Privacy Practices | Swiss Behavioral Health",
    description:
      "How Swiss Behavioral Health collects, uses and protects information, plus our Notice of Privacy Practices for health information.",
  },
  terms: {
    title: "Terms of Use | Swiss Behavioral Health",
    description:
      "The terms that govern use of the Swiss Behavioral Health website, including disclaimers regarding medical advice and emergencies.",
  },
} as const;
