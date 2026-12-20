import type { ContentDocument } from "../lib/content.types";
import { careStatus } from "../data/care";
import { ArrowRightIcon, MapPinIcon } from "@phosphor-icons/react/ssr";
import { FounderFilm } from "./founder-film";
import { T } from "./locale";
import { usePageDocument, usePageText } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

export function Hero({ content }: { content?: ContentDocument } = {}) {
  const page = usePageDocument() ?? content;
  const copy = usePageText();
  const title = page?.title ?? "Small by design. Personal by nature.";
  const split = title.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  return (
    <section className="opening" aria-labelledby="hero-heading">
      <Container>
        <div className="opening-copy">
          <p className="read-label">
            <T>{page?.eyebrow ?? "Behavioral health · Tampa Bay, Florida"}</T>
          </p>
          <h1 id="hero-heading">
            {split ? (
              <>
                <T>{split[1]}</T>{" "}
                <em>
                  <T>{split[2]}</T>
                </em>
              </>
            ) : (
              <T>{title}</T>
            )}
          </h1>
          <p className="opening-summary">
            <T>
              {page?.summary ??
                "Individualized treatment. Meaningful connection. A smaller setting with the space to focus on you."}
            </T>
          </p>
        </div>
        <FounderFilm />
        <div className="opening-actions">
          <ButtonLink to="/speak-with-admissions" size="lg">
            <T>Speak With Admissions</T>
            <ArrowRightIcon size={19} aria-hidden />
          </ButtonLink>
          <ButtonLink to="/verify-insurance" variant="outline-dark" size="lg">
            <T>Verify Insurance</T>
          </ButtonLink>
        </div>
        <p className="opening-location">
          <MapPinIcon size={21} weight="duotone" aria-hidden />
          <span>
            <T>{copy(careStatus.locations)}</T>
          </span>
        </p>
      </Container>
    </section>
  );
}
