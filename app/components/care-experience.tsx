import { careOverview, careStatus, treatmentAreas, support } from "../data/care";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { usePageData } from "./page-copy";
import { SupportContinuum } from "./support-continuum";
import { Container } from "./ui/container";

export function AvailabilityNote({ levels = false }: { levels?: boolean }) {
  return (
    <div className="care-availability">
      <p><T>{levels ? careStatus.levels : careStatus.availability}</T></p>
      <Link to="/licensing"><T>Service availability &amp; licensing</T><span aria-hidden="true"> ↗</span></Link>
    </div>
  );
}

export function TreatmentAreas() {
  const areas = usePageData(treatmentAreas);
  return (
    <section className="treatment-areas" aria-labelledby="treatment-areas-title">
      <Container>
        <div className="care-section-heading">
          <div>
            <p className="brand-eyebrow"><T>What We Treat</T></p>
            <h2 id="treatment-areas-title"><T>Care starts with what you need.</T></h2>
          </div>
          <p><T>{careOverview.intro}</T></p>
        </div>
        <div className="treatment-area-list">
          {areas.map((area, index) => (
            <Link to={`/what-we-treat/${area.slug}`} key={area.slug}>
              <span className="care-area-index" aria-hidden="true">0{index + 1}</span>
              <div><h3><T>{area.title}</T></h3><p><T>{area.summary}</T></p></div>
              <span className="care-area-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
        <Link className="care-text-link" to="/what-we-treat"><T>Explore what we treat</T> →</Link>
      </Container>
    </section>
  );
}

export function SupportSection() {
  const content = usePageData(support);
  return (
    <section className="support-section" aria-labelledby="support-heading">
      <Container>
        <div className="care-section-heading">
          <div>
            <p className="brand-eyebrow"><T>Connected to everyday life</T></p>
            <h2 id="support-heading"><T>{content.title}</T></h2>
          </div>
          <p><T>{content.summary}</T></p>
        </div>
        <SupportContinuum />
        <p className="support-planning-copy"><T>{content.planning}</T></p>
        <p className="support-boundary"><T>{content.boundary}</T></p>
        <Link className="care-text-link" to="/support-beyond-treatment"><T>Explore continuing care</T> →</Link>
      </Container>
    </section>
  );
}

export function CareEntryLinks() {
  const t = useTranslate();
  return (
    <Container>
      <div className="care-entry-links">
        <p><T>{careOverview.intro}</T></p>
        <nav aria-label={t("What We Treat")}>
          {treatmentAreas.map(area => (
            <Link key={area.slug} to={`/what-we-treat/${area.slug}`}><T>{area.title}</T><span aria-hidden="true"> ↗</span></Link>
          ))}
        </nav>
        <p><T>{careStatus.locations}</T></p>
      </div>
    </Container>
  );
}

export function CoverageScope() {
  return <p className="care-coverage-scope"><T>A benefits review does not guarantee coverage or admission. Ask about current service availability and any separate costs for supportive lodging; planned services and community support are not automatically included.</T></p>;
}
