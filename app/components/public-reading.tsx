import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRightIcon, ArrowRightIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import { T, useLocale, LocaleLink } from "./locale";

export function useLabel() {
  const { locale } = useLocale();
  return (en: string, es: string) => (locale === "es" ? es : en);
}

export function TextLink({
  to,
  children,
  external = false,
}: {
  to: string;
  children: ReactNode;
  external?: boolean;
}) {
  const Mark = external ? ArrowUpRightIcon : ArrowRightIcon;
  return (
    <LocaleLink className="read-link" to={to}>
      <span>{children}</span>
      <Mark aria-hidden size={20} />
    </LocaleLink>
  );
}

export function CarePoints({ items }: { items: readonly string[] }) {
  return (
    <ul className="read-points care-points" role="list">
      {items.map((item, index) => (
        <li key={index}>
          <CheckIcon aria-hidden weight="bold" />
          <span><T>{item}</T></span>
        </li>
      ))}
    </ul>
  );
}

export function SectionIntro({
  eyebrow,
  title,
  id,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  id?: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="read-intro">
      {eyebrow && (
        <p className="read-label">
          <T>{eyebrow}</T>
        </p>
      )}
      <h2 id={id}>
        <T>{title}</T>
      </h2>
      {description && (
        <p className="read-lead">
          <T>{description}</T>
        </p>
      )}
      {children}
    </header>
  );
}

export type Answer = { q: string; a: string };
export function Answers({
  answers,
  id,
  children,
}: {
  answers: readonly Answer[];
  id: string;
  children?: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const label = useLabel();
  useEffect(() => setReady(true), []);
  useEffect(() => {
    sync();
  }, [answers]);
  function sync() {
    setExpanded(!list.current?.querySelector("details:not([open])"));
  }
  function toggle() {
    list.current?.querySelectorAll("details").forEach((d) => (d.open = !expanded));
    sync();
  }
  return (
    <div className="read-answers">
      {answers.length > 1 && (
        <button type="button" hidden={!ready} className="read-all" aria-controls={id} onClick={toggle}>
          {expanded
            ? label("Close all answers", "Cerrar todas las respuestas")
            : label("Show all answers", "Mostrar todas las respuestas")}
        </button>
      )}
      <div id={id} ref={list}>
        {answers.map((item) => (
          <details key={item.q} onToggle={sync}>
            <summary>
              <span>
                <T>{item.q}</T>
              </span>
              <PlusIcon size={23} aria-hidden />
            </summary>
            <p>
              <T>{item.a}</T>
            </p>
          </details>
        ))}
      </div>
      {children}
    </div>
  );
}
