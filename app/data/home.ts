import { detox } from "./care";

/** Short introductions for the front page. Extended content lives on the linked pages. */
export const home = {
  programs: {
    label: "Our Treatment Programs",
    heading: "A more personal approach to addiction recovery.",
    intro:
      "Comprehensive treatment for adults struggling with alcohol and drug addiction, including those with co-occurring mental health conditions.",
    items: [
      {
        title: detox.label,
        text: "We coordinate with trusted detox providers to support a safe transition into treatment.",
        to: detox.path,
      },
      {
        title: "Partial Hospitalization (PHP)",
        text: "Intensive, structured clinical care and comprehensive therapeutic support.",
        to: "/treatment/php",
      },
      {
        title: "Intensive Outpatient (IOP)",
        text: "Structured treatment with greater flexibility as recovery progresses.",
        to: "/treatment/iop",
      },
      {
        title: "Outpatient Treatment (OP)",
        text: "Ongoing therapeutic support for sustained recovery.",
        to: "/treatment/op",
      },
    ],
  },
  philosophy: {
    heading: "Three Pillars. One Purpose.",
    items: [
      {
        title: "Clinical Excellence",
        text: "Individual attention from a team that gets to know you.",
        to: "/treatment#therapies",
        photo: "counseling",
      },
      {
        title: "Wellness",
        text: "Time to rest, reflect and build routines that support recovery.",
        to: "/treatment#approach",
        photo: "quiet",
      },
      {
        title: "Family",
        text: "A place for the people you love to learn how to support you.",
        to: "/treatment#families",
        photo: "family",
      },
    ],
  },
  setting: {
    heading: "A welcoming environment for recovery.",
    text: "Our clinical center in Oldsmar and serene supportive lodging in Safety Harbor provide thoughtfully designed spaces for treatment, connection and personal reflection.",
  },
  team: "Meet Our Clinical Team",
  admissions: {
    heading: "Admissions and Insurance",
    text: "Tell us what’s happening. We’ll talk through your options, check your insurance benefits and help you decide what comes next.",
  },
} as const;
