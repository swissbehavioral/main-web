import { useState } from "react";
import { ArrowRightIcon, CaretDownIcon } from "@phosphor-icons/react/ssr";
import { DetoxOverview } from "./detox-coordination";
import { AvailabilityNote } from "./care-experience";
import { T, LocaleLink, useTranslate } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { programs as supplied, programLevels } from "../data/programs";
import { Container } from "./ui/container";
import { SectionIntro, TextLink, useLabel } from "./public-reading";

export function ProgramsSection({ withHeading = true }: { withHeading?: boolean }) {
  const programs = usePageData(supplied);
  const levels = usePageData(programLevels);
  const copy = usePageText(),
    t = useTranslate(),
    label = useLabel();
  const [lens, setLens] = useState(0);
  const options = [label("Overview", "Resumen"), ...levels[0].typicalSchedule.map((row) => row.label)];
  const Heading = withHeading ? "h3" : "h2";
  return (
    <section
      id="programs"
      className={withHeading ? "course-list on-home" : "course-list on-directory"}
      aria-label={t(programs.eyebrow)}
    >
      <Container>
        <div className="levels-layout">
          {withHeading ? (
            <SectionIntro
              eyebrow={programs.eyebrow}
              title={programs.heading}
              description={programs.intro}
            >
              <TextLink to="/treatment">
                <T>{copy("Explore treatment")}</T>
              </TextLink>
            </SectionIntro>
          ) : (
            <div className="level-filters" role="group" aria-label={label("Compare by", "Comparar por")}>
              <span className="read-label">{label("Compare by", "Comparar por")}</span>
              {options.map((option, i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={lens === i}
                  onClick={() => setLens(i)}
                  aria-controls="program-descriptions"
                >
                  <T>{option}</T>
                </button>
              ))}
            </div>
          )}
          <div className="courses" id="program-descriptions">
            {levels.map((level) => (
              <article key={level.slug} id={level.slug} className="course">
                <div className="course-name">
                  <span className="course-code">{level.code}</span>
                  <Heading>
                    <LocaleLink to={`/treatment/${level.slug}`}>
                      <T>{level.name}</T>
                    </LocaleLink>
                  </Heading>
                </div>
                <div className="course-copy">
                  <p key={lens} className="course-message">
                    <T>{lens === 0 ? level.description : level.typicalSchedule[lens - 1].value}</T>
                  </p>
                  {!withHeading && (
                    <details className="course-fit">
                      <summary>
                        <span>
                          <T>{copy("Who it may suit")}</T>
                          <span className="sr-only"> · {level.code}</span>
                        </span>
                        <CaretDownIcon size={18} aria-hidden />
                      </summary>
                      <ul className="read-points">
                        {level.whoFor.map((row, i) => (
                          <li key={i}>
                            <T>{row}</T>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
                <LocaleLink className="course-action read-link" to={`/treatment/${level.slug}`}>
                  <span>
                    <T>{copy(`About ${level.code}`)}</T>
                  </span>
                  <ArrowRightIcon size={21} aria-hidden />
                </LocaleLink>
              </article>
            ))}
            {!withHeading && (
              <div aria-live="polite" className="sr-only">
                <T>{copy("Level of care")}</T> · <T>{options[lens]}</T>
              </div>
            )}
          </div>
        </div>
        <DetoxOverview />
        <AvailabilityNote levels />
      </Container>
    </section>
  );
}
