import { useId, useState } from "react";
import { useLocation } from "react-router";
import {
  ArrowUpIcon,
  CaretDownIcon,
  ArrowUpRightIcon,
  EnvelopeSimpleIcon,
  MapPinAreaIcon,
  PhoneCallIcon,
} from "@phosphor-icons/react/ssr";
import { footer, footerNav, site } from "../data/site";
import { CookieSettingsButton } from "./cookie-consent";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { Logo } from "./logo";
import { Container } from "./ui/container";

function FooterGroup({ group }: { group: (typeof footerNav)[number] }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const t = useTranslate();
  return (
    <nav aria-label={t(group.title)}>
      <h3>
        <span>
          <T>{group.title}</T>
        </span>
        <button
          type="button"
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <T>{group.title}</T>
          <CaretDownIcon size={17} aria-hidden />
        </button>
      </h3>
      <ul id={id} role="list" data-expanded={expanded}>
        {group.links.map((link) => (
          <li key={link.to}>
            <Link to={link.to}>
              <T>{link.label}</T>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const translate = useTranslate();
  const { pathname } = useLocation();
  // These pages already close with an admissions choice or a direct form.
  const hasContact = [
    "/",
    "/contact",
    "/speak-with-admissions",
    "/verify-insurance",
    "/what-we-treat",
    "/what-we-treat/substance-use",
    "/what-we-treat/co-occurring-conditions",
    "/support-beyond-treatment",
  ].includes(pathname.replace(/\/$/, "") || "/");
  return (
    <>
      {!hasContact && (
        <section className="next-conversation" aria-labelledby="admissions-invitation-heading">
          <Container>
            <div>
              <p className="read-label">
                <T>{footer.tag}</T>
              </p>
              <h2 id="admissions-invitation-heading">
                <T>{footer.headline}</T>
              </h2>
              <p>
                <T>{footer.body}</T>
              </p>
            </div>
            <div className="conversation-actions">
              <a href={footer.primaryCta.href}>
                <PhoneCallIcon size={28} weight="duotone" aria-hidden />
                <span>
                  <T>{footer.primaryCta.label}</T>
                  <strong>{site.phone.display}</strong>
                </span>
              </a>
              <Link to={footer.secondaryCta.to} className="read-link">
                <T>{footer.secondaryCta.label}</T>
                <ArrowUpRightIcon size={20} aria-hidden />
              </Link>
            </div>
          </Container>
        </section>
      )}
      <footer className="site-footer">
        <Container>
          <div className="footer-origin">
            <Link to="/" aria-label={translate(site.name + " — home")}>
              <Logo variant="footer" className="footer-brand-logo" />
            </Link>
            <p>
              <T>{site.descriptor}</T>
            </p>
            <address>
              <a href={site.mapsUrl} target="_blank" rel="noreferrer">
                <MapPinAreaIcon size={20} aria-hidden />
                <span>
                  <T>{site.address.full}</T>
                </span>
              </a>
              <a href={site.phone.href}>
                <PhoneCallIcon size={20} aria-hidden />
                {site.phone.display}
              </a>
              <a href={site.email.href}>
                <EnvelopeSimpleIcon size={20} aria-hidden />
                <span>{site.email.display}</span>
              </a>
            </address>
          </div>
          <div className="footer-paths">
            {footerNav.map((group) => (
              <FooterGroup key={group.title} group={group} />
            ))}
          </div>
          <div className="footer-end">
            <p>
              <T>{footer.copyright}</T>
            </p>
            <CookieSettingsButton />
            <p>
              <T>{site.emergencyNote}</T>
            </p>
            <a href="#top">
              <T>Back to top</T>
              <ArrowUpIcon size={18} aria-hidden />
            </a>
          </div>
        </Container>
      </footer>
    </>
  );
}
