import { FacilityExperience } from "../facility-experience";
import { LocaleLink as Link } from "../locale";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate } from "../locale";
import { usePageData, usePageText } from "../page-copy";

import { Container } from "../ui/container";
import { ApproachSection } from "../approach-section";
import { FamiliesSection } from "../families-section";
import { PageHero } from "../page-hero";
import { ProgramsSection } from "../programs-section";
import { TherapiesSection } from "../therapies-section";
import { pageMeta, programs as base_programs } from "../../data/site";
export default function Treatment() {
    const translate = useTranslate();
    const copy = usePageText();
    const programs = usePageData(base_programs);
    return (<main id="main-content">
      <PageHero showBrandMark eyebrow={programs.eyebrow} title={translate(programs.heading)} intro={programs.intro}/>
      <ProgramsSection withHeading={false}/>
      <Container className="supporting-care-details">
        <details><summary><T>Therapies within your care plan</T></summary><TherapiesSection /></details>
        <details><summary><T>Our clinical approach</T></summary><ApproachSection /></details>
        <details><summary><T>Clinical office and supportive lodging</T></summary><FacilityExperience /></details>
        <details><summary><T>Family involvement</T></summary><FamiliesSection /></details>
        <nav className="care-scope-line" aria-label={translate("Related information")}>
          <Link to="/what-we-treat"><T>What We Treat</T></Link>{" · "}
          <Link to="/admissions"><T>How admissions works</T></Link>
        </nav>
      </Container>
    </main>);
}
