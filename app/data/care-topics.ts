/** Short guides within the two approved adult substance use care areas. */
export const careTopics = [
  {
    key: "alcohol",
    slug: "alcohol-treatment",
    area: "substance-use",
    menu: "Alcohol use treatment",
    title: "Alcohol use treatment",
    summary: "If drinking is affecting your daily routine, work or relationships, you can talk with our admissions team about treatment for alcohol use in Oldsmar.",
    sections: [
      ["What has changed for you?",
       "You can start with a recent experience, such as missing plans with family or finding it hard to cut back. Tell us what you would like to change and what has helped you in the past."],
      ["When detox may come first",
       "If you need detox first, Admissions can connect you with a detox partner for evaluation. With your permission, we can work with the provider to plan your next steps before discharge."],
    ],
  },
  {
    key: "drugs",
    slug: "drug-treatment",
    area: "substance-use",
    menu: "Drug use treatment",
    title: "Drug use treatment",
    summary: "Adults seeking help with drug use can speak with Swiss Behavioral Health about their concerns, previous care and the support they need now.",
    sections: [
      ["What to share on your first call",
       "Tell us which substances you’re concerned about and how use is affecting everyday life. If you’re calling for someone else, you can describe what you’ve noticed and ask how to help."],
      ["Finding the right starting point",
       "Admissions can discuss whether a referral to a detox partner may be needed first. An assessment helps the clinical team consider which level of care could fit your needs and responsibilities."],
    ],
  },
  {
    key: "anxiety",
    slug: "anxiety-and-substance-use",
    area: "co-occurring-conditions",
    menu: "Anxiety",
    title: "Anxiety and substance use",
    summary: "If anxiety is part of your experience with alcohol or drug use, you can bring both concerns to your substance use assessment.",
    sections: [
      ["When worry affects daily life",
       "You might notice anxiety before a social event or after a difficult day. Sharing what happens before and after you drink or use drugs can help your clinician understand where you want support."],
      ["A goal for individual therapy",
       "One starting point might be getting through a stressful conversation without turning to alcohol or drugs. You and your therapist can choose a goal that fits your life and review how it’s going."],
    ],
  },
  {
    key: "depression",
    slug: "depression-and-substance-use",
    area: "co-occurring-conditions",
    menu: "Depression",
    title: "Depression and substance use",
    summary: "For adults seeking help with alcohol or drug use, our clinical team considers how depression may affect daily routines, relationships and participation in treatment.",
    sections: [
      ["Talking about difficult days",
       "If low mood makes it hard to keep appointments, stay in touch with people or follow a routine, tell us. These details can help the team understand what makes it harder to seek help."],
      ["Support between appointments",
       "As part of substance use treatment, you can discuss small goals for the week and who you would like involved. With your agreement, family members may take part where appropriate."],
    ],
  },
  {
    key: "trauma",
    slug: "trauma-and-substance-use",
    area: "co-occurring-conditions",
    menu: "Trauma-related concerns",
    title: "Trauma and substance use",
    summary: "Past experiences can be an important part of a conversation about alcohol or drug use. Our team takes trauma-related concerns into account when planning substance use treatment.",
    sections: [
      ["Starting the conversation",
       "You can begin by telling Admissions what would help you feel more comfortable during an assessment. A question about privacy, who will be present or what the first visit involves is a good place to start."],
      ["Planning care together",
       "In individual therapy, you can discuss situations that make recovery harder and what support feels useful. Your preferences can also guide conversations about family involvement."],
    ],
  },
] as const;

export type CareTopic = (typeof careTopics)[number];
export const topicForPage = (id: string) => careTopics.find(topic => "page-topic-" + topic.key === id);
export const topicPath = (topic: CareTopic) => "/what-we-treat/" + topic.slug;
export const topicsFor = (area: CareTopic["area"]) => careTopics.filter(topic => topic.area === area);
