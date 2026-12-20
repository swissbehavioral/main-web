import { useState } from "react";
import { CoverageScope } from "../care-experience";
import { T, useTranslate } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { InsuranceSection } from "../insurance-section";
import { PageHero } from "../page-hero";
import { ButtonLink } from "../ui/button";
import { Container } from "../ui/container";
import { SectionIntro, TextLink, useLabel } from "../public-reading";
import { insurance as baseInsurance, site as baseSite } from "../../data/site";

const questions = [
  ["Coverage & benefits", "What does my plan cover for the recommended level of care?"],
  ["Out-of-pocket costs", "What deductible, co-pay or co-insurance may apply?"],
  ["Payment options", "What payment options can I discuss with Admissions?"],
] as const;

export default function Insurance() {
  const t = useTranslate(),
    copy = usePageText(),
    label = useLabel(),
    insurance = usePageData(baseInsurance),
    site = usePageData(baseSite);
  const steps = usePageData([
    "We review the details you submit.",
    "We check coverage with your insurer where applicable.",
    "We explain costs, co-pays and payment options before treatment begins.",
    "We identify the appropriate level of care and the next step.",
  ]);
  const [checked, setChecked] = useState<number[]>([]);
  const select = (index: number) =>
    setChecked((items) => (items.includes(index) ? items.filter((i) => i !== index) : [...items, index]));
  return (
    <main id="main-content">
      <PageHero eyebrow={insurance.eyebrow} title={t(insurance.heading)} intro={insurance.body} />
      <section id="verify" className="coverage-how" aria-labelledby="insurance-review-heading">
        <Container>
          <div className="read-pair">
            <SectionIntro
              eyebrow="Verify Insurance"
              id="insurance-review-heading"
              title={copy("Request a verification")}
              description={copy(
                "Share a few details and our admissions team will review your coverage options with you. This form is for insurance and payment questions only.",
              )}
            >
              <div className="read-actions">
                <ButtonLink to="/verify-insurance" size="lg">
                  <T>Verify Insurance</T>
                </ButtonLink>
              </div>
              <p className="read-note">
                <T>
                  Use the dedicated insurance verification form for patient and policy details. Do not
                  include medical records or diagnoses.
                </T>
              </p>
            </SectionIntro>
            <div>
              <h3>
                <T>What happens next</T>
              </h3>
              <ol className="numbered-answers" role="list">
                {steps.map((step, index) => (
                  <li key={index}>
                    <span aria-hidden>{String(index + 1).padStart(2, "0")}</span>
                    <p>
                      <T>{step}</T>
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <CoverageScope />
        </Container>
      </section>
      <InsuranceSection withHeading={false} />
      <section className="coverage-prep">
        <Container className="read-pair">
          <SectionIntro
            eyebrow="Before Treatment Begins"
            title="Get answers from the people who verify coverage daily."
            description="Admissions keeps the most current information about insurance and payment options. Reach out before treatment begins — verification and payment questions are handled personally, never by a form letter."
          >
            <div className="read-actions">
              <ButtonLink href={site.phone.href}>
                <T>{copy("Call ")}</T>
                {site.phone.display}
              </ButtonLink>
              <TextLink to="/admissions">
                <T>{copy("How admissions works")}</T>
              </TextLink>
            </div>
          </SectionIntro>
          <fieldset className="call-notes">
            <legend>
              {label("Mark questions to ask on your call", "Marque las preguntas para su llamada")}
            </legend>
            {questions.map(([topic, question], index) => (
              <label key={topic}>
                <input type="checkbox" checked={checked.includes(index)} onChange={() => select(index)} />
                <span>
                  <strong>
                    <T>{topic}</T>
                  </strong>
                  <span>
                    <T>{question}</T>
                  </span>
                </span>
              </label>
            ))}
            <footer>
              <span role="status" className="read-note">
                {checked.length} / {questions.length} {label("selected", "seleccionadas")}
              </span>
              <button
                type="button"
                className="read-all"
                disabled={!checked.length}
                onClick={() => setChecked([])}
              >
                {label("Clear selection", "Borrar selección")}
              </button>
            </footer>
          </fieldset>
        </Container>
      </section>
    </main>
  );
}
