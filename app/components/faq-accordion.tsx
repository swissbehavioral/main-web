import { useRef, useState } from "react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react/ssr";
import { T, useTranslate } from "./locale";
import { Answers, useLabel } from "./public-reading";
import type { FaqGroup } from "../data/faqs";

// Match Spanish words with or without accents. No visitor search leaves the page.
const normalize = (text: string) =>
  text.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();

export function FaqAccordion({ groups }: { groups: FaqGroup[] }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const t = useTranslate(),
    label = useLabel();
  const terms = normalize(query).split(/\s+/u).filter(Boolean);
  const relevant = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const words = normalize([t(group.title), t(item.q), t(item.a)].join(" "));
        return terms.every((term) => words.includes(term));
      }),
    }))
    .filter((group) => group.items.length);
  const count = relevant.reduce((n, group) => n + group.items.length, 0);
  const reset = () => {
    setQuery("");
    input.current?.focus();
  };
  return (
    <div className="questions-layout">
      <div className="questions-find">
        <label htmlFor="questions-search">{label("Search questions", "Buscar preguntas")}</label>
        <div role="search" className="find-field">
          <MagnifyingGlassIcon size={22} aria-hidden />
          <input
            id="questions-search"
            type="search"
            autoComplete="off"
            spellCheck={false}
            maxLength={90}
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            aria-controls="questions-results"
          />
          {query && (
            <button type="button" aria-label={label("Clear search", "Borrar búsqueda")} onClick={reset}>
              <XIcon size={20} aria-hidden />
            </button>
          )}
        </div>
        <p role="status" className="read-note">
          {terms.length > 0
            ? count
              ? count +
                " " +
                (count === 1 ? label("question", "pregunta") : label("questions", "preguntas"))
              : label(
                  "No questions match. Try another word.",
                  "No hay resultados. Pruebe con otra palabra.",
                )
            : null}
        </p>
        <nav className="topic-guide" aria-label={label("Question topics", "Temas de preguntas")}>
          <ul role="list">
            {relevant.map((group) => (
              <li key={group.id}>
                <a href={"#" + group.id}>
                  <T>{group.title}</T>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div id="questions-results">
        {relevant.map((group) => (
          <section key={group.id} id={group.id} aria-labelledby={group.id + "-heading"}>
            <h2 id={group.id + "-heading"}>
              <T>{group.title}</T>
            </h2>
            <Answers answers={group.items} id={group.id + "-answers"} />
          </section>
        ))}
        {count === 0 && (
          <button className="read-link" type="button" onClick={reset}>
            {label("Show all questions", "Mostrar todas las preguntas")}
          </button>
        )}
      </div>
    </div>
  );
}
