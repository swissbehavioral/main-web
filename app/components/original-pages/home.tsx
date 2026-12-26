import { ArrowRightIcon, PhoneCallIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { photos } from "../../data/facility-photos";
import { home } from "../../data/home";
import { site } from "../../data/site";
import { team } from "../../data/team";
import { HomeCookieSlot } from "../cookie-consent";
import { FacilityImage } from "../facility-image";
import { AdmissionsActions, Hero } from "../hero";
import { People } from "../leadership-section";
import { LocaleLink as Link, T, useTranslate } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { TextLink } from "../public-reading";
import { Statistics } from "../statistics";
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
          {philosophy.items.map((item) => (
            <li key={item.to}>
              <Link to={item.to}>
                <div>
                  <FacilityImage
                    photo={photos[item.photo]}
                    sizes="(min-width: 1680px) 475px, (min-width: 701px) 29vw, 34vw"
                  />
                </div>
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

const scenes = [
  photos.grounds,
  photos.group,
  photos.bedroom,
  photos.breakfast,
  photos.recreation,
];

function Setting() {
  const setting = usePageData(home.setting);
  const t = useTranslate();
  const [selected, select] = useState(0);
  return (
    <section
      id="settings"
      className="home-setting"
      aria-labelledby="facility-heading"
    >
      <Container>
        <div className="setting-copy">
          <h2 id="facility-heading">
            <T>{setting.heading}</T>
          </h2>
          <p>
            <T>{setting.text}</T>
          </p>
          <p>
            <T>{setting.detail}</T>
          </p>
        </div>
        <figure>
          <div
            className="setting-view"
            id="setting-view"
            aria-live="polite"
            aria-atomic="true"
          >
            <FacilityImage
              key={selected}
              photo={scenes[selected]}
              sizes="(min-width: 1680px) 810px, (min-width: 900px) 50vw, 92vw"
            />
          </div>
          <div
            className="setting-choices"
            role="group"
            aria-label={t("Facility and lodging photos")}
          >
            {scenes.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => select(i)}
                aria-controls="setting-view"
                aria-pressed={selected === i}
                aria-label={t(photo.caption)}
              >
                <FacilityImage
                  photo={photo}
                  sizes="(min-width: 1680px) 150px, (min-width: 900px) 10vw, 18vw"
                />
              </button>
            ))}
          </div>
        </figure>
        <div className="setting-links">
          <TextLink to="/gallery/office">
            <T>Explore the Oldsmar facility</T>
          </TextLink>
          <TextLink to="/gallery/lodging">
            <T>Explore Safety Harbor lodging</T>
          </TextLink>
        </div>
      </Container>
    </section>
  );
}

function ClinicalTeam() {
  const copy = usePageText();
  const members = usePageData(team.members);
  return (
    <section
      className="home-team"
      id="clinical-team"
      aria-labelledby="leadership-heading"
    >
      <Container>
        <p className="home-label">
          <T>Our clinical team</T>
        </p>
        <h2 id="leadership-heading">
          <T>{copy(home.team)}</T>
        </h2>
        <People members={members} compact />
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

export default function Home() {
  return (
    <main id="main-content" className="home-page">
      <Hero />
      <Statistics />
      <ProgramOverview />
      <Philosophy />
      <Setting />
      <ClinicalTeam />
      <Admissions />
      <HomeCookieSlot />
    </main>
  );
}
