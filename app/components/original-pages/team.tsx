import { T, useTranslate } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { PageHero } from "../page-hero";
import { Container } from "../ui/container";
import { SectionIntro } from "../public-reading";
import { People } from "../leadership-section";
import { team as supplied } from "../../data/team";

export default function TeamPage() {
  const team = usePageData(supplied),
    t = useTranslate(),
    copy = usePageText();
  return (
    <main id="main-content">
      <PageHero eyebrow={team.eyebrow} title={t(team.heading)} intro={team.intro} />
      <section className="people-story directory" aria-labelledby="team-directory-heading">
        <Container>
          <SectionIntro
            id="team-directory-heading"
            eyebrow={copy("Clinical & medical staff")}
            title={copy("Meet your care team")}
            description={team.pendingNotice}
          />
          <People members={team.members} directory />
        </Container>
      </section>
      <section className="team-practice">
        <Container className="read-pair">
          <h2>
            <T>{copy("How our care team is structured")}</T>
          </h2>
          <dl>
            {team.disciplines.map((discipline) => (
              <div key={discipline.title}>
                <dt>
                  <T>{discipline.title}</T>
                </dt>
                <dd>
                  <T>{discipline.body}</T>
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>
    </main>
  );
}
