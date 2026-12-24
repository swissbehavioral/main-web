import {
  ArrowUpRightIcon,
  ChatsCircleIcon,
  EnvelopeSimpleIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react/ssr";
import { FacilityImage } from "../facility-image";
import { photos } from "../../data/facility-photos";
import { admissionsContactPage as base } from "../../data/utility-pages";
import { site } from "../../data/site";
import { openLiveChat } from "../live-chat";
import { T, LocaleLink as Link, useTranslate } from "../locale";
import { usePageData, usePageDocument } from "../page-copy";
import { Container } from "../ui/container";
import { TextLink } from "../public-reading";

export default function SpeakWithAdmissions({ preview = false }: { preview?: boolean }) {
  const doc = usePageDocument()!;
  const copy = usePageData(base);
  const t = useTranslate();
  return (
    <main id="main-content" className="admission-choice">
      <Container>
        <header>
          <p className="read-label">
            <T>{doc.eyebrow}</T>
          </p>
          <h1>
            <T>{doc.title}</T>
          </h1>
          <p className="read-lead">
            <T>{doc.summary}</T>
          </p>
        </header>
        <div className="contact-routes">
          <a href={site.phone.href}>
            <PhoneCallIcon size={34} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy.options.call}</T>
              </strong>
              <span>{site.phone.display}</span>
            </span>
            <ArrowUpRightIcon size={20} aria-hidden />
          </a>
          <button type="button" onClick={openLiveChat} disabled={preview}>
            <ChatsCircleIcon size={34} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy.options.chat}</T>
              </strong>
              <span>
                <T>{copy.options.chatDetail}</T>
              </span>
            </span>
            <ArrowUpRightIcon size={20} aria-hidden />
          </button>
          <Link to="/contact#general-inquiry">
            <EnvelopeSimpleIcon size={34} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy.options.inquiry}</T>
              </strong>
              <span>
                <T>{copy.options.inquiryDetail}</T>
              </span>
            </span>
            <ArrowUpRightIcon size={20} aria-hidden />
          </Link>
          <Link to="/verify-insurance">
            <ShieldCheckIcon size={34} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy.options.verify}</T>
              </strong>
              <span>
                <T>{copy.options.verifyDetail}</T>
              </span>
            </span>
            <ArrowUpRightIcon size={20} aria-hidden />
          </Link>
        </div>
        <aside>
          <p className="read-note">
            <T>{copy.chatNote}</T> <T>{copy.privacyNote}</T> <T>{site.emergencyNote}</T>
          </p>
          <div className="read-actions">
            <a href={site.email.href} className="read-link" aria-label={`${t("Email Admissions")}, ${site.email.display}`}>
              {site.email.display}
            </a>
            <TextLink to="/admissions">
              <T>{copy.process}</T>
            </TextLink>
          </div>
        </aside>
        <FacilityImage photo={photos.help} sizes="(min-width: 1250px) 244px, (min-width: 960px) 19vw, 164px" />
      </Container>
    </main>
  );
}
