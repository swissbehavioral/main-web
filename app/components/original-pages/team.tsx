import {
  ChatsCircleIcon,
  FirstAidKitIcon,
  FlowerLotusIcon,
  StethoscopeIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import { T, useTranslate } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { PageHero } from "../page-hero";
import { Container } from "../ui/container";
import { SectionIntro } from "../public-reading";
import { People } from "../leadership-section";
import { clinicalTeam, team as supplied } from "../../data/team";

const disciplineIcons = [StethoscopeIcon, ChatsCircleIcon, UsersThreeIcon, FirstAidKitIcon, FlowerLotusIcon];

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
          <People members={team.members.slice(0, clinicalTeam.length)} directory />
          <h2 className="team-organization-heading" id="team-organization">
            <T>{team.organizationHeading}</T>
          </h2>
          <People members={team.members.slice(clinicalTeam.length)} directory />
        </Container>
      </section>
      <section className="team-practice">
        <Container className="read-pair">
          <h2>
            <T>{copy("How our care team is structured")}</T>
          </h2>
          <dl>
            {team.disciplines.map((discipline, index) => {
              const Icon = disciplineIcons[index];
              return (
                <div key={discipline.title}>
                  <dt>
                    {Icon && <Icon aria-hidden size={34} weight="duotone" />}
                    <T>{discipline.title}</T>
                  </dt>
                  <dd>
                    <T>{discipline.body}</T>
                  </dd>
                </div>
              );
            })}
          </dl>
        </Container>
      </section>
    </main>
  );
}
