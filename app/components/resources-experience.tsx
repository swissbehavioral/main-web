import { useState } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { LocaleLink as Link, T, useTranslate } from "./locale";
import { PageHero } from "./page-hero";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";
import { PageCopyProvider, usePageText } from "./page-copy";
import { SectionIntro, TextLink, useLabel } from "./public-reading";
import type { ContentDocument } from "../lib/content.types";
import type { ResourcePost } from "../data/resources";

type Props = { doc: ContentDocument; posts: ResourcePost[] };
export function ResourcesExperience(props: Props) {
  return (
    <PageCopyProvider doc={props.doc}>
      <ResourcesBody {...props} />
    </PageCopyProvider>
  );
}

function ResourcesBody({ doc, posts }: Props) {
  const t = useTranslate(),
    copy = usePageText(),
    label = useLabel();
  const [topic, setTopic] = useState<string | null>(null);
  const tags = Array.from(new Set(posts.map((post) => post.tag)));
  const available = topic && tags.some((tag) => tag === topic) ? topic : null;
  const filtered = available ? posts.filter((p) => p.tag === available) : posts;
  return (
    <main id="main-content">
      <PageHero eyebrow={doc.eyebrow} title={doc.title} intro={doc.summary} />
      <section className="publication-index" aria-label={t(doc.title)}>
        <Container>
          {tags.length > 1 && (
            <div
              className="level-filters"
              role="group"
              aria-label={label("Filter by topic", "Filtrar por tema")}
            >
              <button type="button" aria-pressed={!available} onClick={() => setTopic(null)}>
                {label("All articles", "Todos los artículos")}
              </button>
              {tags.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  aria-pressed={available === tag}
                  onClick={() => setTopic(tag)}
                >
                  <T>{tag}</T>
                </button>
              ))}
            </div>
          )}
          <p className="sr-only" role="status">
            {filtered.length}{" "}
            {filtered.length === 1 ? label("article", "artículo") : label("articles", "artículos")}
          </p>
          <ul className="reading-list" role="list">
            {filtered.map((post) => (
              <li key={post.slug}>
                <article>
                  <p className="article-meta">
                    <strong>
                      <T>{post.tag}</T>
                    </strong>
                    <span>
                      {post.readingMinutes}
                      <T>{" min read"}</T>
                    </span>
                  </p>
                  <div>
                    <h2>
                      <Link to={"/resources/" + post.slug}>
                        <T>{post.title}</T>
                      </Link>
                    </h2>
                    <p>
                      <T>{post.description}</T>
                    </p>
                  </div>
                  <span className="read-link" aria-hidden>
                    <T>Read article</T>
                    <ArrowRightIcon size={19} aria-hidden />
                  </span>
                </article>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <section className="reader-questions">
        <Container className="read-pair">
          <SectionIntro
            title={copy("Looking for something else?")}
            description={copy(
              "If you have a question that isn't covered here, our admissions team can help — no obligation, and the conversation is confidential.",
            )}
          />
          <div className="read-actions">
            <ButtonLink to="/contact">
              <T>Send a general inquiry</T>
            </ButtonLink>
            <TextLink to="/faq">
              <T>Read the FAQ</T>
            </TextLink>
          </div>
        </Container>
      </section>
    </main>
  );
}
