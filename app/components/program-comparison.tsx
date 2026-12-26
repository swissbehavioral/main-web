import { useState } from "react";
import { ArrowsLeftRightIcon, CalendarDotsIcon, CaretDownIcon, ChatsCircleIcon, HouseLineIcon } from "@phosphor-icons/react/ssr";
import { programLevels, type ProgramDetail } from "../data/programs";
import { usePageData, usePageText } from "./page-copy";
import { LocaleLink, T, useTranslate } from "./locale";
import { TextLink, useLabel } from "./public-reading";

const scheduleIcons = [CalendarDotsIcon, ChatsCircleIcon, HouseLineIcon];

export function WeekComparison({ program }: { program: ProgramDetail }) {
  const [compare, setCompare] = useState(false);
  const programs = usePageData(programLevels);
  const copy = usePageText();
  const t = useTranslate(),
    label = useLabel();
  const selected = programs.map((p) => (p.slug === program.slug ? program : p));
  const labels = program.typicalSchedule.map((s) => s.label);
  const affordance = label("Compare levels of care", "Comparar niveles de atención");
  return (
    <section className="week-view" aria-labelledby="week-title" id="week">
      <div className="week-bar">
        <h2 id="week-title">
          <T>{copy("Program structure")}</T>
        </h2>
        <nav aria-label={label("Program structure", "Estructura del programa")}>
          {selected.map((p) =>
            p.slug === program.slug ? (
              <span key={p.slug} aria-current="page">
                {p.code}
              </span>
            ) : (
              <LocaleLink
                key={p.slug}
                to={`/treatment/${p.slug}#week`}
                aria-label={p.code + " · " + t(p.name)}
              >
                {p.code}
              </LocaleLink>
            ),
          )}
        </nav>
        <button
          type="button"
          className="week-control"
          onClick={() => setCompare(!compare)}
          aria-expanded={compare}
          aria-controls="week-comparison"
        >
          <ArrowsLeftRightIcon size={20} aria-hidden />
          {compare ? label("Show only ", "Ver solo ") + program.code : affordance}
        </button>
      </div>
      <dl className="week-terms" hidden={compare}>
        {program.typicalSchedule.map((row, index) => {
          const Icon = scheduleIcons[index];
          return (
            <div key={row.label}>
              <dt>
                {Icon && <Icon aria-hidden size={32} weight="duotone" />}
                <T>{row.label}</T>
              </dt>
              <dd>
                <T>{row.value}</T>
              </dd>
            </div>
          );
        })}
      </dl>
      <div id="week-comparison" hidden={!compare}>
        <table role="table">
          <caption className="sr-only">{affordance}</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                <T>Levels of Care</T>
              </th>
              {labels.map((l) => (
                <th key={l} scope="col" role="columnheader">
                  <T>{l}</T>
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {selected.map((p) => (
              <tr role="row" key={p.slug} className={p.slug === program.slug ? "is-viewing" : undefined}>
                <th scope="row" role="rowheader">
                  {p.slug === program.slug ? (
                    p.code
                  ) : (
                    <LocaleLink to={`/treatment/${p.slug}#week`}>
                      {p.code}
                      <CaretDownIcon size={16} aria-hidden />
                    </LocaleLink>
                  )}
                </th>
                {p.typicalSchedule.map((row) => (
                  <td key={row.label} role="cell">
                    <span aria-hidden>
                      <T>{row.label}</T>
                    </span>
                    <T>{row.value}</T>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {program.slug === "php" && (
        <TextLink to="/treatment-experience#week"><T>See a sample PHP week</T></TextLink>
      )}
      <p className="read-note">
        <T>{program.scheduleNote}</T>
      </p>
    </section>
  );
}
