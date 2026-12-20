import type { ContentDocument } from "../lib/content.types";
import { careStatus } from "../data/care";
import { photos } from "../data/facility-photos";
import { ArrowRightIcon, MapPinIcon } from "@phosphor-icons/react/ssr";
import { FacilityImage } from "./facility-image";
import { T, useTranslate } from "./locale";
import { usePageDocument, usePageText } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

export function Hero({ content }: { content?: ContentDocument } = {}) {
  const page = usePageDocument() ?? content;
  const t = useTranslate(),
    copy = usePageText();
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
        <div className="opening-actions">
          <ButtonLink to="/speak-with-admissions" size="lg">
            <T>Speak With Admissions</T>
            <ArrowRightIcon size={19} aria-hidden />
          </ButtonLink>
          <ButtonLink to="/verify-insurance" variant="outline-dark" size="lg">
            <T>Verify Insurance</T>
          </ButtonLink>
        </div>
        <div className="opening-photos" role="group" aria-label={t("Office photographs")}>
          <FacilityImage
            className="image-main"
            photo={photos.circle}
            priority="high"
            sizes="(max-width:760px) 94vw, (min-width:2000px) 990px, 44vw"
          />
          <FacilityImage
            className="image-side"
            photo={photos.counseling}
            priority="low"
            sizes="(max-width:760px) 46vw, (min-width:2000px) 480px, 23vw"
          />
          <FacilityImage
            className="image-last"
            photo={photos.group}
            priority="low"
            sizes="(max-width:760px) 46vw, (min-width:2000px) 480px, 23vw"
          />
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
