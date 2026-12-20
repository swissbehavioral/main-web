import { DetoxOverview } from "./detox-coordination";
import { AvailabilityNote } from "./care-experience";
import { T, LocaleLink as Link } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { programs as supplied, programLevels as suppliedLevels } from "../data/programs";
import { Container } from "./ui/container";

export function ProgramsSection({ withHeading = true }: { withHeading?: boolean }) {
  const programs = usePageData(supplied);
  const levels = usePageData(suppliedLevels);
  const copy = usePageText();

  if (!withHeading) {
    return (
      <section id="programs" className="programs-directory">
        <Container>
          <AvailabilityNote levels />
          <div className="programs-directory-grid">
            {levels.map((level) => (
              <article key={level.code} id={level.code.toLowerCase()} className="programs-directory-item">
                <div className="programs-directory-code">
                  <span>{level.code}</span><span><T>{copy("Level of care")}</T></span>
                </div>
                <div className="programs-directory-copy">
                  <h2><T>{level.name}</T></h2>
                  <p><T>{level.description}</T></p>
                </div>
                <Link to={`/treatment/${level.slug}`}>
                  <span><T>{copy(`About ${level.code}`)}</T></span>
                  <span className="programs-link-arrow" aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
          <DetoxOverview />
        </Container>
      </section>
    );
  }

  return (
    <section id="programs" className="care-explorer" aria-labelledby="programs-heading">
      <Container>
        <div className="care-explorer-intro">
          <div>
            <p className="care-explorer-kicker"><T>{programs.eyebrow}</T></p>
            <h2 id="programs-heading"><T>{programs.heading}</T></h2>
          </div>
          <div className="care-explorer-summary">
            <p><T>{programs.intro}</T></p>
          </div>
        </div>

        <div className="care-atlas">
          {levels.map((level) => (
            <article key={level.code} id={level.code.toLowerCase()} className="care-atlas-entry">
              <Link to={`/treatment/${level.slug}`} className="care-atlas-link" aria-labelledby={`care-atlas-name-${level.slug}`}>
                <div className="care-atlas-mark">
                  <span className="care-atlas-code">{level.code}</span>
                  <span className="care-atlas-arrow" aria-hidden="true">↗</span>
                </div>
                <h3 id={`care-atlas-name-${level.slug}`}><T>{level.name}</T></h3>
                <p><T>{level.description}</T></p>
                <span className="care-atlas-action" aria-hidden="true"><T>{copy(`About ${level.code}`)}</T></span>
              </Link>
            </article>
          ))}
        </div>

        <DetoxOverview />
        <div className="care-atlas-footer">
          <AvailabilityNote levels />
          <Link to="/treatment"><T>{copy("Explore treatment")}</T><span aria-hidden="true">↗</span></Link>
        </div>
      </Container>
    </section>
  );
}
