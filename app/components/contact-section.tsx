import {
  ArrowUpRightIcon,
  EnvelopeSimpleIcon,
  MapPinAreaIcon,
  PhoneCallIcon,
  LockKeyIcon,
} from "@phosphor-icons/react/ssr";
import { LocationMap } from "./location-map";
import { T, useTranslate } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { contact as baseContact, site as baseSite } from "../data/site";
import { LeadForm } from "./lead-form";
import { FacilityImage } from "./facility-image";
import { photos } from "../data/facility-photos";
import { Container } from "./ui/container";
import { SectionIntro } from "./public-reading";

export function ContactSection({
  withHeading = true,
  source = "/",
}: {
  withHeading?: boolean;
  source?: string;
}) {
  const translate = useTranslate(),
    copy = usePageText();
  const contact = usePageData(baseContact),
    site = usePageData(baseSite);
  const routes = [
    { ...contact.details.phone, icon: PhoneCallIcon, href: site.phone.href },
    { ...contact.details.email, icon: EnvelopeSimpleIcon, href: site.email.href },
    { ...contact.details.address, icon: MapPinAreaIcon, href: site.mapsUrl },
  ];
  return (
    <section id="contact" className="write-to-us" aria-label={translate(contact.heading)}>
      <Container className="read-pair">
        <div>
          {withHeading && (
            <SectionIntro eyebrow={contact.eyebrow} title={contact.heading} description={contact.body} />
          )}
          <ul className="direct-contact" role="list">
            {routes.map(({ icon: Icon, ...route }) => {
              const directions = "mapLabel" in route;
              return (
                <li key={route.href}>
                  <a href={route.href} {...(directions ? { target: "_blank", rel: "noreferrer" } : {})}>
                    <Icon size={27} weight="duotone" aria-hidden />
                    <span>
                      <span className="direct-label">
                        <T>{route.label}</T>
                      </span>
                      <strong>
                        <T>{route.value}</T>
                      </strong>
                      {directions && (
                        <span className="direct-map">
                          <T>{route.mapLabel}</T>
                          <ArrowUpRightIcon size={16} aria-hidden />
                        </span>
                      )}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="inquiry-guidance">
            <FacilityImage photo={photos.path} sizes="(min-width: 900px) 180px, 27vw" />
            <div className="privacy-guidance">
            <LockKeyIcon size={23} weight="duotone" aria-hidden />
            <p className="read-note">
              <T>
                {copy(
                  "Admissions conversations are confidential. Keep medical records, diagnoses and insurance identifiers out of general inquiries and chat. Use the dedicated insurance verification form only for the patient and policy details requested there.",
                )}
              </T>{" "}
              <T>{site.emergencyNote}</T>
            </p>
          </div>
          </div>
          {withHeading && <LocationMap />}
        </div>
        <div id="general-inquiry" className="entry-form" tabIndex={-1}>
          <h2>
            <T>Send a General Inquiry</T>
          </h2>
          <LeadForm variant="inquiry" source={source} />
        </div>
      </Container>
    </section>
  );
}
