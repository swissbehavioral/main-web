import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { leadership, leadershipMembers } from "../data/recovered-content";
import { hasStaffProfile, type TeamMember } from "../data/team";
import { T, LocaleLink } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { SectionIntro } from "./public-reading";
import { Container } from "./ui/container";

/** One accessible link per portrait, shared by the public roster and landing pages. */
export function People({
  members,
  directory = false,
}: {
  members: readonly TeamMember[];
  directory?: boolean;
}) {
  const copy = usePageText();
  return (
    <ul className="people" role="list">
      {members.filter(hasStaffProfile).map((member) => (
        <li key={member.id} id={directory ? member.id : undefined}>
          <LocaleLink to={"/team/" + member.id}>
            <div className="people-image">
              <img src={member.photo} width={960} height={720} loading="lazy" decoding="async" alt="" />
            </div>
            <div className="people-caption">
              <p className="people-role">
                <T>{member.role}</T>
              </p>
              <h3>{member.name}</h3>
              <p>{member.credentials}</p>
              {directory && member.licenseNumber && (
                <p>
                  <T>{copy("Licence/registration no. ")}</T>
                  {member.licenseNumber}
                </p>
              )}
              <span className="read-link">
                <T>Read biography</T>
                <ArrowUpRightIcon size={18} aria-hidden />
              </span>
            </div>
          </LocaleLink>
        </li>
      ))}
    </ul>
  );
}
export function LeadershipSection() {
  const heading = usePageData(leadership);
  const members = usePageData(leadershipMembers);
  return (
    <section className="people-story" aria-labelledby="leadership-heading">
      <Container>
        <SectionIntro
          eyebrow={heading.eyebrow}
          title={heading.title}
          id="leadership-heading"
          description={heading.intro}
        />
        <People members={members} />
      </Container>
    </section>
  );
}
