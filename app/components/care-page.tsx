import { careOverview, detox, treatmentAreas } from "../data/care";
import { topicPath, topicsFor } from "../data/care-topics";
import { CareMasthead } from "./care-masthead";
import { AvailabilityNote, SubstanceGuideIndex, TreatmentAreas } from "./care-experience";
import { T, useTranslate } from "./locale";
import { usePageData, usePageHeading } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";
import { SectionIntro, TextLink } from "./public-reading";

const treatmentPath = "/what-we-treat";

export function CarePage({ slug }: { slug?: string }) {
  const heading = usePageHeading();
  const areas = usePageData(treatmentAreas);
  const area = areas.find((item) => item.slug === slug);
  const t = useTranslate();
  return (
    <main id="main-content">
      <CareMasthead
        id="care-page-title"
        title={heading.title ?? area?.title ?? "What We Treat"}
        eyebrow={heading.eyebrow ?? (area ? "What We Treat" : careOverview.eyebrow)}
        intro={heading.intro ?? area?.summary ?? careOverview.summary}
        parent={area ? { label: "What We Treat", to: treatmentPath } : undefined}
        jump={{ label: area ? "Explore this care area" : "Explore what we treat", href: "#care-explore" }}
        showAdmissions={!!area}
      />
      {area ? (
        <Container>
          <div id="care-explore" className="topic-reading">
            <nav aria-label={t("On this page")} className="topic-guide">
              <h2>
                <T>On this page</T>
              </h2>
              <ul role="list">
                {area.sections.map(([title], i) => (
                  <li key={i}>
                    <a href={"#care-chapter-" + (i + 1)}>
                      <T>{title}</T>
                    </a>
                  </li>
                ))}
                {area.slug === "substance-use" && (
                  <li><a href="#substance-guides"><T>Browse by substance</T></a></li>
                )}
              </ul>
              <h2 className="care-guide-subtitle"><T>Related care</T></h2>
              <ul role="list">
                {topicsFor(area.slug).map(topic => (
                  <li key={topic.key}>
                    <TextLink to={topicPath(topic)}><T>{topic.title}</T></TextLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="topic-copy">
              {area.sections.map(([title, body], i) => (
                <section key={i} id={"care-chapter-" + (i + 1)}>
                  <h2>
                    <T>{title}</T>
                  </h2>
                  <div>
                    <p>
                      <T>{body}</T>
                    </p>
                    {area.slug === "substance-use" && i === 1 && (
                      <TextLink to={detox.path}>
                        <T>{detox.label}</T>
                      </TextLink>
                    )}
                  </div>
                </section>
              ))}
              {area.slug === "substance-use" && <SubstanceGuideIndex />}
            </div>
            <AvailabilityNote />
          </div>
        </Container>
      ) : (
        <TreatmentAreas directory />
      )}
      <section className="topic-next">
        <Container className="read-pair">
          <SectionIntro
            eyebrow="Admissions"
            title="A personal next step"
            description="Ask about current services, suitability and what happens next. No diagnosis is needed to start a conversation."
          >
            <div className="read-actions">
              <ButtonLink to="/speak-with-admissions">
                <T>Speak with admissions</T>
              </ButtonLink>
            </div>
          </SectionIntro>
          <nav className="more-reading" aria-label={t("What We Treat")}>
            {area &&
              areas
                .filter((item) => item.slug !== area.slug)
                .map((item) => (
                  <TextLink key={item.slug} to={treatmentPath + "/" + item.slug}>
                    <T>{item.title}</T>
                  </TextLink>
                ))}
            <TextLink to="/treatment">
              <T>Understand levels of care</T>
            </TextLink>
            <TextLink to="/team">
              <T>Meet our team</T>
            </TextLink>
            <TextLink
              to={area?.slug === "co-occurring-conditions" ? "/faq#continuing-care" : "/faq#treatment"}
            >
              <T>Questions about this care</T>
            </TextLink>
            <TextLink to="/support-beyond-treatment">
              <T>Support Beyond Treatment</T>
            </TextLink>
          </nav>
        </Container>
      </section>
    </main>
  );
}
