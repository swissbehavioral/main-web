import { ArrowUpRightIcon, ChatsCircleIcon } from "@phosphor-icons/react/ssr";
import { photos } from "../../data/facility-photos";
import { FacilityImage } from "../facility-image";
import { CareEntryLinks } from "../care-experience";
import { T } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { LocationMap } from "../location-map";
import { ContactSection } from "../contact-section";
import { openLiveChat } from "../live-chat";
import { PageHero } from "../page-hero";
import { ButtonLink } from "../ui/button";
import { Container } from "../ui/container";
import { contact as baseContact, site as baseSite } from "../../data/site";

export default function Contact() {
  const copy = usePageText(),
    contact = usePageData(baseContact),
    site = usePageData(baseSite);
  return (
    <main id="main-content">
      <PageHero eyebrow={contact.eyebrow} title={contact.heading} intro={contact.body}>
        <footer className="read-actions">
          <a className="read-link" href="#location-heading">
            <T>{copy("Find us")}</T> ↓
          </a>
          <button type="button" onClick={openLiveChat} className="read-link">
            <ChatsCircleIcon weight="duotone" size={22} aria-hidden />
            <T>{copy("Start live chat")}</T>
          </button>
        </footer>
      </PageHero>
      <ContactSection withHeading={false} source="/contact" />
      <section className="visit" aria-labelledby="location-heading">
        <Container className="read-pair">
          <div>
            <h2 id="location-heading">
              <T>{copy("Find us")}</T>
            </h2>
            <p className="read-lead">
              <T>{site.address.full}</T>
            </p>
            <p>
              <T>{site.hours}</T>
            </p>
            <div className="read-actions">
              <ButtonLink href={site.mapsUrl} target="_blank" rel="noreferrer">
                <T>{copy("Open in Google Maps")}</T>
                <ArrowUpRightIcon size={18} aria-hidden />
              </ButtonLink>
            </div>
            <p className="read-note">
              <T>{site.emergencyNote}</T>
            </p>
          </div>
          <div>
            <FacilityImage photo={photos.entrance} sizes="(max-width:760px) 92vw, 47vw" />
            <LocationMap />
          </div>
        </Container>
      </section>
      <CareEntryLinks />
    </main>
  );
}
