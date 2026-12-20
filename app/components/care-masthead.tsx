import { ArrowDownIcon } from "@phosphor-icons/react/ssr";
import { T } from "./locale";
import { PageHero } from "./page-hero";
import { TextLink } from "./public-reading";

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
  id,
  eyebrow,
  title,
  intro,
  parent,
  jump,
  showAdmissions,
}: CareMastheadProps) {
  return (
    <PageHero id={id} eyebrow={eyebrow} title={title} intro={intro} parent={parent}>
      <footer className="read-actions">
        <a className="read-link" href={jump.href}>
          <T>{jump.label}</T>
          <ArrowDownIcon size={19} aria-hidden />
        </a>
        {showAdmissions && (
          <TextLink to="/speak-with-admissions">
            <T>Speak with admissions</T>
          </TextLink>
        )}
      </footer>
    </PageHero>
  );
}
