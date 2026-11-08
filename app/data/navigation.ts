/** Public navigation content. Destinations refer to existing site routes. */
export type NavigationArt =
  "approach" | "treatment" | "admissions" | "resources";
export interface NavigationCard {
  title: string;
  description: string;
  to: string;
  art: NavigationArt;
  label: string;
}

export const navigationPanels = {
 care: {label:"What We Treat",heading:"Care shaped around your needs",caption:"Mental health, substance use, or both",cards:[
 {title:"Substance Use",description:"Personalized care for alcohol and drug use concerns.",to:"/what-we-treat/substance-use",art:"treatment",label:"What We Treat"},
 {title:"Primary Mental Health",description:"Adult assessment and individual therapy; no substance use diagnosis required.",to:"/what-we-treat/primary-mental-health",art:"approach",label:"What We Treat"},
 {title:"Co-Occurring Conditions",description:"Care planning for mental health and substance use concerns together.",to:"/what-we-treat/co-occurring-conditions",art:"treatment",label:"What We Treat"},
 ]},
  treatment: {
    label: "Levels of Care",
    heading: "Find your level of care",
    caption: "Treatment & programs",
    cards: [
      {
        title: "Partial hospitalization",
        description:
          "Intensive, structured support outside an inpatient setting.",
        to: "/treatment/php",
        art: "treatment",
        label: "PHP",
      },
      {
        title: "Intensive outpatient",
        description:
          "Structured therapy with greater independence and flexibility.",
        to: "/treatment/iop",
        art: "treatment",
        label: "IOP",
      },
      {
        title: "Outpatient care",
        description:
          "Ongoing therapy and support at a lower level of intensity.",
        to: "/treatment/op",
        art: "treatment",
        label: "OP",
      },
    ],
  },
  about: {
    label: "About us",
    heading: "Thoughtful care starts with people",
    caption: "About Swiss Behavioral Health",
    cards: [
      {
        title: "Support Beyond Treatment",
        description: "Our developing collaboration with OJV and community connection.",
        to: "/support-beyond-treatment",
        art: "approach",
        label: "Continuing support",
      },
      {
        title: "Our story & approach",
        description: "Why personal attention is at the heart of our program.",
        to: "/about",
        art: "approach",
        label: "Care with intention",
      },
      {
        title: "Our team",
        description: "Learn about our team and staff verification status.",
        to: "/team",
        art: "approach",
        label: "The people behind the care",
      },
      {
        title: "Licensing & accreditation",
        description: "Our current licensing and accreditation information.",
        to: "/licensing",
        art: "resources",
        label: "Clarity & transparency",
      },
    ],
  },
} satisfies Record<
  string,
  { label: string; heading: string; caption: string; cards: NavigationCard[] }
>;
export type NavigationPanelId = keyof typeof navigationPanels;
