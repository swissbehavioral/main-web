import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { detox, treatmentAreas } from "../data/care";
import { type CareTopic, guideIndex, relatedTopics, topicPath } from "../data/care-topics";
import { AvailabilityNote, SubstanceGuideIndex } from "./care-experience";
import { LocaleLink, T } from "./locale";
import { usePageData } from "./page-copy";
import { PageHero } from "./page-hero";
import { TextLink } from "./public-reading";
import { Container } from "./ui/container";

/** Subject guides use the same fixed heading and paragraph slots in preview and public views. */
export function CareTopicPage({ topic }: { topic: CareTopic }) {
  const sections = usePageData(topic.sections);
  const parent = treatmentAreas.find(area => area.slug === topic.area)!;
  const others = relatedTopics(topic);
  return (
    <main id="main-content" className="care-topic">
      <PageHero
        id="care-topic-title"
        title={topic.title}
        eyebrow={parent.title}
        intro={topic.summary}
        parent={{ label: "What We Treat", to: "/what-we-treat" }}
        categoryPath={"/what-we-treat/" + parent.slug}
      />
      <Container>
        <div className="topic-guide-layout">
          <article aria-labelledby="care-topic-title">
            {sections.map(([heading, text], index) => (
              <section key={index}>
                <h2><T>{heading}</T></h2>
                <p><T>{text}</T></p>
              </section>
            ))}
            <TextLink to="/speak-with-admissions"><T>Speak With Admissions</T></TextLink>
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
