import { detox } from "./care";

/** Short introductions for the front page. Extended content lives on the linked pages. */
export const home = {
  programs: {
    label: "Treatment programs",
    heading: "A more personal approach to addiction recovery.",
    intro:
      "We specialize in treatment for adults with alcohol and drug addiction, including co-occurring mental health conditions.",
    items: [
      {
        title: detox.label,
        text: "We coordinate with trusted detox providers to support your transition into treatment.",
        to: detox.path,
      },
      {
        title: "Partial Hospitalization (PHP)",
        text: "Structured, intensive outpatient care with comprehensive therapeutic support.",
        to: "/treatment/php",
      },
      {
        title: "Intensive Outpatient (IOP)",
        text: "Structured treatment with greater flexibility as recovery progresses.",
        to: "/treatment/iop",
      },
      {
        title: "Outpatient Treatment (OP)",
        text: "Ongoing therapeutic support as individuals transition toward independent living.",
        to: "/treatment/op",
      },
    ],
  },
  philosophy: {
    heading: "Three Pillars. One Purpose.",
    intro: "More than overcoming addiction. Building the foundations for a meaningful life in recovery.",
    items: [
      {
        title: "Clinical Excellence",
        text: "Led by our clinical team, develop practical coping skills and build the foundations for lasting recovery.",
        to: "/treatment-experience#clinical",
        photo: "counseling",
      },
      {
        title: "Wellness",
        text: "Reconnect through mindful movement, creative expression, physical wellbeing and practical skills for life beyond addiction.",
        to: "/treatment-experience#wellness",
        photo: "quiet",
      },
      {
        title: "Family",
        text: "Your family matters to us, too. We believe families deserve compassion, guidance and support throughout recovery.",
        to: "/treatment-experience#family",
        photo: "family",
      },
    ],
  },
  signature: {
    heading: "Life Beyond Addiction.",
    text: "From financial wellness and career development to healthy relationships and everyday life skills, prepare for your next chapter.",
  },
  setting: {
    heading: "A welcoming environment for recovery.",
    text: "Our clinical center in Oldsmar and serene supportive lodging in Safety Harbor offer thoughtfully designed spaces for treatment, connection and personal reflection.",
    detail: "Every lodging unit features a private bathroom.",
  },
  team: "The people behind your care.",
  admissions: {
    heading: "Take the first step.",
    text: "Our admissions team is here to help you understand your treatment options, insurance benefits and next steps.",
  },
} as const;
