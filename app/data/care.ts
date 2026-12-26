/** Public service scope. Admission, provider availability and licensing are separate decisions. */
export const careStatus = {
  notice: "Florida DCF license",
  availability: "Our Oldsmar clinical center is licensed by Florida DCF for substance use treatment.",
  psychiatry: "Florida’s DCF directory does not list psychiatric services at our Oldsmar facility. Please ask Admissions about coordinating care with your own provider if you need psychiatric assessment or medication management.",
  levels: "These programs are for adults seeking substance use treatment. Admissions can help you compare the levels of care.",
  locations: "Clinical care takes place in Oldsmar. Supportive lodging is at a separate location in Safety Harbor for eligible participants, subject to availability.",
};

export const detox = {
  invitation: "You can call for yourself or someone you care about.",
  path: "/treatment/detox-coordination",
  label: "Detox Coordination",
  summary: "When detox is needed before treatment, our admissions team can help coordinate placement with one of our detox partners and plan the transition to continuing care at Swiss Behavioral Health.",
  title: "Detox Coordination Before Treatment",
  intro: "If you or a loved one needs detox before starting treatment, our admissions team can help connect you with one of our detox partners for evaluation and care. With your permission, we can work with the detox provider to plan what comes next, including an assessment for PHP, IOP, or outpatient care at Swiss Behavioral Health.",
  heading: "What to expect",
  steps: [
    {
      title: "Speak with Admissions.",
      body: "Tell us what’s happening and what kind of help you’re looking for.",
    },
    {
      title: "Connect with a detox partner if needed.",
      body: "We can help coordinate the referral. The detox provider evaluates your needs and recommends the appropriate care.",
    },
    {
      title: "Plan for care after detox.",
      body: "With your permission, we can coordinate with the provider before discharge and help plan your transition to SBH when one of our programs is a clinical fit.",
    },
  ],
} as const;

export const careOverview = {
  title: "Care for your individual recovery needs.",
  eyebrow: "What We Treat",
  summary: "Individualized treatment for adults with substance use disorders, including those with co-occurring mental health conditions.",
  prompt: "Not sure where to start?",
  invitation: "Our admissions team can help you explore appropriate treatment options.",
  intro: "We help adults with alcohol or drug use concerns, including people who are also facing mental health challenges.",
};

export const treatmentAreas = [
  {
    slug: "substance-use",
    title: "Substance Use",
    summary: "Personalized care for alcohol and drug use concerns, with attention to the person, their relationships and everyday life.",
    sections: [
      ["Care shaped around the individual", "Assessment helps the clinical team understand alcohol or drug use concerns and identify an appropriate plan. Individual attention, therapy, wellness and appropriate family involvement remain central to SBH’s approach."],
      ["The right level of support", "If you need detox first, Admissions can connect you with a detox partner for evaluation and care. Our team can help you plan for PHP, IOP or outpatient treatment when a program is a clinical fit."],
      ["Mental health matters too", "If anxiety, depression or trauma-related concerns are part of your experience, our team considers them alongside substance use when planning your care."],
      ["A setting with room for you", careStatus.locations],
    ],
  },
  {
    slug: "co-occurring-conditions",
    title: "Co-Occurring Mental Health",
    summary: "Our substance use programs are designed for adults, including those who also experience anxiety, depression, trauma-related concerns, or other mental health challenges.",
    sections: [
      ["Looking at the whole picture", "Mental health difficulties and substance use concerns can occur together. Assessment considers both, rather than treating either concern as the person’s whole story."],
      ["A personal plan", "Your substance use treatment plan may include individual therapy, family involvement and wellness activities based on your needs and preferences."],
      ["Choosing treatment intensity", "PHP, IOP and outpatient are different levels of care. Admissions can explain current program scope and help identify an appropriate next step. A co-occurring concern does not automatically mean that a particular level is suitable or available."],
      ["Connection beyond appointments", careStatus.locations],
    ],
  },
] as const;

export const support = {
  communityTitle: "Connections in your community",
  peerTitle: "How sharing an experience can help",
  peerExample: "Someone at a support group might describe asking a friend to sit beside them during their first call for help. A listener who’s been putting off that call may realize they can ask a friend to do the same.",
  title: "Support Beyond Treatment",
  summary: "Continuing care connects your treatment plan with everyday life, from family relationships to support in your community.",
  planning: "As you prepare for a change in care, you and your team can discuss what has helped, which appointments to arrange and who you want involved.",
  overlap: "You can start building community connections while you’re still in treatment. Clinical care and community support can overlap.",
  boundary: "Your clinical team helps you plan follow-up care. With your permission, the team can help you connect with a suitable provider or community resource.",
  stages: [
    { title: "Clinical Care", owner: "Led by SBH", body: "Assessment and therapy help you and your clinician identify goals, review progress and decide how much support you need." },
    { title: "Continuing-Care Planning", owner: "With your care team", body: "Discuss your next level of care, follow-up appointments, family involvement and resources that fit your daily routine." },
    { title: "Community Connection", owner: "Everyday support", body: "Local support groups, family education and meaningful activities can help you stay connected between appointments." },
  ],
};
