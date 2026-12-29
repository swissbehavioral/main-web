import {
  ArrowDownIcon,
  CaretDownIcon,
  ChatsCircleIcon,
  FirstAidKitIcon,
  FlowerLotusIcon,
  ListBulletsIcon,
  SquaresFourIcon,
  StethoscopeIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import { useSearchParams } from "react-router";
import { directoryParams, directorySearch } from "../../lib/team-directory";
import { LocaleLink, T, useTranslate } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { PageHero } from "../page-hero";
import { Container } from "../ui/container";
import { People } from "../leadership-section";
import { clinicalTeam, team as supplied } from "../../data/team";

const disciplineIcons = [StethoscopeIcon, ChatsCircleIcon, UsersThreeIcon, FirstAidKitIcon, FlowerLotusIcon];
const views = [
  { id: "portraits", label: "Portraits", Icon: SquaresFourIcon },
  { id: "list", label: "List", Icon: ListBulletsIcon },
] as const;

function TeamDirectory({ team }: { team: typeof supplied }) {
  const t = useTranslate();
  const copy = usePageText();
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "list" ? "list" : "portraits";
  const groups = [
    {
      id: "clinical",
      label: t(copy("Clinical & medical staff")),
      members: team.members.slice(0, clinicalTeam.length),
    },
    {
      id: "organization",
      label: t(team.organizationHeading),
      members: team.members.slice(clinicalTeam.length),
    },
  ];
  const options = [{ id: "all", label: t("All team members"), members: team.members }, ...groups].map(
    ({ id, label, members }) => ({ id, label, count: members.filter((member) => member.verified).length }),
  );
  const current = options.find((option) => option.id === params.get("group")) ?? options[0];
  const filter = current.id;
  const search = directorySearch(params);

  function update(group: string, layout: string) {
    if (group === filter && layout === view) return;
    // Desktop controls can stay pinned while the first row has scrolled away.
    const results = document.getElementById("team-results");
    const index = document.querySelector(".directory-index");
    if (results && index && results.getBoundingClientRect().top < index.getBoundingClientRect().top) {
      results.scrollIntoView({ behavior: "instant", block: "start" });
    }
    setParams(directoryParams(group, layout, params), { replace: true, preventScrollReset: true });
  }

  return (
    <section className="directory" aria-labelledby="team-directory-heading">
      <Container>
        <div className="directory-index">
          <h2 id="team-directory-heading">
            <T>{copy("Meet your care team")}</T>
          </h2>
          {filter !== "all" && (
            <noscript>
              <LocaleLink to="/team" className="read-link">
                <T>All team members</T>
              </LocaleLink>
            </noscript>
          )}
          <div className="directory-filters" role="group" aria-label={t("Filter by team")}>
            {options.map(({ id, label, count }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                aria-controls="team-results"
                onClick={() => update(id, view)}
              >
                <span>{label}</span>
                <span>{count}</span>
              </button>
            ))}
          </div>
          <div className="directory-select">
            <span aria-hidden>
              {current.label}&nbsp;({current.count})
            </span>
            <select
              value={filter}
              aria-label={t("Filter by team")}
              aria-controls="team-results"
              onChange={(event) => update(event.currentTarget.value, view)}
            >
              {options.map(({ id, label, count }) => (
                <option key={id} value={id}>
                  {label} ({count})
                </option>
              ))}
            </select>
            <CaretDownIcon aria-hidden size={18} />
          </div>
          <div className="directory-views" role="group" aria-label={t("Directory view")}>
            {views.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                aria-label={t(label)}
                aria-controls="team-results"
                onClick={() => update(filter, id)}
              >
                <Icon size={20} weight={view === id ? "fill" : "regular"} aria-hidden />
                <span>
                  <T>{label}</T>
                </span>
              </button>
            ))}
          </div>
          <a className="directory-jump" href="#care-roles">
            <T>Explore care roles</T>
            <ArrowDownIcon size={18} aria-hidden />
          </a>
          <span className="sr-only" role="status">
            {current.label} ({current.count})
          </span>
        </div>
        <div id="team-results" data-group={filter} data-view={view}>
          {groups.map(({ id, label, members }) => (
            <section key={id} aria-label={label} hidden={filter !== "all" && filter !== id}>
              <h3 className="directory-group-heading">{label}</h3>
              <People members={members} directory={{ anchor: "team-" + id, search }} />
            </section>
          ))}
        </div>
      </Container>
    </section>
  );
}

export default function TeamPage() {
  const team = usePageData(supplied);
  const copy = usePageText();
  return (
    <main id="main-content" className="team-page">
      <PageHero id="team-title" eyebrow={team.eyebrow} title={team.heading} intro={team.intro} />
      <TeamDirectory team={team} />
      <section id="care-roles" aria-labelledby="care-roles-title">
        <Container>
          <header>
            <h2 id="care-roles-title">
              <T>{copy("How our care team is structured")}</T>
            </h2>
            <p>
              <T>{team.pendingNotice}</T>
            </p>
          </header>
          <dl>
            {team.disciplines.map((discipline, index) => {
              const Icon = disciplineIcons[index];
              return (
                <div key={index}>
                  <dt>
                    {Icon && <Icon aria-hidden size={32} weight="duotone" />}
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
