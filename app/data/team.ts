/** Public roster and biographies supplied by Swiss Behavioral Health. */
import { leadershipMembers } from "./recovered-content";
import { portrait } from "./team-portraits";

export interface TeamMember {
  id: string;
  photo: string;
  photoWidth?: number;
  photoHeight?: number;
  srcSet?: string;
  name: string;
  role: string;
  credentials: string;
  licenseNumber?: string;
  bio: string;
  works?: readonly string[];
  /** Client-supplied roster approved for display; not an independent credential check. */
  verified: boolean;
}

/** A missing headshot should never prevent someone from reading an approved biography. */
export function hasStaffProfile(member: TeamMember) {
  return member.verified && Boolean(member.bio.trim());
}

export const clinicalTeam: TeamMember[] = [
  ...leadershipMembers,
  {
    id: "cecilia-williams",
    name: "Cecilia Williams",
    role: "Psychiatric Nurse Practitioner",
    credentials: "DNP, APRN, FNP, PMHNP-BC",
    bio: [
      "Cecilia is a dual-certified Family and Psychiatric Mental Health Nurse Practitioner. She earned her Doctor of Nursing Practice from Gannon University and completed her postgraduate psychiatric nursing certification at the University of Miami.",
      "Her extensive clinical experience spans addiction treatment, inpatient and outpatient behavioral healthcare, and community medicine. Cecilia takes a holistic, patient-centered approach, recognizing the importance of physical health, emotional well-being and lifestyle in long-term recovery.",
      "At Swiss Behavioral Health, she provides psychiatric evaluations and ongoing psychiatric care, working collaboratively with the clinical team to support individualized treatment and recovery.",
    ].join("\n\n"),
    ...portrait("cecilia-williams", 1184, 1328),
    verified: true,
  },
];

export const organizationalTeam: TeamMember[] = [
  {
    id: "ali-mirza",
    name: "Ali Mirza",
    role: "Founder & CEO",
    credentials: "",
    bio: [
      "Ali Mirza brings over 15 years of international experience in financial services, risk management and executive leadership, having held senior positions at leading multinational financial institutions across London, Zurich and the United States. His academic background includes three master's degrees, one of which is from the University of Oxford.",
      "After a successful corporate career, Ali felt a growing desire to build something with a more direct and meaningful impact on people's lives. Having witnessed members of his own family struggle with mental health challenges and addiction, he was inspired to establish Swiss Behavioral Health, combining his experience in leadership, governance and operational excellence with a commitment to compassionate, personalized behavioral healthcare.",
      "Together with his family, Ali has built Swiss Behavioral Health around three core pillars: clinical excellence, wellness and family. His vision is to create a treatment environment where individuals are never just a number and where quality of care takes precedence over scale.",
    ].join("\n\n"),
    ...portrait("ali-mirza", 1254, 1254),
    verified: true,
  },
  {
    id: "alaa-barhoom",
    name: "Alaa Barhoom",
    role: "Administrator and Group Facilitator",
    credentials: "PhD",
    bio: [
      "Alaa holds a PhD specializing in 19th-century American Literature and a master's degree in English Literature from the University of Essex in the United Kingdom, with an international professional background in education, academic advising and research.",
      "At Swiss Behavioral Health, Alaa brings her passion for literature, the arts and creative expression to the wellness component of the program. Through literary discussions, creative writing and arts-based enrichment activities, she aims to encourage self-expression, personal reflection and discovery among individuals on their recovery journey.",
      "As part of the founding family, Alaa is actively involved in fostering the warm, welcoming and personalized environment that defines Swiss Behavioral Health.",
    ].join("\n\n"),
    ...portrait("alaa-barhoom", 864, 1152),
    verified: true,
  },
  {
    id: "ashley-quigley",
    name: "Ashley Quigley",
    role: "Director of Business Development",
    credentials: "",
    bio: [
      "Ashley brings over 16 years of professional experience in relationship management, business operations and regulatory compliance. Her more recent experience in recovery support services has strengthened her understanding of the challenges individuals and families face when seeking treatment.",
      "At Swiss Behavioral Health, Ashley focuses on building meaningful community partnerships, strengthening referral relationships and connecting individuals and families with appropriate treatment and recovery resources.",
    ].join("\n\n"),
    ...portrait("ashley-quigley", 1024, 1059),
    verified: true,
  },
];

export const team = {
  eyebrow: "Our Team",
  heading: "Clinically Led. Personally Delivered.",
  intro:
    "Swiss Behavioral Health is guided by seasoned medical and addiction specialists working within a multidisciplinary team. Our low client-to-clinician ratio allows for real therapeutic depth.",
  organizationHeading: "Leadership & administration",
  members: [...clinicalTeam, ...organizationalTeam],
  /** Structural description of the care team — not individual claims. */
  disciplines: [
    {
      title: "Medical leadership",
      body: "Medical leadership supports clinical review and coordination with other providers when appropriate.",
    },
    {
      title: "Primary clinicians",
      body: "Individual therapy with a primary clinician, with frequency agreed according to the program and clinical needs.",
    },
    {
      title: "Group & family therapists",
      body: "Group therapy where included in the program, plus family therapy and education where clinically appropriate and with appropriate consent.",
    },
    {
      title: "Nursing & support staff",
      body: "Support coordinated according to the program and individual needs. Separate supportive lodging is not an inpatient or hospital setting.",
    },
    {
      title: "Wellness in daily life",
      body: "Patients and clinicians can discuss daily habits and support between sessions as part of recovery planning.",
    },
  ],
  pendingNotice:
    "Speak with Admissions about the clinicians involved in your care, their professional roles, and their credentials. We can explain how the care team is matched to individual treatment needs.",
} as const;

// Keep the directory grouped by role. Introduce the founder first on the homepage.
export const homeTeam = [
  ...team.members.filter(member => member.id === "ali-mirza"),
  ...team.members.filter(member => member.id !== "ali-mirza"),
].filter(hasStaffProfile);
