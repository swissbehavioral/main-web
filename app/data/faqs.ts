/**
 * FAQ (§Exhibit A #13). Grouped, plain-English answers drawn from the site's
 * own admissions, treatment and insurance content. General information only —
 * never medical advice.
 */

export interface Faq {
  q: string;
  a: string;
}

export interface FaqGroup {
  id: string;
  title: string;
  items: Faq[];
}

export const faqs: FaqGroup[] = [
  {
    id: "admissions",
    title: "Admissions",
    items: [
      {
        q: "How do I get started?",
        a: "Call our admissions line or send a general inquiry. The first step is a confidential conversation about your current needs and whether Swiss Behavioral Health may be an appropriate fit.",
      },
      {
        q: "What happens after I reach out?",
        a: "We discuss your needs, review insurance or payment options where applicable, identify the appropriate level of care, and then coordinate the start of services when SBH is appropriate.",
      },
      {
        q: "Is my first conversation confidential?",
        a: "Admissions conversations are confidential. Please keep medical records, diagnoses and insurance identifiers out of general inquiries and chat; use the dedicated insurance form for the details requested there.",
      },
      {
        q: "Can I be admitted if I am in crisis right now?",
        a: "No. This website is not for emergencies. If you or someone else is in immediate danger, contact 911 or your local emergency service, or go to the nearest emergency department.",
      },
    ],
  },
  {
    id: "treatment",
    title: "Treatment & Programs",
    items: [
      {
        q: "What levels of care do you offer?",
        a: "PHP, IOP and outpatient describe treatment intensity. Confirm current program scope and availability with admissions. Primary mental health PHP and IOP are not currently advertised as available.",
      },
      {
        q: "How many therapy sessions will I have?",
        a: "Therapy frequency is agreed according to clinical needs and the specific program. Individual outpatient therapy does not automatically follow the schedule of a more intensive program.",
      },
      {
        q: "How large is the program?",
        a: "Intentionally small. Our supportive lodging is capped at 14 beds by design, which preserves therapeutic depth and access to clinical leadership.",
      },
      {
        q: "Do you involve families?",
        a: "Where clinically appropriate, yes. Family participation may include therapy, education, communication and guidance intended to support healthy boundaries.",
      },
      {
        q: "What therapies might be used?",
        a: "Treatment may draw from individual, group and family therapy, CBT, DBT, trauma-informed care, relapse prevention and psychoeducation, and wellness practices — when clinically appropriate and delivered by qualified clinicians.",
      },
    ],
  },
  {
    id: "insurance",
    title: "Insurance & Payment",
    items: [
      {
        q: "Do you accept insurance?",
        a: "Coverage varies. Speak directly with Admissions for the most current information about accepted insurance and payment options.",
      },
      {
        q: "How do I verify my benefits?",
        a: "Use the insurance verification request form on our Insurance & Payment page, or call Admissions. We will review options with you before treatment begins.",
      },
      {
        q: "What information should I not send online?",
        a: "Use the dedicated insurance verification form for the patient and policy details requested there. Do not put insurance identifiers in general inquiries or chat, or send medical records, medication lists, Social Security numbers or payment card details through website forms.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy & Confidentiality",
    items: [
      {
        q: "What information does this website collect?",
        a: "Only the information you choose to submit through an inquiry, insurance or chat form, plus basic technical data used to operate the site securely.",
      },
      {
        q: "Does the website collect medical information?",
        a: "The dedicated insurance form requests patient and policy information for a coverage review. General inquiry forms and chat are not clinical record systems. See our Privacy Policy and Notice of Privacy Practices for details.",
      },
      {
        q: "How is treatment information handled?",
        a: "Clinical records are handled separately from this website under applicable privacy law. The website itself is not a clinical record system.",
      },
    ],
  },
  {id:"mental-health",title:"Mental Health & Continuing Support",items:[
   {q:"Do I need a substance use diagnosis?",a:"No. Adults can ask about primary mental health assessment and individual therapy for depression, anxiety, trauma-related concerns, grief or emotional difficulties without a substance use diagnosis. Contact admissions for current availability."},
   {q:"Is primary mental health PHP or IOP available?",a:"Primary mental health PHP and IOP are not currently advertised as available. The initial focus is adult assessment and individual outpatient therapy; confirm current availability with SBH."},
   {q:"Are psychiatric assessment and medication management available?",a:"These services are planned, subject to confirmed provider availability and applicable licensing. They are not currently advertised as available."},
   {q:"Does OJV provide clinical treatment?",a:"No. SBH leads clinical care. The developing collaboration with Operation Jack’s Village concerns suitable nonclinical resources, education and community connections. Specific adult activities and aftercare arrangements are still being agreed."},
   {q:"Where are treatment and lodging located?",a:"Clinical treatment takes place in Oldsmar. Supportive lodging is separately located in Safety Harbor for suitable program participants, subject to availability. Lodging is not required for individual outpatient therapy."},
  ]},

];

/** Flat list — used for FAQPage structured data. */
export const allFaqs: Faq[] = faqs.flatMap((group) => group.items);