import { detox } from "./care";
import { careCategories } from "./care-topics";
import { galleries } from "./utility-pages";

export interface NavigationGroup {
  title: string;
  links: { label: string; to: string }[];
}

/** One set of destinations for desktop and mobile navigation. */
export const navigationPanels: Record<NavigationPanelId, { label: string; groups: NavigationGroup[] }> = {
  care: {
    label: "What We Treat",
    groups: [{
      title: "What We Treat",
      links: careCategories.map(item => ({ label: item.title, to: item.to })),
    }],
  },
  treatment: {
    label: "Levels of Care",
    groups: [
      {
        title: "Before treatment",
        links: [
          { label: detox.label, to: detox.path },
          { label: "Admissions Process", to: "/admissions" },
        ],
      },
      {
        title: "Treatment programs",
        links: [
          { label: "Partial Hospitalization (PHP)", to: "/treatment/php" },
          { label: "Intensive Outpatient (IOP)", to: "/treatment/iop" },
          { label: "Outpatient (OP)", to: "/treatment/op" },
        ],
      },
    ],
  },
  about: {
    label: "About us",
    groups: [
      {
        title: "Swiss Behavioral Health",
        links: [
          { label: "Our story & approach", to: "/about" },
          { label: "Our team", to: "/team" },
          { label: "Support Beyond Treatment", to: "/support-beyond-treatment" },
          { label: "Licensing & certification", to: "/licensing" },
        ],
      },
      {
        title: "Facility & lodging",
        links: [
          { label: galleries.office.title, to: "/gallery/office" },
          { label: galleries.lodging.title, to: "/gallery/lodging" },
        ],
      },
    ],
  },
};

export type NavigationPanelId = "care" | "treatment" | "about";
