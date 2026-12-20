import { photos } from "../data/facility-photos";
import { FacilityImage } from "./facility-image";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { detox } from "../data/care";
import { programs } from "../data/site";
import { AvailabilityNote } from "./care-experience";
import { CareMasthead } from "./care-masthead";
import { LocaleLink as Link, T } from "./locale";
import { usePageData, usePageDocument } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

/** Referral coordination is distinct from the three levels provided by SBH. */
export function DetoxOverview() {
  const content = usePageData(detox);
  return (
    <aside className="detox-overview" aria-labelledby="detox-overview-title">
      <div>
        <h2 id="detox-overview-title">
          <Link to={detox.path}>
            <T>{content.label}</T>
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </h2>
        <p>
          <T>{content.summary}</T>
        </p>
      </div>
      <ButtonLink to="/speak-with-admissions">
        <T>Speak With Admissions</T>
      </ButtonLink>
    </aside>
  );
}

export function DetoxCoordinationPage() {
  const doc = usePageDocument();
  const content = usePageData(detox);
  return (
    <main id="main-content" className="coordination">
      <CareMasthead
        id="detox-title"
        eyebrow={doc?.eyebrow ?? "Before treatment"}
        title={doc?.title ?? detox.title}
        intro={doc?.summary ?? detox.intro}
        parent={{ label: "Levels of Care", to: "/treatment" }}
        jump={{ label: content.heading, href: "#what-to-expect" }}
        showAdmissions
      />
      <Container>
        <section
          id="what-to-expect"
          className="first-referral read-pair"
          aria-labelledby="detox-steps-title"
        >
          <div className="referral-note">
            <h2 id="detox-steps-title">
              <T>{content.heading}</T>
            </h2>
            <FacilityImage photo={photos.help} sizes="(max-width: 760px) 26vw, 168px" />
            <div>
              <p>
                <T>{content.invitation}</T>
              </p>
              <ButtonLink to="/speak-with-admissions">
                <T>Speak With Admissions</T>
              </ButtonLink>
            </div>
          </div>
          <ol className="numbered-answers" role="list">
            {content.steps.map((step, index) => (
              <li key={index}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>
                    <T>{step.title}</T>
                  </h3>
                  <p>
                    <T>{step.body}</T>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="next-level read-pair" aria-labelledby="after-detox-title">
          <div>
            <p className="read-label">
              <T>Levels of Care</T>
            </p>
            <h2 id="after-detox-title">
              <T>Explore care after detox</T>
            </h2>
            <AvailabilityNote levels />
          </div>
          <div className="more-reading">
            {programs.levels.map((level) => (
              <Link className="read-link" key={level.code} to={`/treatment/${level.code.toLowerCase()}`}>
                <T>{level.name}</T>
                <ArrowRightIcon size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </Container>
    </main>
  );
}
