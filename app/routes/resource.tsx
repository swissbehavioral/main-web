import { LocaleLink as Link } from "../components/locale";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate } from "../components/locale";
import { useLocale } from "../components/locale";
import { localizedMeta } from "../lib/locale";
import { safeArticleUrl } from "../lib/article-links";
import { contentMeta } from "../lib/content-meta";
import { ArticleText } from "../components/article-text";
import { data } from "react-router";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { TextLink } from "../components/public-reading";
import { Container } from "../components/ui/container";
import type { Block, ResourcePost } from "../data/resources";
import { getPublishedContent, listPublishedPosts } from "../lib/content.server";
import { toResourcePost } from "../lib/resource-adapter";
import { safeJsonLd } from "../lib/content.types";
import { site } from "../data/site";
import type { Route } from "./+types/resource";
/** Article page (`Exhibit A #14). */
export async function loader({ params }: Route.LoaderArgs) {
  const doc = await getPublishedContent(`/resources/${params.slug}`);
  if (!doc || doc.kind !== "post") throw data("Article not found", { status: 404 });
  const post = toResourcePost(doc);
  const related = (await listPublishedPosts())
    .filter((p) => p.id !== doc.id)
    .slice(0, 2)
    .map(toResourcePost);
  return {
    post,
    related,
    doc,
    jsonLd: safeJsonLd({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.description,
      datePublished: post.publishedAt,
      articleSection: post.tag,
      author: { "@type": "Person", name: doc.author },
      url: `https://www.swissbehavioralhealth.com${doc.path}`,
      mainEntityOfPage: `https://www.swissbehavioralhealth.com${doc.path}`,
      publisher: { "@type": "Organization", name: site.name },
    }),
  };
}
export function meta({ loaderData, matches }: Route.MetaArgs) {
  const post = loaderData?.post;
  if (!post) return [{ title: `Resources | ${site.name}` }];
  return localizedMeta(
    [
      ...contentMeta(loaderData.doc),
      { name: "author", content: loaderData.doc.author },
      ...(loaderData.doc.publishedAt
        ? [{ property: "article:published_time", content: loaderData.doc.publishedAt }]
        : []),
    ],
    matches,
  );
}
function BlockView({ block, index }: { block: Block; index: number }) {
  switch (block.type) {
    case "h":
      return (
        <h2 id={"article-section-" + index}>
          <ArticleText text={block.text} />
        </h2>
      );
    case "p":
      return (
        <p>
          <ArticleText text={block.text} />
        </p>
      );
    case "list":
      return (
        <ul className="read-points">
          {block.items.map((item, i) => (
            <li key={i}>
              <ArticleText text={item} />
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote>
          “<ArticleText text={block.text} />”
        </blockquote>
      );
    case "note":
      return (
        <p className="read-note">
          <ArticleText text={block.text} />
        </p>
      );
  }
}
export default function ResourceArticle({ loaderData }: Route.ComponentProps) {
  const t = useTranslate(),
    { locale } = useLocale();
  const post: ResourcePost = loaderData.post;
  const { related, doc } = loaderData;
  const sections = post.body.flatMap((block, i) =>
    block.type === "h" ? [{ text: block.text, index: i }] : [],
  );
  return (
    <main id="main-content">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: loaderData.jsonLd }} />
      <article className="story">
        <Container>
          <nav className="portrait-breadcrumb" aria-label={t("Breadcrumb")}>
            <Link to="/">
              <T>Home</T>
            </Link>
            <span aria-hidden>/</span>
            <Link to="/resources">
              <T>Resources</T>
            </Link>
            <span aria-hidden>/</span>
            <span aria-current="page">
              <T>{post.tag}</T>
            </span>
          </nav>
          <header className="story-opening">
            <p className="article-meta">
              <strong>
                <T>{post.tag}</T>
              </strong>
              <span>
                {post.readingMinutes}
                <T>{" min read ·"}</T>{" "}
                <time dateTime={post.publishedAt}>
                  {new Date(post.publishedAt).toLocaleDateString(locale === "es" ? "es-US" : "en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    timeZone: "UTC",
                  })}
                </time>
              </span>
            </p>
            <h1>
              <T>{post.title}</T>
            </h1>
            <p className="read-lead">
              <T>{post.description}</T>
            </p>
            {(doc.author || doc.reviewer) && (
              <p className="story-author">
                {doc.author && (
                  <>
                    <T>{"By "}</T>
                    <T>{doc.author}</T>
                  </>
                )}
                {doc.reviewer && (
                  <>
                    <T>{" · Reviewed by "}</T>
                    <T>{doc.reviewer}</T>
                  </>
                )}
              </p>
            )}
          </header>
          <div className="story-content">
            {sections.length > 1 && (
              <nav className="topic-guide" aria-label={t("On this page")}>
                <h2>
                  <T>On this page</T>
                </h2>
                <ul role="list">
                  {sections.map(({ index, text }) => (
                    <li key={index}>
                      <a href={"#article-section-" + index}>
                        <T>{text}</T>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <div className="story-text">
              {post.body.map((block, i) => (
                <BlockView key={i} index={i} block={block} />
              ))}
              {doc.sources.trim() && (
                <section className="story-sources">
                  <h2>
                    <T>Sources &amp; further reading</T>
                  </h2>
                  <ul className="read-points">
                    {doc.sources
                      .split("\n")
                      .filter(Boolean)
                      .map((source, index) => {
                        const href = safeArticleUrl(source.trim());
                        return (
                          <li key={index}>
                            {href ? (
                              <a className="article-inline-link" href={href} rel="noopener noreferrer">
                                <T>{source}</T>
                              </a>
                            ) : (
                              <ArticleText text={source} />
                            )}
                          </li>
                        );
                      })}
                  </ul>
                </section>
              )}
              <p className="read-note">
                <T>
                  This article is general education, not medical advice, and does not create a provider
                  relationship. If you are in crisis, contact 911 or your local emergency service.
                </T>
              </p>
              <TextLink to="/resources">
                <T>All resources</T>
              </TextLink>
            </div>
          </div>
        </Container>
      </article>
      {related.length > 0 && (
        <section className="more-articles">
          <Container>
            <h2>
              <T>Keep reading</T>
            </h2>
            <ul role="list">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link to={"/resources/" + item.slug}>
                    <span className="article-meta">
                      <strong>
                        <T>{item.tag}</T>
                      </strong>
                      <ArrowUpRightIcon size={21} aria-hidden />
                    </span>
                    <h3>
                      <T>{item.title}</T>
                    </h3>
                    <p>
                      <T>{item.description}</T>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </main>
  );
}
