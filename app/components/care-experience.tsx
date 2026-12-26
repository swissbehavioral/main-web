import { ArrowUpRightIcon, BrainIcon, ChatsCircleIcon, StethoscopeIcon } from "@phosphor-icons/react/ssr";
import { SectionIntro, TextLink } from "./public-reading";
import { careOverview, careStatus, support } from "../data/care";
import { careCategories, directoryCards, guideIndex, substanceGuides, topicPath } from "../data/care-topics";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { SupportContinuum } from "./support-continuum";
import { ButtonLink } from "./ui/button";
import { PageHero } from "./page-hero";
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

const categoryIcons = [ChatsCircleIcon, StethoscopeIcon, BrainIcon];

export function TreatmentAreas() {
  const categories = usePageData(directoryCards);
  const copy = usePageText();
  const t = useTranslate();
  return (
    <main id="main-content" className="care-directory-page">
      <PageHero title={careOverview.title} eyebrow={careOverview.eyebrow} intro={careOverview.summary}/>
      <Container>
        <nav className="care-categories" id="care-explore" aria-label={t("What We Treat")}>
          {categories.map((area, index) => {
            const Icon = categoryIcons[index];
            return (
              <Link to={area.to} key={area.to}>
                <div className="category-signs">
                  {Icon && <Icon size={42} weight="duotone" aria-hidden />}
                  <ArrowUpRightIcon size={24} aria-hidden />
                </div>
                <h2><T>{area.title}</T></h2>
                <p><T>{area.summary}</T></p>
              </Link>
            );
          })}
        </nav>
        <div className="care-help">
          <div>
            <h2><T>{copy(careOverview.prompt)}</T></h2>
            <p><T>{copy(careOverview.invitation)}</T></p>
          </div>
          <ButtonLink to="/speak-with-admissions"><T>Speak With Admissions</T></ButtonLink>
        </div>
        <nav className="treatment-links" aria-label={t("Related information")}>
          <TextLink to="/what-we-treat/substance-use"><T>Substance use overview</T></TextLink>
          <TextLink to="/treatment"><T>Understand levels of care</T></TextLink>
          <TextLink to="/treatment-experience"><T>Treatment Experience</T></TextLink>
        </nav>
      </Container>
    </main>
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
