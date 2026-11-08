import { ArrowUpRightIcon, HandshakeIcon, ShieldCheckIcon } from "@phosphor-icons/react/ssr";
import { careStatus, support } from "../data/care";
import { CareMasthead } from "./care-masthead";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { usePageData, usePageHeading } from "./page-copy";
import { SupportContinuum } from "./support-continuum";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

const settings = [
  {
    city: "Oldsmar",
    title: "Clinical office",
    image: "/images/office/office-consultation-room-sofa.webp",
    alt: "Consultation room at the Oldsmar clinical office",
    href: "/gallery/office",
    link: "View office gallery",
  },
  {
    city: "Safety Harbor",
    title: "Supportive lodging",
    image: "/images/lodging/lodging-building-exterior.webp",
    alt: "Supportive lodging building exterior",
    href: "/gallery/lodging",
    link: "View lodging gallery",
  },
];

export function SupportPage() {
  const heading = usePageHeading();
  const content = usePageData(support);
  const translate = useTranslate();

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
        <section className="support-partnership" aria-labelledby="support-partnership-title">
          <div className="support-partnership-name">
            <img src="/images/collaboration/operation-jacks-village.webp" width={165} height={87} alt="" />
            <div>
              <p className="brand-eyebrow"><T>Developing collaboration</T></p>
              <h2 id="support-partnership-title">Operation Jack’s Village</h2>
            </div>
          </div>
          <p><T>{content.collaboration}</T></p>
        </section>

        <div id="care-continuum" className="support-continuum-anchor">
          <SupportContinuum />
        </div>

        <div className="support-principles">
          <section>
            <ShieldCheckIcon size={30} weight="duotone" aria-hidden="true" />
            <h2><T>Clinical responsibility stays with SBH</T></h2>
            <p><T>{content.boundary}</T></p>
          </section>
          <section>
            <HandshakeIcon size={30} weight="duotone" aria-hidden="true" />
            <h2><T>Family, wellness and meaningful connection</T></h2>
            <p><T>Appropriate family involvement, education and wellness remain connected to the treatment experience. Community participation complements clinical care; it does not replace it or guarantee a particular outcome.</T></p>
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
                <img src={setting.image} alt={translate(setting.alt)} width={1000} height={750} loading="lazy" />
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
            <h2><T>What is available now?</T></h2>
            <p><T>The collaboration is developing. Contact SBH to discuss current clinical services and any agreed continuing-support options. No specific adult OJV activity schedule or aftercare enrollment is being offered here.</T></p>
          </div>
          <ButtonLink to="/speak-with-admissions"><T>Speak with admissions</T></ButtonLink>
        </section>
      </Container>
    </main>
  );
}
