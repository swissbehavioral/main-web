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
  directory,
}: {
  members: readonly TeamMember[];
  directory?: { anchor: string; search: string };
}) {
  const copy = usePageText();
  return (
    <ul className="people" role="list">
      {members
        .filter((member) => member.verified)
        .map((member, index) => {
          // Anchor the group on its first real box, even in the two-column phone layout.
          const anchor = index === 0 ? directory?.anchor : undefined;
          const published = hasStaffProfile(member);
          const biography = published && (
            <span className={directory ? "directory-action" : "read-link"}>
              <span><T>Read biography</T></span>
              <ArrowUpRightIcon size={18} aria-hidden />
            </span>
          );
          const content = (
            <>
              <div className="people-image">
                {member.photo ? (
                  <img
                    src={member.photo}
                    srcSet={member.srcSet}
                    sizes={directory
                      ? "auto, (max-width: 659px) 44vw, (max-width: 1099px) 29vw, (max-width: 2575px) 22vw, 510px"
                      : "auto, (max-width: 550px) 37vw, (max-width: 1000px) 44vw, (max-width: 2345px) 29vw, 680px"}
                    width={member.photoWidth ?? 960}
                    height={member.photoHeight ?? 720}
                    loading="lazy"
                    decoding="async"
                    alt=""
                  />
                ) : (
                  <span className="people-initials" aria-hidden>
                    {member.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((word) => word[0])
                      .join("")}
                  </span>
                )}
              </div>
              <div className="people-caption">
                <h3>{member.name}</h3>
                <p className="people-role">
                  <T>{member.role}</T>
                </p>
                {member.credentials && <p className="people-credentials">{member.credentials}</p>}
                {directory && member.licenseNumber && (
                  <p>
                    <T>{copy("Licence/registration no. ")}</T>
                    {member.licenseNumber}
                  </p>
                )}
                {!directory && biography}
              </div>
              {directory && biography}
            </>
          );
          return (
            <li key={member.id} id={directory ? member.id : undefined}>
              {published ? (
                <LocaleLink
                  id={anchor}
                  to={"/team/" + member.id + (directory?.search ?? "")}
                >
                  {content}
                </LocaleLink>
              ) : (
                <div className="people-listing" id={anchor}>{content}</div>
              )}
            </li>
          );
        })}
    </ul>
  );
}
export function LeadershipSection() {
  const heading = usePageData(leadership);
  const members = usePageData(leadershipMembers);
  return (
    <section className="people-story" aria-labelledby="leadership-heading">
      <Container>
        <div>
          <SectionIntro
            eyebrow={heading.eyebrow}
            title={heading.title}
            id="leadership-heading"
            description={heading.intro}
          />
          <LocaleLink to="/team" className="read-link">
            <T>Meet the full team</T>
            <ArrowUpRightIcon size={18} aria-hidden />
          </LocaleLink>
        </div>
        <People members={members} />
      </Container>
    </section>
  );
}
