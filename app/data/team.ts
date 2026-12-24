/** Client-supplied leadership restored from the older swissbehavioural project. */
import { leadershipMembers } from "./recovered-content";

export interface TeamMember {
  id: string;
  photo: string;
  name: string;
  role: string;
  credentials: string;
  licenseNumber?: string;
  bio: string;
  works?: readonly string[];
  /** Client-supplied roster approved for display; not an independent credential check. */
  verified: boolean;
}

/** A roster entry can be announced before a biography and portrait are supplied. */
export function hasStaffProfile(member: TeamMember) {
  return member.verified && Boolean(member.bio.trim() && member.photo);
}

export const team = {
  eyebrow: "Our Team",
  heading: "Clinically Led. Personally Delivered.",
  intro:
    "Swiss Behavioral Health is guided by seasoned medical and addiction specialists working within a multidisciplinary team. Our low client-to-clinician ratio allows for real therapeutic depth.",
  members: [
    ...leadershipMembers,
    // Only the name and role have been supplied. No public bio route until both assets are ready.
    {
      id: "cecilia-williams",
      name: "Cecilia Williams",
      role: "Psychiatric Nurse Practitioner",
      credentials: "",
      bio: "",
      photo: "",
      verified: true,
    },
  ] as TeamMember[],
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