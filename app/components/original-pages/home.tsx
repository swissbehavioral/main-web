import { TreatmentAreas, SupportSection } from "../care-experience";
import { FacilityExperience } from "../facility-experience";
import { LeadershipSection } from "../leadership-section";
import { LocaleLink as Link } from "../locale";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T } from "../locale";
import { usePageData, usePageText } from "../page-copy";

import { AboutSection } from "../about-section";
import { AdmissionsSteps } from "../admissions-steps";
import { ApproachSection } from "../approach-section";
import { ContactSection } from "../contact-section";
import { HomeCookieSlot } from "../cookie-consent";
import { FamiliesSection } from "../families-section";
import { Hero } from "../hero";
import { Answers, SectionIntro, TextLink } from "../public-reading";
import { InsuranceSection } from "../insurance-section";
import { ProgramsSection } from "../programs-section";
import { Statistics } from "../statistics";
import { TherapiesSection } from "../therapies-section";

import { Container } from "../ui/container";
import { faqs as base_faqs } from "../../data/faqs";

/** Compact FAQ teaser — a handful of top questions, linking to the full FAQ. */
function FaqTeaser() {
  const copy = usePageText();
  const faqs = usePageData(base_faqs);
  const picks = [
    faqs[0].items[0],
    faqs.find((group) => group.id === "continuing-care")!.items[1],
    faqs[2].items[0],
    faqs[0].items[3],
  ];
  return (
    <section className="question-sample" aria-labelledby="home-faq-heading">
      <Container className="read-pair">
        <SectionIntro
          eyebrow={copy("Common Questions")}
          title={copy("Before you reach out")}
          id="home-faq-heading"
          description={copy(
            "Straight answers about admissions, treatment, insurance and confidentiality — so the first call feels less uncertain.",
          )}
        >
          <TextLink to="/faq">
            <T>{copy("Read all FAQs")}</T>
          </TextLink>
        </SectionIntro>
        <Answers id="home-answers" answers={picks}>
          <p className="read-note">
            <T>{copy("More questions answered in the")}</T>{" "}
            <Link to="/faq">
              <T>{copy("full FAQ")}</T>
            </Link>
            <T>{copy(".")}</T>
          </p>
        </Answers>
      </Container>
    </section>
  );
}
export default function Home() {
  return (
    <main id="main-content">
      <Hero />
      <HomeCookieSlot />
      <TreatmentAreas />
      <AdmissionsSteps />
      <ProgramsSection />
      <Statistics />
      <AboutSection />
      <ApproachSection />
      <LeadershipSection />
      <TherapiesSection />
      <FacilityExperience />
      <FamiliesSection />
      <SupportSection />
      <InsuranceSection />
      <FaqTeaser />
      <ContactSection />
    </main>
  );
}
