import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { SectionIntro, TextLink } from "./public-reading";
import { careOverview, careStatus, support } from "../data/care";
import { careCategories, guideIndex, substanceGuides, topicPath } from "../data/care-topics";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { usePageData, usePageText } from "./page-copy";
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

export function TreatmentAreas() {
  const categories = usePageData(careCategories);
  const copy = usePageText();
  const t = useTranslate();
  return (
    <section className="care-paths standalone" aria-label={t("What We Treat")} id="care-explore">
      <Container>
        <div className="care-paths-content">
          <SectionIntro
            title={copy("Treatment for adults")}
            id="treatment-areas-title"
            description={copy(careOverview.intro)}
          >
            <TextLink to="/what-we-treat/substance-use"><T>Substance use overview</T></TextLink>
          </SectionIntro>
          <div className="care-paths-links">
            {categories.map(area => (
              <article key={area.to}>
                <div>
                  <h3>
                    <Link to={area.to}>
                      <T>{area.title}</T>
                      <ArrowUpRightIcon size={22} aria-hidden />
                    </Link>
                  </h3>
                  <p><T>{area.summary}</T></p>
                </div>
              </article>
            ))}
          </div>
        </div>
        <AvailabilityNote />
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
          {careCategories.map(area => (
            <Link key={area.to} to={area.to}>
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
