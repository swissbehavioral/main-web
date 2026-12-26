import { ArrowRightIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { detox } from "../data/care";
import { type CareTopic, categoryForTopic, guideIndex, relatedTopics, topicPath } from "../data/care-topics";
import { AvailabilityNote, SubstanceGuideIndex } from "./care-experience";
import { LocaleLink, T } from "./locale";
import { usePageData } from "./page-copy";
import { PageHero } from "./page-hero";
import { CareSymbol } from "./care-symbol";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

/** Subject guides use the same fixed heading and paragraph slots in preview and public views. */
export function CareTopicPage({ topic }: { topic: CareTopic }) {
  const sections = usePageData(topic.sections);
  const parent = categoryForTopic(topic);
  const others = relatedTopics(topic);
  return (
    <main id="main-content" className="care-topic">
      <PageHero
        id="care-topic-title"
        title={topic.title}
        eyebrow={parent?.title ?? "What We Treat"}
        intro={topic.summary}
        parent={{ label: "What We Treat", to: "/what-we-treat" }}
        categoryPath={parent?.to}
      />
      <Container>
        <div className="topic-guide-layout">
          <article aria-labelledby="care-topic-title">
            {sections.map(([heading, text], index) => (
              <section className="guide-passage" key={index}>
                <CareSymbol topic={topic.key} index={index} />
                <h2><T>{heading}</T></h2>
                <p><T>{text}</T></p>
              </section>
            ))}
            <ButtonLink to="/speak-with-admissions" size="md">
              <T>Speak With Admissions</T>
              <ArrowRightIcon size={18} aria-hidden />
            </ButtonLink>
          </article>
          <nav aria-labelledby="related-care-title">
            <h2 id="related-care-title"><T>Related care</T></h2>
            {others.map(item => (
              <LocaleLink key={item.key} to={topicPath(item)}>
                <T>{item.title}</T><ArrowUpRightIcon size={18} aria-hidden />
              </LocaleLink>
            ))}
            {topic.area === "substance-use" && (
              <LocaleLink to={topic.key === "drugs" ? "#substance-guides" : guideIndex.to}>
                <T>{guideIndex.label}</T><ArrowUpRightIcon size={18} aria-hidden />
              </LocaleLink>
            )}
            {topic.area === "substance-use" && (
              <LocaleLink to={detox.path}>
                <T>{detox.label}</T><ArrowUpRightIcon size={18} aria-hidden />
              </LocaleLink>
            )}
            <LocaleLink to="/treatment">
              <T>Levels of Care</T><ArrowUpRightIcon size={18} aria-hidden />
            </LocaleLink>
          </nav>
        </div>
        {topic.key === "drugs" && <SubstanceGuideIndex />}
        <AvailabilityNote />
      </Container>
    </main>
  );
}
