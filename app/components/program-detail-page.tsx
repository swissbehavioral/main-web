import {
  CaretRightIcon,
  ArrowRightIcon,
  PhoneCallIcon,
  NavigationArrowIcon,
  SignpostIcon,
} from "@phosphor-icons/react/ssr";
import { careStatus } from "../data/care";
import { therapies, site } from "../data/site";
import type { ProgramDetail } from "../data/programs";
import { T, LocaleLink, useTranslate } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { PageHero } from "./page-hero";
import { Answers, TextLink, useLabel } from "./public-reading";
import { WeekComparison } from "./program-comparison";
import { AvailabilityNote } from "./care-experience";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

export function ProgramDetailPage({ program: baseProgram }: { program: ProgramDetail }) {
  const program = usePageData(baseProgram);
  const clinic = usePageData(site);
  const methods = usePageData(therapies).modalities;
  const t = useTranslate(),
    copy = usePageText(),
    label = useLabel();
  const contents = [
    ["fit", copy("Who it may suit")],
    ["week", copy("Program structure")],
    ["changing-care", "Moving between levels of care"],
    ["included", copy("What treatment may include")],
    ["program-faq", program.code + " " + t(copy("questions"))],
  ];
  return (
    <main id="main-content" className="level-reading">
      <PageHero
        eyebrow={`Treatment & Programs · ${program.code}`}
        title={t(program.name)}
        intro={program.tagline}
      />
      <Container>
        <nav className="level-links" aria-label={label("On this page", "En esta página")}>
          {contents.map(([id, caption]) => (
            <a key={id} href={"#" + id}>
              <T>{caption}</T>
              <CaretRightIcon aria-hidden size={16} />
            </a>
          ))}
        </nav>
        <AvailabilityNote levels />
        <section className="level-intro read-pair" aria-labelledby="level-definition">
          <div>
            <h2 id="level-definition">
              <T>{copy(`What ${program.code} is`)}</T>
            </h2>
            <p className="read-lead">
              <T>{program.definition}</T>
            </p>
            <div className="read-actions">
              <ButtonLink to="/speak-with-admissions" size="md">
                <T>{copy("Speak With Admissions")}</T>
                <ArrowRightIcon size={18} aria-hidden />
              </ButtonLink>
              <a href={clinic.phone.href} className="read-link">
                <PhoneCallIcon size={20} weight="duotone" aria-hidden />
                <span>
                  <T>{copy("Call ")}</T>
                  {clinic.phone.display}
                </span>
              </a>
            </div>
          </div>
          <div id="fit">
            <h3>
              <T>{copy("Who it may suit")}</T>
            </h3>
            <ul className="read-points">
              {program.whoFor.map((row, i) => (
                <li key={i}>
                  <T>{row}</T>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </Container>
      <div className="week-backdrop">
        <Container>
          <WeekComparison program={program} />
        </Container>
      </div>
      <Container>
        <section className="read-pair level-next" aria-labelledby="changing-care">
          <div>
            <SignpostIcon size={38} weight="duotone" aria-hidden />
            <h2 id="changing-care">
              <T>Moving between levels of care</T>
            </h2>
            <p>
              <T>{program.transition}</T>
            </p>
            <TextLink to="/treatment">
              <T>Levels of Care</T>
            </TextLink>
          </div>
          <div>
            <NavigationArrowIcon size={38} weight="duotone" aria-hidden />
            <h2>
              <T>Getting to treatment</T>
            </h2>
            <p>
              <T>{copy(careStatus.locations)}</T>
            </p>
            <div className="level-directions">
              <TextLink to="/gallery/office">
                {label("Oldsmar office", "Consultorio de Oldsmar")}
              </TextLink>
              <TextLink to="/gallery/lodging">
                {label("Safety Harbor lodging", "Alojamiento en Safety Harbor")}
              </TextLink>
            </div>
          </div>
        </section>
      </Container>
      <section className="level-inclusions" aria-labelledby="included">
        <Container>
          <div className="read-pair">
            <div>
              <h2 id="included">
                <T>{copy("What treatment may include")}</T>
              </h2>
              <p className="read-lead">
                <T>{copy("Delivered by qualified clinicians when clinically appropriate.")}</T>
              </p>
            </div>
            <ul className="read-points">
              {program.includes.map((item, i) => (
                <li key={i}>
                  <T>{item}</T>
                </li>
              ))}
            </ul>
          </div>
          <div className="read-pair family-in-plan">
            <h3>
              <T>{copy("Family involvement")}</T>
            </h3>
            <p>
              <T>{program.family}</T>
            </p>
          </div>
          <p className="method-index">
            <strong>
              <T>{copy("Therapies may include:")}</T>
            </strong>{" "}
            {methods.map((item, i) => (
              <span key={i}>
                {i > 0 && " · "}
                <LocaleLink to={`/treatment#therapy-${i + 1}`}>
                  <T>{item.title}</T>
                </LocaleLink>
              </span>
            ))}
            <T>{copy(".")}</T>
          </p>
        </Container>
      </section>
      <section className="level-questions" aria-labelledby="program-faq">
        <Container className="read-pair">
          <div>
            <h2 id="program-faq">
              {program.code} <T>{copy("questions")}</T>
            </h2>
            <TextLink to="/faq">
              <T>Read all FAQs</T>
            </TextLink>
          </div>
          <Answers id="level-answers" answers={program.faqs} />
        </Container>
      </section>
    </main>
  );
}
