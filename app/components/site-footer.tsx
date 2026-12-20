import {
  ArrowUpIcon,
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

export function SiteFooter() {
  const translate = useTranslate();
  return (
    <>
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
      <footer className="site-footer">
        <Container>
          <div className="footer-origin">
            <Link to="/" aria-label={translate(site.name + " — home")}>
              <Logo variant="footer" className="footer-brand-logo" />
            </Link>
            <p>
              <T>{site.descriptor}</T>
              <T>
                {
                  ". Individual attention in a deliberately small setting. Clinical care in Oldsmar; separate 14-bed supportive lodging in Safety Harbor for suitable program participants."
                }
              </T>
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
              <nav key={group.title} aria-label={translate(group.title)}>
                <h3>
                  <T>{group.title}</T>
                </h3>
                <ul role="list">
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to}>
                        <T>{link.label}</T>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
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
