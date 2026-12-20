import {
  EnvelopeSimpleIcon,
  PhoneCallIcon,
  ShieldCheckIcon,
  ArrowUpRightIcon,
} from "@phosphor-icons/react/ssr";
import { insurance as source, site as base } from "../data/site";
import { usePageData, usePageText } from "./page-copy";
import { LocaleLink as Link, T } from "./locale";
import { Container } from "./ui/container";
import { SectionIntro } from "./public-reading";

export function InsuranceSection({ withHeading = true }: { withHeading?: boolean }) {
  const content = usePageData(source),
    site = usePageData(base),
    copy = usePageText();
  return (
    <section className="coverage-section" aria-labelledby="coverage-title" id="insurance">
      <Container className="read-pair">
        <SectionIntro
          eyebrow={withHeading ? content.eyebrow : undefined}
          title={withHeading ? content.heading : "Choose how to connect"}
          id="coverage-title"
          description={withHeading ? content.body : undefined}
        >
          <p className="read-note">
            <T>
              {copy(
                "Coverage questions change frequently. For the most current information, always speak directly with the Admissions team.",
              )}
            </T>
          </p>
        </SectionIntro>
        <div className="contact-routes">
          <Link to="/verify-insurance">
            <ShieldCheckIcon size={32} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy("Verify Insurance")}</T>
              </strong>
              <span>
                <T>Start a coverage review</T>
              </span>
            </span>
            <ArrowUpRightIcon aria-hidden size={22} />
          </Link>
          <a href={site.phone.href}>
            <PhoneCallIcon size={32} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy("Call Admissions")}</T>
              </strong>
              <span>{site.phone.display}</span>
            </span>
            <ArrowUpRightIcon aria-hidden size={22} />
          </a>
          <a href={site.email.href}>
            <EnvelopeSimpleIcon size={32} weight="duotone" aria-hidden />
            <span>
              <strong>
                <T>{copy("Email Admissions")}</T>
              </strong>
              <span>{site.email.display}</span>
            </span>
            <ArrowUpRightIcon aria-hidden size={22} />
          </a>
        </div>
      </Container>
    </section>
  );
}
