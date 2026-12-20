import { careStatus } from "../data/care";
import { HeroSlideshow } from "./hero-slideshow";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate } from "./locale";
import { usePageDocument, usePageText } from "./page-copy";
import type { ContentDocument } from "../lib/content.types";
import { IconArrowRight } from "./icons";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";
export function Hero({ content }: {
    content?: ContentDocument;
} = {}) {
    const translate = useTranslate();
    const page = usePageDocument();
    const copy = usePageText();
    content = page ?? content;
    const title = content?.title ?? "Small by design. Personal by nature.";
    const split = title.match(/^(.+?[.!?])\s+([\s\S]+)$/);
    return (<section className="brand-hero" aria-labelledby="hero-heading">
      <Container className="hero-layout">
        <div className="hero-copy">
          <p className="brand-eyebrow">
            <span />
            <T>{content?.eyebrow ?? "Behavioral health · Tampa Bay, Florida"}</T>
          </p>
          <h1 id="hero-heading">
            <T>{split ? (<>
                <span className="hero-title-line"><T>{split[1]}</T></span>
                <span className="hero-title-line hero-title-accent"><T>{split[2]}</T></span>
              </>) : (<span><T>{title}</T></span>)}</T>
          </h1>
          <p className="hero-description">
            <T>{content
            ? content.summary
            : "Individualized treatment. Meaningful connection. A smaller setting with the space to focus on you."}</T>
          </p>
          <p className="hero-detail"><T>{copy(careStatus.locations)}</T></p>
          <div className="hero-actions">
            <ButtonLink to="/speak-with-admissions" size="lg"><T>{"Speak With Admissions"}</T><IconArrowRight className="h-4 w-4"/>
            </ButtonLink>
            <ButtonLink to="/verify-insurance" variant="outline-dark" size="lg"><T>{"Verify Insurance"}</T></ButtonLink>
          </div>
        </div>
        <aside className="hero-visual" aria-label={translate("Office photographs")}><HeroSlideshow /></aside>
      </Container>

    </section>);
}
