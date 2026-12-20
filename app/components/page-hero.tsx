import { type ReactNode } from "react";
import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import { LocaleLink as Link, T, useTranslate } from "./locale";
import { usePageHeading } from "./page-copy";
import { Container } from "./ui/container";

export function PageHero({
  eyebrow,
  title,
  intro,
  children,
  id,
  parent,
  categoryPath,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  showBrandMark?: boolean;
  id?: string;
  parent?: { label: string; to: string };
  categoryPath?: string;
  children?: ReactNode;
}) {
  const t = useTranslate(),
    edits = usePageHeading();
  const current = t(edits.eyebrow ?? eyebrow);
  const heading = t(edits.title ?? title);
  const lead = edits.intro ?? intro;
  const phrase = heading.match(/^(.{5,40}?,)\s+(.{5,50})$/);
  return (
    <section className="page-opening" aria-labelledby={id}>
      <Container>
        <nav aria-label={t("Breadcrumb")}>
          <Link to="/">
            <T>Home</T>
          </Link>
          <CaretRightIcon aria-hidden size={16} />
          {parent && (
            <Link to={parent.to}>{parent.to === "/what-we-treat" && !categoryPath ? current : t(parent.label)}</Link>
          )}
          {categoryPath && (
            <>
              <CaretRightIcon aria-hidden size={16} />
              <Link to={categoryPath}>{current}</Link>
            </>
          )}
          {parent && parent.to !== "/what-we-treat" && <CaretRightIcon aria-hidden size={16} />}
          {parent?.to !== "/what-we-treat" && <span aria-current="page">{current}</span>}
        </nav>
        <div>
          <h1 id={id}>
            {phrase ? (
              <>
                {phrase[1]} <em>{phrase[2]}</em>
              </>
            ) : (
              heading
            )}
          </h1>
          {lead && (
            <p>
              <T>{lead}</T>
            </p>
          )}
        </div>
        {children}
      </Container>
    </section>
  );
}
