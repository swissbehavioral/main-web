import { ArrowRightIcon, PhoneCallIcon } from "@phosphor-icons/react/ssr";
import { photos } from "../../data/facility-photos";
import { home } from "../../data/home";
import { site } from "../../data/site";
import type { TeamEdits } from "../../lib/staff-profile";
import { HomeCookieSlot } from "../cookie-consent";
import { FacilityImage } from "../facility-image";
import { AdmissionsActions, Hero } from "../hero";
import { TeamCarousel } from "../team-carousel";
import { ResidenceCertification } from "../residence-certification";
import { SettingGallery } from "../setting-gallery";
import { LocaleLink as Link, T } from "../locale";
import { usePageData } from "../page-copy";
import { TextLink } from "../public-reading";
import { PillarIcon } from "../pillar-icon";
import { Statistics } from "../statistics";
import { ButtonLink } from "../ui/button";
import { Container } from "../ui/container";

const halfPage = "(min-width: 1680px) 730px, (min-width: 900px) 44vw, 92vw";

function ProgramOverview() {
  const programs = usePageData(home.programs);
  return (
    <section
      id="programs"
      className="home-programs"
      aria-labelledby="programs-heading"
    >
      <Container>
        <header>
          <div>
            <p className="home-label">
              <T>{programs.label}</T>
            </p>
            <h2 id="programs-heading">
              <T>{programs.heading}</T>
            </h2>
            <p>
              <T>{programs.intro}</T>
            </p>
          </div>
          <FacilityImage photo={photos.circle} sizes={halfPage} />
        </header>
        <ul role="list">
          {programs.items.map((item) => (
            <li key={item.to}>
              <Link to={item.to}>
                <div>
                  <h3>
                    <T>{item.title}</T>
                  </h3>
                  <p>
                    <T>{item.text}</T>
                  </p>
                </div>
                <ArrowRightIcon size={22} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Philosophy() {
  const philosophy = usePageData(home.philosophy);
  const signature = usePageData(home.signature);
  return (
    <section
      id="approach"
      className="home-pillars"
      aria-labelledby="approach-heading"
    >
      <Container>
        <header>
          <h2 id="approach-heading">
            <T>{philosophy.heading}</T>
          </h2>
          <p>
            <T>{philosophy.intro}</T>
          </p>
        </header>
        <ul role="list">
          {philosophy.items.map((item, index) => (
            <li key={item.to}>
              <Link to={item.to}>
                <PillarIcon index={index} />
                <h3>
                  <T>{item.title}</T>
                  <ArrowRightIcon size={20} aria-hidden />
                </h3>
                <p>
                  <T>{item.text}</T>
                </p>
              </Link>
            </li>
          ))}
        </ul>
        <aside className="home-signature" aria-labelledby="signature-heading">
          <div>
            <h3 id="signature-heading">
              <T>{signature.heading}</T>
            </h3>
            <p>
              <T>{signature.text}</T>
            </p>
          </div>
          <div>
            <TextLink to="/treatment-experience#life-beyond-addiction">
              <T>Explore the proposed program</T>
            </TextLink>
            <TextLink to="/treatment-experience#week">
              <T>See a sample PHP week</T>
            </TextLink>
          </div>
        </aside>
      </Container>
    </section>
  );
}

function Setting() {
  const setting = usePageData(home.setting);
  return (
    <section
      id="settings"
      className="home-setting"
      aria-labelledby="facility-heading"
    >
      <Container>
        <SettingGallery>
          <div className="setting-copy">
            <h2 id="facility-heading">
              <T>{setting.heading}</T>
            </h2>
            <p>
              <T>{setting.text}</T>
            </p>
            <p>
              <T>{setting.detail}</T>{" "}
              <T>Nearby</T>{" "}
              <Link className="park-name" to="/gallery/lodging#park">Philippe Park</Link>{" "}
              <T>offers shaded picnic areas and views of Old Tampa Bay.</T>
            </p>
            <ResidenceCertification />
          </div>
        </SettingGallery>
        <div className="setting-links">
          <ButtonLink to="/gallery/office" size="lg">
            <span>
              <T>Explore the Oldsmar facility</T>
            </span>
            <ArrowRightIcon size={20} aria-hidden />
          </ButtonLink>
          <ButtonLink to="/gallery/lodging" size="lg" variant="outline-dark">
            <span>
              <T>Explore Safety Harbor lodging</T>
            </span>
            <ArrowRightIcon size={20} aria-hidden />
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}

function Admissions() {
  const admissions = usePageData(home.admissions);
  return (
    <section
      id="admissions"
      className="home-admissions"
      aria-labelledby="admissions-heading"
    >
      <Container>
        <FacilityImage photo={photos.admissions} sizes={halfPage} />
        <div>
          <p className="home-label">
            <T>Admissions &amp; insurance</T>
          </p>
          <h2 id="admissions-heading">
            <T>{admissions.heading}</T>
          </h2>
          <p>
            <T>{admissions.text}</T>
          </p>
          <a className="home-phone" href={site.phone.href}>
            <PhoneCallIcon size={24} aria-hidden />
            {site.phone.display}
          </a>
          <AdmissionsActions />
        </div>
      </Container>
    </section>
  );
}

export default function Home({ staff }: { staff?: TeamEdits }) {
  return (
    <main id="main-content" className="home-page">
      <div className="opening-layout">
        <Hero />
        <Statistics />
      </div>
      <ProgramOverview />
      <Philosophy />
      <Setting />
      <TeamCarousel staff={staff} />
      <Admissions />
      <HomeCookieSlot />
    </main>
  );
}
