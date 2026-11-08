import { ArrowDownIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { Container } from "./ui/container";

interface CareMastheadProps {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  parent?: { label: string; to: string };
  jump: { label: string; href: string };
  showAdmissions?: boolean;
}

export function CareMasthead({
  id, eyebrow, title, intro, parent, jump, showAdmissions,
}: CareMastheadProps) {
  const translate = useTranslate();

  return (
    <section className="care-masthead" aria-labelledby={id}>
      <Container>
        <nav className="care-masthead-breadcrumb" aria-label={translate("Breadcrumb")}>
          <Link to="/"><T>Home</T></Link>
          <span aria-hidden="true">/</span>
          {parent && (
            <>
              <Link to={parent.to}><T>{parent.label}</T></Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span aria-current="page"><T>{title}</T></span>
        </nav>
        <div className="care-masthead-layout">
          <div className="care-masthead-title">
            <p className="brand-eyebrow"><T>{eyebrow}</T></p>
            <h1 id={id}><T>{title}</T></h1>
          </div>
          <div className="care-masthead-intro">
            <p><T>{intro}</T></p>
            <div className="care-masthead-actions">
              <a className="care-masthead-jump" href={jump.href}>
                <T>{jump.label}</T><ArrowDownIcon size={18} aria-hidden="true" />
              </a>
              {showAdmissions && (
                <Link to="/speak-with-admissions">
                  <T>Speak with admissions</T><ArrowUpRightIcon size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
