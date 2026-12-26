import type { ContentBlock } from "../lib/content.types";

/** Client v8 curriculum. The sample describes PHP only. Topic keys, the six
 * session positions and their categories are structural, separate from copy. */
export const experiencePath = "/treatment-experience";
export const experience = {
  title: "Recovery is more than overcoming addiction.",
  eyebrow: "Our treatment experience",
  summary:
    "Our three pillars bring together clinical care, practical learning and meaningful personal development to help you build a life in recovery.",
  clinical: {
    label: "Clinical Excellence",
    title: "Understand yourself. Build recovery skills.",
    intro:
      "Under the leadership of Clinical Director Kelly Caleb, LCSW, MCAP, QS, our program combines evidence-based approaches with individualized care from a multidisciplinary clinical and medical team. Explore the proposed groups and the practical skills each is designed to develop.",
    topics: [
      [
        "Understanding Your Addiction",
        "Explore personal patterns of substance use and motivations for change.",
        "A clearer understanding of your recovery needs.",
      ],
      [
        "Changing the Way You Think",
        "Practice CBT techniques to challenge unhelpful thinking.",
        "Tools for making healthier decisions.",
      ],
      [
        "Taking Control of Your Emotions",
        "Explore anger, impulsivity and emotional regulation.",
        "Strategies for responding rather than reacting.",
      ],
      [
        "Managing Triggers and Cravings",
        "Identify triggers and practice responding to cravings.",
        "A personal toolkit for high-risk situations.",
      ],
      [
        "Mental Health and Addiction",
        "Explore how co-occurring mental health conditions affect substance use and recovery.",
        "Greater understanding of your emotional wellbeing.",
      ],
      [
        "Coping with Life’s Challenges",
        "Practice DBT-informed coping and distress tolerance skills.",
        "Healthier responses to stress and uncertainty.",
      ],
      [
        "Protecting Your Recovery",
        "Recognize warning signs and develop relapse prevention strategies.",
        "A personalized relapse prevention plan.",
      ],
      [
        "Recovery in Practice",
        "Apply therapeutic skills through exercises and real-life scenarios.",
        "Confidence using recovery skills outside treatment.",
      ],
    ],
  },
  wellness: {
    label: "Wellness",
    title: "Restoring Balance. Rediscovering Potential.",
    intro:
      "Developed with our clinical team, these proposed activities complement treatment through mindful movement, creative expression, healthy routines and practical skills for life beyond addiction.",
    areas: [
      {
        id: "mind-body",
        title: "Mind & Body",
        intro: "Find space for reflection, relaxation and mindful movement.",
        topics: [
          [
            "Yoga",
            "Explore accessible guided movement and breathing.",
            "Body awareness and relaxation.",
          ],
          [
            "Guided Meditation",
            "Practice mindfulness and grounding exercises.",
            "Tools for present-moment awareness.",
          ],
          [
            "Sound Baths",
            "Experience guided relaxation using gentle sounds.",
            "An opportunity for rest and reflection.",
          ],
          [
            "Mindfulness and Stress Management",
            "Practice relaxation and grounding techniques.",
            "Tools for everyday stress.",
          ],
        ],
      },
      {
        id: "creative-expression",
        title: "Literature & Creative Expression",
        intro:
          "Dr. Alaa Barhoom, a member of our founding family with a PhD in 19th-century American literature, is the proposed facilitator. Sessions would explore resilience, identity and personal growth through classic and contemporary literature, storytelling, creative writing and art.",
        topics: [
          [
            "Literature & Life",
            "Explore short readings and familiar stories through conversations about courage, belonging, choices and resilience.",
            "New perspectives on identity and personal growth.",
          ],
          [
            "Creative Writing & Journaling",
            "Use storytelling, poetry and writing prompts to explore ideas and aspirations.",
            "A creative outlet for reflection.",
          ],
          [
            "Art & Creative Wellness",
            "Explore painting, drawing and guided creative projects.",
            "Opportunities for self-expression and reflection.",
          ],
        ],
      },
      {
        id: "physical-wellbeing",
        title: "Physical Wellbeing",
        intro:
          "Build healthier habits through movement, nutrition and time outdoors.",
        topics: [
          [
            "Nutrition and Physical Health",
            "Explore nutrition, sleep and physical activity in recovery.",
            "Healthier lifestyle choices.",
          ],
          [
            "Movement and Recreation",
            "Explore structured movement and recreational activities.",
            "Healthy ways to spend time.",
          ],
          [
            "Building Healthy Habits",
            "Explore routines, time management and responsibilities.",
            "A sustainable daily structure.",
          ],
        ],
      },
      {
        id: "life-beyond-addiction",
        title: "Life Beyond Addiction",
        intro:
          "Our founder, Ali Mirza, brings experience in finance and risk management to proposed Financial Wellness sessions. This personal development program would help participants build practical skills, confidence and direction for their next chapter.",
        topics: [
          [
            "Financial Wellness",
            "Explore budgeting, spending habits, debt and everyday financial decisions through interactive exercises.",
            "Practical tools for rebuilding financial stability.",
          ],
          [
            "Rediscovering Your Purpose",
            "Identify strengths, interests and values.",
            "A clearer sense of direction.",
          ],
          [
            "Career and Education",
            "Explore employment, education and professional development.",
            "A practical plan for your next chapter.",
          ],
          [
            "Designing Your Future",
            "Establish realistic personal goals.",
            "A personal action plan.",
          ],
        ],
      },
    ],
    note: "These proposed activities are subject to clinical review and facilitator availability. The educational sessions with Dr. Alaa Barhoom and Ali Mirza are nonclinical.",
  },
  family: {
    label: "Family",
    title: "Recovery is a journey for the whole family.",
    intro:
      "When someone you love is struggling with addiction, it can be difficult to know where to turn. At Swiss Behavioral Health, we understand that families need support, reassurance and guidance, too.",
    body: "Because we’re deliberately small, our clinical team has the opportunity to know each individual personally. Through family sessions, education and ongoing communication, we help loved ones feel connected and supported throughout recovery.",
    subtitle: "How we support families",
    topics: [
      [
        "Family Sessions",
        "A supportive space to work through challenges, strengthen relationships and rebuild trust.",
      ],
      [
        "Family Education",
        "Helping loved ones better understand addiction, recovery and how to provide meaningful support.",
      ],
      [
        "Staying Connected",
        "Meaningful communication with our team, with appropriate patient consent and respect for confidentiality.",
      ],
      [
        "Preparing for the Next Chapter",
        "Helping families navigate the transition beyond treatment.",
      ],
    ],
    message:
      "When someone you love comes into our care, we want you to feel supported, too.",
  },
  week: {
    label: "Sample PHP week",
    title: "What your week could look like.",
    intro:
      "A balance of structured clinical groups, practical learning, wellness and relationship skills.",
    legend: [
      "Clinical group",
      "Wellness / education",
      "Family / relationships",
    ],
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    sessions: [
      "Morning group 1",
      "Morning group 2",
      "Midday",
      "Afternoon 1",
      "Afternoon 2",
      "Afternoon 3",
    ],
    plan: [
      [
        ["Understanding Your Addiction", "clinical"],
        ["Changing the Way You Think", "clinical"],
        ["Lunch", "break"],
        ["Financial Wellness", "wellness"],
        ["Fitness & Movement", "wellness"],
        ["Literature & Creative Expression", "wellness"],
      ],
      [
        ["Taking Control of Your Emotions", "clinical"],
        ["Triggers & Cravings", "clinical"],
        ["Lunch", "break"],
        ["Rediscovering Your Purpose", "wellness"],
        ["Yoga", "wellness"],
        ["Healthy Boundaries", "family"],
      ],
      [
        ["Protecting Your Recovery", "clinical"],
        ["Nutrition & Physical Health", "clinical"],
        ["Lunch", "break"],
        ["Career & Education", "wellness"],
        ["Outdoor Recreation", "wellness"],
        ["Building Your Support Network", "family"],
      ],
      [
        ["Coping with Life’s Challenges", "clinical"],
        ["Recovery in Practice", "clinical"],
        ["Lunch", "break"],
        ["Building Healthy Habits", "wellness"],
        ["Guided Meditation", "wellness"],
        ["Effective Communication", "family"],
      ],
      [
        ["Mental Health & Addiction", "clinical"],
        ["Rebuilding Relationships", "family"],
        ["Lunch", "break"],
        ["Designing Your Future", "wellness"],
        ["Sound Bath / Relaxation", "wellness"],
        ["Creative Writing / Reflection", "wellness"],
      ],
    ],
    note: "This sample PHP week is illustrative and subject to clinical approval and facilitator availability. Saturday programming is pending. Individual therapy, family sessions and medical appointments are arranged according to treatment plans. Activities vary by level of care and individual needs.",
  },
} as const;

export type ExperienceTopic =
  readonly [string, string, string] | readonly [string, string];
type Field = ContentBlock & { label: string; lines?: readonly string[] };
const heading = (text: string): Field => ({
  type: "heading",
  label: "Heading",
  text,
});
const paragraph = (text: string, label = "Introduction"): Field => ({
  type: "paragraph",
  label,
  text,
});
const topic = (parts: ExperienceTopic): Field => ({
  type: "list",
  text: parts.join("\n"),
  label: parts[0],
  lines: ["Topic", "Description", "Takeaway"].slice(0, parts.length),
});

const { clinical, wellness, family, week } = experience;

/** Each group has a stable public anchor and a matching dashboard section.
 * A list groups one topic or day so staff can edit it without moving a cell. */
export const experienceGroups = [
  {
    id: "clinical",
    label: clinical.label,
    fields: [
      heading(clinical.title),
      paragraph(clinical.intro),
      ...clinical.topics.map(topic),
    ],
  },
  {
    id: "wellness",
    label: "Wellness overview",
    fields: [
      heading(wellness.title),
      paragraph(wellness.intro),
      paragraph(wellness.note, "Availability"),
    ],
  },
  ...wellness.areas.map((area) => ({
    id: area.id,
    label: area.title,
    fields: [
      heading(area.title),
      paragraph(area.intro),
      ...area.topics.map(topic),
    ],
  })),
  {
    id: "family",
    label: family.label,
    fields: [
      heading(family.title),
      paragraph(family.intro),
      paragraph(family.body, "Family involvement"),
      heading(family.subtitle),
      ...family.topics.map(topic),
      paragraph(family.message, "Closing message"),
    ],
  },
  {
    id: "week",
    label: week.label,
    fields: [
      heading(week.title),
      paragraph(week.intro),
      paragraph(week.note, "Sample schedule and availability"),
      ...week.plan.map((day, i): Field => ({
        type: "list",
        text: day.map(([text]) => text).join("\n"),
        label: week.days[i],
        lines: week.sessions,
      })),
    ],
  },
];
export const experienceFields = experienceGroups.flatMap(
  (group) => group.fields,
);
