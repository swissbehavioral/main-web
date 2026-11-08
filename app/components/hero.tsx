import {CollaborationSignature} from "./care-experience";
import { HeroSlideshow } from "./hero-slideshow";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate } from "./locale";
import { usePageDocument } from "./page-copy";
import type { ContentDocument } from "../lib/content.types";
import { IconArrowRight } from "./icons";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";
export function Hero({ content }: {
    content?: ContentDocument;
} = {}) {
    const translate = useTranslate();
    const page = usePageDocument();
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
          <p className="hero-detail"><T>{"Personalized mental health and substance use care in Oldsmar, with separate supportive lodging in Safety Harbor for suitable participants."}</T></p>
          <div className="hero-actions">
            <ButtonLink to="/speak-with-admissions" size="lg"><T>{"Speak with admissions "}</T><IconArrowRight className="h-4 w-4"/>
            </ButtonLink>
            <ButtonLink to="/verify-insurance" variant="outline-dark" size="lg"><T>{"Verify insurance"}</T></ButtonLink>
          </div>
          <p className="hero-location"><T>{"Oldsmar & Safety Harbor "}</T><span aria-hidden><T>{" / "}</T></span><T>{" A personal approach to recovery"}</T></p>
        </div>
        <aside className="hero-visual" aria-label={translate("Office photographs")}><HeroSlideshow /></aside>
        <div className="hero-partnership"><CollaborationSignature /></div>
      </Container>

    </section>);
}
