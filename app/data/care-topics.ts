import { treatmentAreas } from "./care";

/** These are conversation guides for adults and families. Specific services
 * and suitability still need to be confirmed with Admissions. */
export const substanceGuides = [
  {
    key: "benzodiazepines",
    slug: "benzodiazepines",
    area: "substance-use",
    menu: "Benzodiazepines",
    title: "Benzodiazepine use",
    summary: "If you’re worried about your use of benzodiazepines, you can ask about support even if you started with a prescription.",
    sections: [
      ["Before changing your dose",
       "Stopping a benzodiazepine suddenly can cause serious withdrawal. Speak with your prescriber before making any changes, even if you’ve been taking it as directed."],
      ["Getting ready for a conversation",
       "If you know the name of the medicine, tell your clinician how often you take it and what happens between doses. You can ask Admissions about connecting with a medical provider for an evaluation."],
    ],
    related: ["prescription-drugs", "multiple-substances"],
  },
  {
    key: "cannabis",
    slug: "cannabis",
    area: "substance-use",
    menu: "Cannabis",
    title: "Cannabis use",
    summary: "If you’re using cannabis more often than you intended, it may help to look at how it fits into your day and what you’d like to change.",
    sections: [
      ["Where does cannabis fit into your routine?",
       "You might use it to wind down after work or to fall asleep. Think about what happens on evenings when you plan to skip it. Share any changes you’ve noticed in your sleep, concentration or relationships."],
      ["What would feel different?",
       "A goal might be spending time with friends without using cannabis or finding another way to settle down at night. You can bring that goal to an assessment and ask what support might fit."],
    ],
    related: ["multiple-substances", "drugs"],
  },
  {
    key: "cocaine",
    slug: "cocaine",
    area: "substance-use",
    menu: "Cocaine",
    title: "Cocaine use",
    summary: "If cocaine use is affecting your health, work or relationships, you can talk with our team about your concerns and the support you need.",
    sections: [
      ["Talk through a recent experience",
       "What was happening before you used cocaine? What did the next day look like? Mentioning alcohol or other substances you used at the same time helps a clinician understand the whole experience."],
      ["Planning for familiar situations",
       "A clinician can help you identify situations associated with cravings and discuss ways to respond. You can also talk about who you would like involved in your recovery."],
    ],
    related: ["methamphetamine", "multiple-substances"],
  },
  {
    key: "fentanyl",
    slug: "fentanyl",
    area: "substance-use",
    menu: "Fentanyl",
    title: "Concerns about fentanyl",
    summary: "Fentanyl can be present in other drugs or counterfeit pills without someone knowing. If you suspect an overdose, call 911 immediately.",
    sections: [
      ["When you’re unsure what you took",
       "After any immediate medical needs have been addressed, you can talk with a clinician about what you thought you took and how you felt. It’s okay to say you’re unsure what was in it."],
      ["Support after emergency care",
       "If you’re planning to leave a hospital or detox facility, ask the discharge team about follow-up care. With your permission, SBH Admissions can discuss next steps with the provider and arrange an assessment when appropriate."],
    ],
    related: ["opioids", "multiple-substances"],
  },
  {
    key: "heroin",
    slug: "heroin",
    area: "substance-use",
    menu: "Heroin",
    title: "Heroin use",
    summary: "If you’re seeking help for heroin use, you may be worried about withdrawal or what will happen after detox. You can raise both questions on your first call.",
    sections: [
      ["When medical care may come first",
       "Tell Admissions whether you have a medical provider or have been through withdrawal before. If you need a detox evaluation, the team can help you connect with a partner who provides that care."],
      ["Staying connected after detox",
       "Before discharge, ask who you’ll see next, when you’ll meet and how your current care will continue. With your permission, the provider and SBH can discuss a follow-up assessment."],
    ],
    related: ["opioids", "fentanyl"],
  },
  {
    key: "methamphetamine",
    slug: "methamphetamine",
    area: "substance-use",
    menu: "Methamphetamine",
    title: "Methamphetamine use",
    summary: "Changes in sleep, work or time with family can help you start a conversation about methamphetamine use.",
    sections: [
      ["What has a recent week looked like?",
       "Describe when you used methamphetamine, how you felt afterward and how much rest you were able to get. Share any concerns about your mood or safety with a healthcare professional."],
      ["Building a routine you can keep",
       "If keeping appointments is difficult right now, tell Admissions what gets in the way. Ask how often you would need to attend and how therapy could fit alongside your work or family responsibilities."],
    ],
    related: ["cocaine", "prescription-stimulants"],
  },
  {
    key: "opioids",
    slug: "opioids",
    area: "substance-use",
    menu: "Opioids",
    title: "Opioid use",
    summary: "Opioids include some prescription pain medicines, heroin and fentanyl. You can ask for help if you’re worried about your use or supporting someone who is.",
    sections: [
      ["Starting with the care you already have",
       "If you take medication for pain or for opioid use disorder, tell the clinician what’s working and what concerns you. Ask your prescriber about any changes to your medication."],
      ["Questions for Admissions",
       "Ask whether you need a medical evaluation first and how appointments could fit with your current care. Admissions can explain what’s available at SBH and when another provider may be a better fit."],
    ],
    related: ["heroin", "fentanyl"],
  },
  {
    key: "prescription-drugs",
    slug: "prescription-drugs",
    area: "substance-use",
    menu: "Prescription medicines",
    title: "Concerns about prescription drug use",
    summary: "Taking extra doses, running out early or using a medicine prescribed to someone else can be reasons to talk with a healthcare professional.",
    sections: [
      ["Bring the medication details you have",
       "If you can, have the medication name and label handy when you speak with your clinician. Explain how you take it now, what it was meant to help with and what has changed."],
      ["Keeping your prescriber involved",
       "Ask your prescriber about your concerns before changing how you take a medicine. If you’re considering substance use treatment, ask how your current healthcare team could be involved with your permission."],
    ],
    related: ["benzodiazepines", "prescription-stimulants"],
  },
  {
    key: "prescription-stimulants",
    slug: "prescription-stimulants",
    area: "substance-use",
    menu: "Prescription stimulants",
    title: "Prescription stimulant use",
    summary: "If you’re taking a prescription stimulant more often than prescribed or using someone else’s medication, you can talk about it with a clinician.",
    sections: [
      ["What makes it hard to follow the prescription?",
       "A deadline, a long shift or pressure to stay focused might be part of the picture. Talk with your prescriber about when you take the medication and how you feel afterward."],
      ["Looking at the pressures behind use",
       "You can ask how individual therapy might help you handle demanding days. If another professional manages your prescription, ask how to keep them involved as you consider your options."],
    ],
    related: ["prescription-drugs", "methamphetamine"],
  },
  {
    key: "multiple-substances",
    slug: "multiple-substances",
    area: "substance-use",
    menu: "Multiple substances",
    title: "Use of multiple substances",
    summary: "Using alcohol, medicines or other drugs together or within a short time is sometimes called polysubstance use. If you suspect an overdose, call 911 immediately.",
    sections: [
      ["Talk about the whole picture",
       "When you speak with a clinician, include prescribed medicines, occasional use and anything you may have taken without knowing exactly what it contained. A recent example can make the conversation easier."],
      ["Where should I start?",
       "You can ask for help without choosing one substance as the main concern. Ask Admissions whether a medical evaluation should come first and how to plan for the situations in which you tend to use more than one substance."],
    ],
    related: ["alcohol", "prescription-drugs"],
  },
] as const;

export const guideIndex = {
  label: "Substance use guides",
  to: "/what-we-treat/drug-treatment#substance-guides",
  intro: "Choose a substance to find questions you can bring to a first conversation. Admissions can help you check which services are available and whether another provider may be a better fit.",
} as const;

/** Short guides within the two approved adult substance use care areas. */
export const careTopics = [
  {
    key: "alcohol",
    slug: "alcohol-treatment",
    area: "substance-use",
    menu: "Alcohol Addiction",
    title: "Alcohol Addiction",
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
    menu: "Drug Addiction",
    title: "Drug Addiction",
    summary: "Adults seeking help with drug use can speak with Swiss Behavioral Health about their concerns, previous care and the support they need now.",
    sections: [
      ["What to share on your first call",
       "Tell us which substances you’re concerned about and how use is affecting everyday life. If you’re calling for someone else, you can describe what you’ve noticed and ask how to help."],
      ["Finding the right starting point",
       "Admissions can discuss whether a referral to a detox partner may be needed first. An assessment helps the clinical team consider which level of care could fit your needs and responsibilities."],
    ],
  },
  ...substanceGuides,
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
/** Educational pages stay with their clinical category, outside the main menu. */
export const topicsFor = (area: CareTopic["area"]) =>
  careTopics.filter(topic => topic.area === area && !("related" in topic));

export function relatedTopics(topic: CareTopic) {
  if (!("related" in topic)) return topicsFor(topic.area).filter(other => other.key !== topic.key);
  return topic.related.map(key => careTopics.find(other => other.key === key)!);
}

/** The same three destinations drive the directory, menus and footer. */
export const careCategories = [
  ...topicsFor("substance-use"),
  ...treatmentAreas.filter(area => area.slug === "co-occurring-conditions"),
].map(({ slug, title, summary }) => ({ title, summary, to: "/what-we-treat/" + slug }));

/** Concise introductions for the three destinations in the public directory. */
export const directoryCards = careCategories.map((category) => {
  if (category.to === "/what-we-treat/alcohol-treatment")
    return { ...category, summary: "Personalized clinical care to address alcohol use and develop recovery skills." };
  if (category.to === "/what-we-treat/drug-treatment")
    return { ...category, summary: "Comprehensive care addressing substance use and individual recovery needs." };
  return {
    ...category,
    title: "Co-Occurring Mental Health Conditions",
    summary: "Integrated support for mental health conditions alongside substance use treatment.",
  };
});

export function categoryForTopic(topic: CareTopic) {
  if ("related" in topic) return careCategories.find(category => category.to === "/what-we-treat/drug-treatment");
  if (topic.area === "co-occurring-conditions") {
    return careCategories.find(category => category.to === "/what-we-treat/" + topic.area);
  }
}
