import { careStatus } from "./care";
import {programs as sharedPrograms} from "./site";
/**
 * Levels of care — overview data (§Exhibit A #5) and per-program page content
 * (#6–9). Program pages must reflect the levels the Client is actually
 * licensed for (Exhibit A). Current service availability must be confirmed with SBH.
 *
 * Clinical definitions below are standard, publicly documented descriptions of
 * each level of care. They are educational and deliberately avoid inventing
 * Client-specific schedules or promises; exact schedules are confirmed with the
 * clinical team during admissions.
 */

export interface ProgramDetail {
  code: "PHP" | "IOP" | "OP";
  slug: string;
  name: string;
  tagline: string;
  description: string;
  definition: string;
  typicalSchedule: { label: string; value: string }[];
  scheduleNote: string;
  whoFor: string[];
  includes: string[];
  family: string;
  transition: string;
  faqs: { q: string; a: string }[];
  /** Whether the Client has confirmed licensure for this level of care. */
  availability: "confirm-with-admissions";
}

export const programs = {
  eyebrow: "Levels of Care",
  heading: sharedPrograms.heading,
  intro:
    sharedPrograms.intro,
  note: careStatus.levels,
} as const;

const scheduleNote = "Ask Admissions to confirm your treatment days, times and transportation arrangements before you travel.";

export const programLevels: ProgramDetail[] = [
  {
    code: "PHP",
    slug: "php",
    name: "Partial Hospitalization Program",
    tagline: "Intensive, structured support without inpatient admission.",
    description:
      "Structured, intensive behavioral health treatment for individuals who require significant clinical support outside a hospital setting.",
    definition:
      "PHP is our most structured outpatient option for adults seeking substance use treatment. You attend clinical programming during the day and return home or to separate supportive lodging, if arranged, in the evening.",
    typicalSchedule: [
      { label: "Weekly rhythm", value: "Structured treatment days with more clinical time than IOP" },
      { label: "During treatment", value: "Group therapy, individual sessions and recovery planning" },
      { label: "Between visits", value: "Practice new skills at home or in supportive lodging" },
    ],
    scheduleNote,
    whoFor: [
      "Individuals needing significant clinical support outside a hospital setting",
      "Those stepping down from a higher level of care",
      "Adults who benefit from structured treatment days and can return home or to separate lodging afterward",
    ],
    includes: [
      "Individual therapy with frequency agreed according to the program and clinical needs",
      "Group therapy focused on recovery skills",
      "Family therapy and psychoeducation where clinically appropriate",
      "Clinical review and coordination with other providers when appropriate",
      "Wellness programming, including movement, mindfulness and recreation",
    ],
    family:
      "Where clinically appropriate, family members are engaged through structured family therapy sessions, psychoeducation and guided communication strategies.",
    transition: "As your needs change, you and your clinical team can review whether moving to IOP or outpatient care makes sense. The decision is based on your progress and the support you need.",
    faqs: [
      {
        q: "Is PHP the same as inpatient or residential treatment?",
        a: "No. PHP takes place during the day. You return home or to separate supportive lodging, if arranged, in the evening.",
      },
      {
        q: "How long does PHP last?",
        a: "Length of stay varies by individual and clinical need. Your recommended duration is discussed at admission and reviewed as progress is made.",
      },
      {
        q: "Does PHP include lodging?",
        a: "Lodging is arranged separately. Ask Admissions about eligibility, availability and costs for our 14-bed setting beside Philippe Park in Safety Harbor.",
      },
    ],
    availability: "confirm-with-admissions",
  },
  {
    code: "IOP",
    slug: "iop",
    name: "Intensive Outpatient Program",
    tagline: "Structured therapy with room for real life.",
    description:
      "Structured therapy and recovery planning with greater independence and flexibility as clinically appropriate.",
    definition:
      "IOP combines group and individual therapy with recovery planning for adults addressing substance use. Its part-time structure leaves more room than PHP for work, study and family responsibilities.",
    typicalSchedule: [
      { label: "Weekly rhythm", value: "Recurring, part-time sessions with time for daily responsibilities" },
      { label: "During treatment", value: "Group work on coping skills, individual therapy and recovery planning" },
      { label: "Between visits", value: "Try strategies in everyday situations and discuss how they worked at your next session" },
    ],
    scheduleNote,
    whoFor: [
      "Individuals who need structured support while maintaining daily responsibilities",
      "Those stepping down from PHP",
      "People who are medically stable and do not require daily oversight",
    ],
    includes: [
      "Individual therapy with frequency agreed according to the program and clinical needs",
      "Group therapy focused on coping skills and recovery planning",
      "Relapse prevention and psychoeducation",
      "Family support where clinically appropriate",
      "Wellness practices integrated into the treatment plan",
    ],
    family:
      "Family participation may include therapy, education, communication and guidance intended to help loved ones understand recovery and support healthy boundaries.",
    transition: "If you need less structure, your team may recommend outpatient care. If more support would help, you can discuss an assessment for PHP. Your plan can change as your needs change.",
    faqs: [
      {
        q: "Can I work or study while in IOP?",
        a: "Yes. IOP is designed as a part-time schedule so participants can maintain responsibilities alongside treatment, where clinically appropriate.",
      },
      {
        q: "What is the difference between PHP and IOP?",
        a: "Both are structured outpatient levels of care. PHP provides more hours per week and more daily structure; IOP provides fewer hours with greater independence.",
      },
      {
        q: "Can I move between levels of care?",
        a: "Yes. The appropriate level of care can change throughout recovery, and treatment is adjusted as clinically indicated.",
      },
    ],
    availability: "confirm-with-admissions",
  },
  {
    code: "OP",
    slug: "op",
    name: "Outpatient Program",
    tagline: "Ongoing therapy and support as recovery continues.",
    description:
      "Ongoing therapy and clinical support for people who require a lower level of treatment intensity.",
    definition:
      "Outpatient care offers ongoing substance use treatment through scheduled appointments. It can be a starting point for adults who need less structure or a way to continue care after PHP or IOP.",
    typicalSchedule: [
      { label: "Weekly rhythm", value: "Appointments scheduled around clinical needs, with fewer treatment hours than IOP" },
      { label: "During treatment", value: "Individual therapy, progress reviews and group or family sessions when appropriate" },
      { label: "Between visits", value: "Work on personal goals and stay connected with support in the community" },
    ],
    scheduleNote,
    whoFor: [
      "Individuals transitioning down from IOP or PHP",
      "People needing continued clinical support with minimal time commitment",
      "Those who want regular access to a clinician",
    ],
    includes: [
      "Individual therapy with a primary clinician",
      "Ongoing recovery planning and review",
      "Relapse prevention and psychoeducation",
      "Family support where clinically appropriate",
      "Coordination and referral with community providers as needed",
    ],
    family:
      "Family involvement is tailored to each individual and may include education and guidance where clinically appropriate.",
    transition: "You and your clinician can review how often to meet, plan for continuing support or discuss an assessment for IOP or PHP if you need more structure.",
    faqs: [
      {
        q: "Is outpatient right for me?",
        a: "Outpatient suits individuals who require a lower level of treatment intensity. The admissions team can help identify the appropriate level of care.",
      },
      {
        q: "Can I start at outpatient level?",
        a: "Yes. Not everyone needs a higher level of care. The recommended level is determined during the initial clinical conversation.",
      },
      {
        q: "Do you offer outpatient after a higher level of care?",
        a: "Outpatient care can follow PHP or IOP when the clinical team determines that fewer hours of structured support are appropriate.",
      },
    ],
    availability: "confirm-with-admissions",
  },
];

export function getProgram(slug: string): ProgramDetail | undefined {
  return programLevels.find((program) => program.slug === slug);
}

export function isProgramSlug(slug: string): boolean {
  return programLevels.some((program) => program.slug === slug);
}