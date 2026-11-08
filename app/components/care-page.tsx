import {
  ArrowUpRightIcon,
  BrainIcon,
  HandHeartIcon,
  IntersectIcon,
} from "@phosphor-icons/react/ssr";
import { treatmentAreas } from "../data/care";
import { CareMasthead } from "./care-masthead";
import { AvailabilityNote } from "./care-experience";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { usePageData, usePageHeading } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

const treatmentVisuals = {
  "substance-use": { icon: HandHeartIcon, layout: "path" },
  "primary-mental-health": { icon: BrainIcon, layout: "spread" },
  "co-occurring-conditions": { icon: IntersectIcon, layout: "paired" },
} as const;

const treatmentPath = "/what-we-treat";

export function CarePage({ slug }: { slug?: string }) {
  const heading = usePageHeading();
  const areas = usePageData(treatmentAreas);
  const area = areas.find((item) => item.slug === slug);
  const translate = useTranslate();
  const visual = area ? treatmentVisuals[area.slug] : undefined;
  const title = heading.title ?? area?.title ?? "What We Treat";
  const eyebrow = heading.eyebrow ?? (area ? "What We Treat" : "Personalized mental health & substance use care");
  const intro = heading.intro ?? area?.summary ?? "A deliberately small setting, individual attention and care shaped around the person.";

  return (
    <main id="main-content" className="care-editorial">
      <CareMasthead
        id="care-page-title"
        title={title}
        eyebrow={eyebrow}
        intro={intro}
        parent={area ? { label: "What We Treat", to: treatmentPath } : undefined}
        jump={{ label: area ? "Explore this care area" : "Explore what we treat", href: "#care-explore" }}
        showAdmissions={!!area}
      />

      <Container>
        {area && visual ? (
          <div id="care-explore" className={`care-chapter-layout care-chapter-layout--${visual.layout}`}>
            <aside className="care-chapter-sidebar">
              <nav aria-label={translate("On this page")}>
                <h2><T>On this page</T></h2>
                <ul role="list">
                  {area.sections.map(([sectionTitle], index) => (
                    <li key={index}>
                      <a href={`#care-chapter-${index + 1}`}><T>{sectionTitle}</T></a>
                    </li>
                  ))}
                </ul>
              </nav>
              <AvailabilityNote />
            </aside>
            <div className="care-chapters">
              {area.sections.map(([sectionTitle, body], index) => (
                <section key={index} className="care-chapter" id={`care-chapter-${index + 1}`}>
                  {index === 0
                    ? <visual.icon className="care-chapter-emblem" size={38} weight="duotone" aria-hidden="true" />
                    : <span className="care-chapter-marker" aria-hidden="true" />}
                  <h2><T>{sectionTitle}</T></h2>
                  <p><T>{body}</T></p>
                </section>
              ))}
            </div>
          </div>
        ) : (
          <section id="care-explore" className="care-editorial-directory" aria-labelledby="care-directory-heading">
            <div className="care-section-heading">
              <h2 id="care-directory-heading"><T>Care starts with what you need.</T></h2>
              <p><T>Mental health, substance use, or both. A substance use diagnosis is not required to ask about individual mental health care.</T></p>
            </div>
            <div className="care-editorial-cards">
              {areas.map((item) => {
                const { icon: Icon } = treatmentVisuals[item.slug];
                return (
                  <Link className="care-editorial-card" key={item.slug} to={`${treatmentPath}/${item.slug}`}>
                    <div className="care-editorial-card-copy">
                      <span className="care-editorial-card-mark" aria-hidden="true">
                        <Icon size={30} weight="duotone" />
                      </span>
                      <h3><T>{item.title}</T></h3>
                      <p><T>{item.summary}</T></p>
                      <span className="care-editorial-card-action"><T>Explore this care area</T><ArrowUpRightIcon size={16} aria-hidden="true" /></span>
                    </div>
                  </Link>
                );
              })}
            </div>
            <AvailabilityNote />
          </section>
        )}

        <section className="care-editorial-next">
          <div>
            <p className="brand-eyebrow"><T>Admissions</T></p>
            <h2><T>A personal next step</T></h2>
            <p><T>Ask about current services, suitability and what happens next. No diagnosis is needed to start a conversation.</T></p>
          </div>
          <div className="care-editorial-next-links">
            <ButtonLink to="/speak-with-admissions"><T>Speak with admissions</T></ButtonLink>
            <Link to="/treatment"><T>Understand levels of care</T><ArrowUpRightIcon size={16} aria-hidden="true" /></Link>
            <Link to="/team"><T>Meet our team</T><ArrowUpRightIcon size={16} aria-hidden="true" /></Link>
            <Link to={area?.slug === "primary-mental-health" || area?.slug === "co-occurring-conditions" ? "/faq#mental-health" : "/faq#treatment"}><T>Questions about this care</T><ArrowUpRightIcon size={16} aria-hidden="true" /></Link>
            <Link to="/support-beyond-treatment"><T>Support Beyond Treatment</T><ArrowUpRightIcon size={16} aria-hidden="true" /></Link>
          </div>
        </section>

        {area && (
          <nav className="care-editorial-related" aria-label={translate("What We Treat")}>
            {areas.filter((item) => item.slug !== area.slug).map((item) => (
              <Link key={item.slug} to={`${treatmentPath}/${item.slug}`}>
                <T>{item.title}</T><ArrowUpRightIcon size={16} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        )}
      </Container>
    </main>
  );
}
