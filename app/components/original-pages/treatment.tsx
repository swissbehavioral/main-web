import { FacilityExperience } from "../facility-experience";
import { LocaleLink as Link, T, useTranslate } from "../locale";
import { usePageData } from "../page-copy";
import { programs as defaults } from "../../data/programs";
import { Container } from "../ui/container";
import { ApproachSection } from "../approach-section";
import { FamiliesSection } from "../families-section";
import { PageHero } from "../page-hero";
import { TherapiesSection } from "../therapies-section";
import { ProgramsSection } from "../programs-section";
import { TextLink } from "../public-reading";

export default function Treatment() {
  const t = useTranslate(),
    programs = usePageData(defaults);
  return (
    <main id="main-content">
      <PageHero eyebrow={programs.eyebrow} title={programs.heading} intro={programs.intro} />
      <ProgramsSection withHeading={false} />
      <Container>
        <nav className="treatment-links" aria-label={t("Related information")}>
          <Link to="/treatment-experience">
            <T>Treatment Experience</T>
          </Link>
          <Link to="#therapies">
            <T>Therapies within your care plan</T>
          </Link>
          <Link to="#approach">
            <T>Our clinical approach</T>
          </Link>
          <Link to="#settings">
            <T>Clinical office and supportive lodging</T>
          </Link>
          <Link to="#families">
            <T>Family involvement</T>
          </Link>
        </nav>
      </Container>
      <TherapiesSection />
      <ApproachSection />
      <FacilityExperience />
      <FamiliesSection />
      <Container>
        <nav className="treatment-links" aria-label={t("What We Treat")}>
          <TextLink to="/what-we-treat">
            <T>What We Treat</T>
          </TextLink>
          <TextLink to="/admissions">
            <T>How admissions works</T>
          </TextLink>
        </nav>
      </Container>
    </main>
  );
}
