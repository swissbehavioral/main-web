import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { useSearchParams } from "react-router";
import type { TeamMember } from "../data/team";
import { directorySearch } from "../lib/team-directory";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { PageHero } from "./page-hero";
import { Container } from "./ui/container";
import { ButtonLink } from "./ui/button-link";

/** Keep the supplied titles in italics without accepting HTML from the editor. */
function BiographyParagraph({ text, works }: { text: string; works?: readonly string[] }) {
  if (!works?.length) return <>{text}</>;
  const parts = [];
  let offset = 0;
  for (const title of works) {
    const start = text.indexOf(title, offset);
    if (start < 0) continue;
    parts.push(text.slice(offset, start), <cite key={title}>{title}</cite>);
    offset = start + title.length;
  }
  return (
    <>
      {parts}
      {text.slice(offset)}
    </>
  );
}

export function StaffProfile({ member }: { member: TeamMember }) {
  const t = useTranslate();
  const [params] = useSearchParams();
  const directory = "/team" + directorySearch(params);
  return (
    <main id="main-content" className="portrait">
      <PageHero
        parent={{ label: "Our Team", to: directory }}
        eyebrow={member.name}
        title={member.name}
        intro={[t(member.role), member.credentials].filter(Boolean).join(" · ")}
      />
      <Container>
        <article className={member.photo ? "portrait-layout" : "portrait-layout portrait-text"}>
          {member.photo && (
            <figure className="portrait-portrait">
              <img
                src={member.photo}
                srcSet={member.srcSet}
                sizes={member.srcSet ? "(max-width: 550px) 90vw, (max-width: 760px) 496px, (max-width: 2290px) 38vw, 870px" : undefined}
                alt={member.name}
                width={member.photoWidth ?? 960}
                height={member.photoHeight ?? 720}
                fetchPriority="high"
                decoding="async"
              />
            </figure>
          )}
          <div className="portrait-copy">
            {member.licenseNumber ? <p>{member.licenseNumber}</p> : null}
            <div className="portrait-biography">
              <h2>
                <T>Biography</T>
              </h2>
              {member.bio.split(/\n\s*\n/).map((paragraph, index) => (
                <p key={index}>
                  <BiographyParagraph text={t(paragraph)} works={member.works} />
                </p>
              ))}
            </div>
            <div className="portrait-actions">
              <ButtonLink to="/speak-with-admissions">
                <T>Speak with Admissions</T>
                <ArrowRightIcon size={19} aria-hidden />
              </ButtonLink>
              <Link className="read-link" to={directory + "#" + member.id}>
                <ArrowLeftIcon size={19} aria-hidden />
                <T>Back to our team</T>
              </Link>
            </div>
          </div>
        </article>
      </Container>
    </main>
  );
}
