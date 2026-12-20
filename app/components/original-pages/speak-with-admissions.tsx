import { photos } from "../../data/facility-photos";
import { FacilityImage } from "../facility-image";
import { ChatsCircleIcon, EnvelopeSimpleIcon, ShieldCheckIcon } from "@phosphor-icons/react/ssr";
import { admissionsContactPage as base } from "../../data/utility-pages";
import { site } from "../../data/site";
import { openLiveChat } from "../live-chat";
import { T, LocaleLink as Link, useTranslate } from "../locale";
import { usePageData, usePageDocument } from "../page-copy";
import { Container } from "../ui/container";

export default function SpeakWithAdmissions({ preview = false }: { preview?: boolean }) {
  const doc = usePageDocument()!;
  const copy = usePageData(base);
  const translate = useTranslate();

  return (
    <main id="main-content" className="admissions-contact-page">
      <Container>
        <header className="admissions-contact-heading">
          <p className="brand-eyebrow"><T>{doc.eyebrow}</T></p>
          <h1><T>{doc.title}</T></h1>
          <p><T>{doc.summary}</T></p>
        </header>
        <div className="admissions-contact-options">
          <a href={site.phone.href} className="admissions-contact-option admissions-contact-call">
            <FacilityImage photo={photos.admissions} className="admissions-contact-photo" sizes="(max-width: 600px) 25vw, 140px" />
            <div><h2><T>{copy.options.call}</T></h2><p>{site.phone.display}</p></div>
            <span aria-hidden="true">↗</span>
          </a>
          <button type="button" className="admissions-contact-option" onClick={openLiveChat} disabled={preview} aria-controls="support-chat">
            <ChatsCircleIcon size={34} weight="duotone" aria-hidden="true" />
            <span className="admissions-option-copy">
              <span className="admissions-option-title"><T>{copy.options.chat}</T></span>
              <span className="admissions-option-description"><T>{copy.options.chatDetail}</T></span>
            </span>
            <span aria-hidden="true">↗</span>
          </button>
          <Link to="/contact#general-inquiry" className="admissions-contact-option">
            <EnvelopeSimpleIcon size={34} weight="duotone" aria-hidden="true" />
            <div><h2><T>{copy.options.inquiry}</T></h2><p><T>{copy.options.inquiryDetail}</T></p></div>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link to="/verify-insurance" className="admissions-contact-option">
            <ShieldCheckIcon size={34} weight="duotone" aria-hidden="true" />
            <div><h2><T>{copy.options.verify}</T></h2><p><T>{copy.options.verifyDetail}</T></p></div>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="admissions-contact-notes">
          <p><T>{copy.chatNote}</T></p>
          <p><T>{copy.privacyNote}</T></p>
          <p><T>{site.emergencyNote}</T></p>
          <a href={site.email.href} aria-label={translate("Email Admissions")}>{site.email.display}</a>
          <Link to="/admissions"><T>{copy.process}</T><span aria-hidden="true"> →</span></Link>
        </div>
      </Container>
    </main>
  );
}
