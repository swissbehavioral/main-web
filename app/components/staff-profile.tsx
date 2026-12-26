import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import type { TeamMember } from "../data/team";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { PageHero } from "./page-hero";
import { Container } from "./ui/container";
/** Keep the supplied titles in italics without accepting HTML from the editor. */
function Biography({ member }: { member: TeamMember }) {
  const translate = useTranslate();
  const text = translate(member.bio);
  if (!member.works?.length) return <>{text}</>;
  const parts = [];
  let offset = 0;
  for (const title of member.works) {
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
  return (
    <main id="main-content" className="portrait">
      <PageHero
        parent={{ label: "Our Team", to: "/team" }}
        eyebrow={member.name}
        title={member.name}
        intro={[t(member.role), member.credentials].filter(Boolean).join(" · ")}
      />
      <Container>
        <article className="portrait-layout">
          <figure className="portrait-portrait">
            <img
              src={member.photo}
              alt={member.name}
              width="960"
              height="720"
              fetchPriority="high"
              decoding="async"
            />
          </figure>
          <div className="portrait-copy">
            {member.licenseNumber ? <p>{member.licenseNumber}</p> : null}
            <div className="portrait-biography">
              <h2>
                <T>Biography</T>
              </h2>
              <p>
                <Biography member={member} />
              </p>
            </div>
            <Link className="read-link" to="/team">
              <ArrowLeftIcon size={19} aria-hidden />
              <T>Back to our team</T>
            </Link>
          </div>
        </article>
      </Container>
    </main>
  );
}
