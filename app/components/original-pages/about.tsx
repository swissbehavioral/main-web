import { LeadershipSection } from "../leadership-section";
import { AboutSection } from "../about-section";
import { ApproachSection } from "../approach-section";
import { PageHero } from "../page-hero";
import { site } from "../../data/site";
export default function About() {
  return (
    <main id="main-content">
      <PageHero
        eyebrow="About Swiss Behavioral Health"
        title="Small by Design. Personal by Nature."
        intro={`${site.descriptor}. An intentionally small behavioral health program offering highly individualized treatment, exceptional access to our clinical team, and 14-bed supportive lodging beside Philippe Park in Safety Harbor, Florida.`}
      />
      <AboutSection />
      <ApproachSection />
      <LeadershipSection />
    </main>
  );
}
