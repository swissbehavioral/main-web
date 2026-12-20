import { detox, treatmentAreas } from "./care";
import { substanceGuides, topicPath, topicsFor } from "./care-topics";
import { galleries } from "./utility-pages";

export interface NavigationGroup {
  title: string;
  to?: string;
  links: { label: string; to: string; guide?: boolean }[];
}

/** The same groups power the desktop and mobile menus. A linked heading
 * opens the parent care area, while each child has its own page. */
export const navigationPanels: Record<NavigationPanelId, { label: string; groups: NavigationGroup[] }> = {
  care: {
    label: "What We Treat",
    groups: treatmentAreas.map(area => ({
      title: area.title,
      to: "/what-we-treat/" + area.slug,
      links: [
        ...topicsFor(area.slug).map(topic => ({ label: topic.menu, to: topicPath(topic) })),
        ...(area.slug === "substance-use"
          ? substanceGuides.map(topic => ({ label: topic.menu, to: topicPath(topic), guide: true }))
          : []),
      ],
    })),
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
          { label: "Licensing & accreditation", to: "/licensing" },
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
