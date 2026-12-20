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
    <main id="main-content" className="beyond">
      <CareMasthead
        id="support-page-title"
        title={heading.title ?? content.title}
        eyebrow={heading.eyebrow ?? "Continuing care & community"}
        intro={heading.intro ?? content.summary}
        jump={{ label: "Explore the continuum", href: "#care-continuum" }}
      />

      <Container>
        <section className="planning-intro read-pair" aria-labelledby="support-planning-title">
          <div>
            <p className="read-label">
              <T>Continuing care</T>
            </p>
            <h2 id="support-planning-title">
              <T>Planning your next step</T>
            </h2>
          </div>
          <p>
            <T>{content.planning}</T>
          </p>
        </section>

        <div id="care-continuum" className="flow-anchor">
          <SupportContinuum />
        </div>

        <div className="community-life">
          <section>
            <FacilityImage photo={photos.community} sizes="(max-width: 760px) 93vw, 44vw" />
            <div>
              <h2>
                <T>{content.communityTitle}</T>
              </h2>
              <p>
                <T>{content.boundary}</T>
              </p>
            </div>
          </section>
          <section>
            <FacilityImage photo={photos.peer} sizes="(max-width: 760px) 93vw, 44vw" />
            <div>
              <h2>
                <T>{content.peerTitle}</T>
              </h2>
              <p>
                <T>{content.peerExample}</T>
              </p>
            </div>
          </section>
        </div>

        <section className="two-settings" aria-labelledby="support-settings-title">
          <div className="read-pair">
            <h2 id="support-settings-title">
              <T>Two settings, one personal approach</T>
            </h2>
            <p>
              <T>{careStatus.locations}</T>
            </p>
          </div>
          <div className="settings-links">
            {settings.map((setting) => (
              <Link className="setting-link" to={setting.href} key={setting.href}>
                <FacilityImage photo={setting.image} sizes="(max-width: 760px) 35vw, 21vw" />
                <div className="setting-details">
                  <p className="read-label">
                    <T>{setting.city}</T>
                  </p>
                  <h3>
                    <T>{setting.title}</T>
                  </h3>
                  <span className="read-link">
                    <T>{setting.link}</T>
                    <ArrowUpRightIcon size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="continuing-next">
          <div>
            <h2>
              <T>Questions about continuing care?</T>
            </h2>
            <p>
              <T>
                Talk with Admissions about follow-up care, family resources and support in your community.
              </T>
            </p>
          </div>
          <ButtonLink to="/speak-with-admissions">
            <T>Speak with admissions</T>
          </ButtonLink>
        </section>
      </Container>
    </main>
  );
}
