import { photos } from "../data/facility-photos";
import { FacilityImage } from "./facility-image";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { careStatus, support } from "../data/care";
import { CareMasthead } from "./care-masthead";
import { T, LocaleLink as Link } from "./locale";
import { usePageData, usePageHeading } from "./page-copy";
import { SupportContinuum } from "./support-continuum";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

const settings = [
  {
    city: "Oldsmar",
    title: "Clinical office",
    image: photos.counseling,
    href: "/gallery/office",
    link: "View office gallery",
  },
  {
    city: "Safety Harbor",
    title: "Supportive lodging",
    image: photos.grounds,
    href: "/gallery/lodging",
    link: "View lodging gallery",
  },
];

export function SupportPage() {
  const heading = usePageHeading();
  const content = usePageData(support);

  return (
    <main id="main-content" className="support-page">
      <CareMasthead
        id="support-page-title"
        title={heading.title ?? content.title}
        eyebrow={heading.eyebrow ?? "Continuing care & community"}
        intro={heading.intro ?? content.summary}
        jump={{ label: "Explore the continuum", href: "#care-continuum" }}
      />

      <Container>
        <section className="support-planning" aria-labelledby="support-planning-title">
          <div>
            <p className="brand-eyebrow"><T>Continuing care</T></p>
            <h2 id="support-planning-title"><T>Planning your next step</T></h2>
          </div>
          <p><T>{content.planning}</T></p>
        </section>

        <div id="care-continuum" className="support-continuum-anchor">
          <SupportContinuum />
        </div>

        <div className="support-principles">
          <section>
            <FacilityImage photo={photos.community} sizes="(max-width: 760px) 93vw, 44vw" />
            <h2><T>{content.communityTitle}</T></h2>
            <p><T>{content.boundary}</T></p>
          </section>
          <section>
            <FacilityImage photo={photos.peer} sizes="(max-width: 760px) 93vw, 44vw" />
            <h2><T>{content.peerTitle}</T></h2>
            <p><T>{content.peerExample}</T></p>
          </section>
        </div>

        <section className="support-settings" aria-labelledby="support-settings-title">
          <div className="support-settings-intro">
            <h2 id="support-settings-title"><T>Two settings, one personal approach</T></h2>
            <p><T>{careStatus.locations}</T></p>
          </div>
          <div className="support-settings-grid">
            {settings.map((setting) => (
              <Link className="support-setting" to={setting.href} key={setting.href}>
                <FacilityImage photo={setting.image} sizes="(max-width: 760px) 85vw, 41vw" />
                <div className="support-setting-copy">
                  <p className="brand-eyebrow"><T>{setting.city}</T></p>
                  <h3><T>{setting.title}</T></h3>
                  <span><T>{setting.link}</T><ArrowUpRightIcon size={16} aria-hidden="true" /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="support-availability">
          <div>
            <h2><T>Questions about continuing care?</T></h2>
            <p><T>Talk with Admissions about follow-up care, family resources and support in your community.</T></p>
          </div>
          <ButtonLink to="/speak-with-admissions"><T>Speak with admissions</T></ButtonLink>
        </section>
      </Container>
    </main>
  );
}
