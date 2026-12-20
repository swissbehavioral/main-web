import { ArrowUpRightIcon, HandHeartIcon, IntersectIcon } from "@phosphor-icons/react/ssr";
import { SectionIntro, TextLink } from "./public-reading";
import { careOverview, careStatus, treatmentAreas, support } from "../data/care";
import { guideIndex, substanceGuides, topicPath, topicsFor } from "../data/care-topics";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { usePageData } from "./page-copy";
import { SupportContinuum } from "./support-continuum";
import { Container } from "./ui/container";

export function AvailabilityNote({ levels = false }: { levels?: boolean }) {
  return (
    <div className="care-availability">
      <p>
        <T>{levels ? careStatus.levels : careStatus.availability}</T>
      </p>
      <Link to="/licensing">
        <T>Service availability &amp; licensing</T>
        <span aria-hidden="true"> ↗</span>
      </Link>
    </div>
  );
}

export function SubstanceGuideIndex() {
  return (
    <section id="substance-guides" className="substance-index" aria-labelledby="substance-guides-title">
      <h2 id="substance-guides-title"><T>{guideIndex.label}</T></h2>
      <p><T>{guideIndex.intro}</T></p>
      <ul role="list">
        {substanceGuides.map(topic => (
          <li key={topic.key}>
            <TextLink to={topicPath(topic)}><T>{topic.menu}</T></TextLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Both the overview page and the homepage point to the same two services. */
export function TreatmentAreas({ directory = false }: { directory?: boolean } = {}) {
  const areas = usePageData(treatmentAreas);
  return (
    <section
      className={directory ? "care-paths standalone" : "care-paths"}
      aria-labelledby="treatment-areas-title"
      id={directory ? "care-explore" : "what-we-treat"}
    >
      <Container>
        <div className="care-paths-content">
          <SectionIntro
            eyebrow={directory ? undefined : "What We Treat"}
            title="Care starts with what you need."
            id="treatment-areas-title"
            description={careOverview.intro}
          >
            {!directory && (
              <TextLink to="/what-we-treat">
                <T>Explore what we treat</T>
              </TextLink>
            )}
          </SectionIntro>
          <div className="care-paths-links">
            {areas.map((area) => {
              const Icon = area.slug === "substance-use" ? HandHeartIcon : IntersectIcon;
              return (
                <article key={area.slug}>
                  <Icon size={40} aria-hidden weight="duotone" />
                  <div>
                    <h3>
                      <Link to={"/what-we-treat/" + area.slug}>
                        <T>{area.title}</T>
                        <ArrowUpRightIcon size={22} aria-hidden />
                      </Link>
                    </h3>
                    <p>
                      <T>{area.summary}</T>
                    </p>
                    {directory && (
                      <ul role="list" className="directory-topics">
                        {topicsFor(area.slug).map(topic => (
                          <li key={topic.key}>
                            <Link to={topicPath(topic)}>
                              <T>{topic.title}</T>
                              <ArrowUpRightIcon size={18} aria-hidden />
                            </Link>
                          </li>
                        ))}
                        {area.slug === "substance-use" && (
                          <li>
                            <Link to={guideIndex.to}>
                              <T>{guideIndex.label}</T>
                              <ArrowUpRightIcon size={18} aria-hidden />
                            </Link>
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        {directory && <AvailabilityNote />}
      </Container>
    </section>
  );
}

export function SupportSection() {
  const content = usePageData(support);
  return (
    <section className="continued" aria-labelledby="support-heading">
      <Container>
        <div className="read-pair">
          <SectionIntro
            eyebrow="Connected to everyday life"
            title={content.title}
            id="support-heading"
            description={content.summary}
          />
          <div className="continued-body">
            <p>
              <T>{content.planning}</T>
            </p>
            <p>
              <T>{content.boundary}</T>
            </p>
            <TextLink to="/support-beyond-treatment">
              <T>Explore continuing care</T>
            </TextLink>
          </div>
        </div>
        <SupportContinuum />
      </Container>
    </section>
  );
}
export function CareEntryLinks() {
  const t = useTranslate();
  return (
    <Container>
      <div className="care-footer">
        <p>
          <T>{careOverview.intro}</T>
        </p>
        <nav aria-label={t("What We Treat")}>
          {treatmentAreas.map((area) => (
            <Link key={area.slug} to={`/what-we-treat/${area.slug}`}>
              <T>{area.title}</T>
              <span aria-hidden="true"> ↗</span>
            </Link>
          ))}
        </nav>
        <p>
          <T>{careStatus.locations}</T>
        </p>
      </div>
    </Container>
  );
}

export function CoverageScope() {
  return (
    <p className="care-coverage-scope">
      <T>
        A benefits review does not guarantee coverage or admission. Ask about current service availability
        and any separate costs for supportive lodging; planned services and community support are not
        automatically included.
      </T>
    </p>
  );
}
