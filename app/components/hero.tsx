import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { hero } from "../data/site";
import { FounderFilm } from "./founder-film";
import { T } from "./locale";
import { usePageDocument } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

export function AdmissionsActions() {
  return (
    <div className="home-actions">
      <ButtonLink to={hero.primaryCta.to} size="lg">
        <T>{hero.primaryCta.label}</T>
        <ArrowRightIcon size={18} aria-hidden />
      </ButtonLink>
      <ButtonLink to={hero.secondaryCta.to} variant="outline-dark" size="lg">
        <T>{hero.secondaryCta.label}</T>
      </ButtonLink>
    </div>
  );
}

export function Hero() {
  const page = usePageDocument();
  const title = page?.title ?? hero.title;
  const split = title.match(/^(.+?[.!?])\s+([\s\S]+)$/);
  return (
    <section className="opening" aria-labelledby="hero-heading">
      <Container>
        <div className="opening-copy">
          <p className="home-label">
            <T>{page?.eyebrow ?? hero.eyebrow}</T>
          </p>
          <h1 id="hero-heading">
            {split ? (
              <>
                <T>{split[1]}</T>{" "}
                <span>
                  <T>{split[2]}</T>
                </span>
              </>
            ) : (
              <T>{title}</T>
            )}
          </h1>
          <p className="opening-summary">
            <T>{page?.summary ?? hero.body}</T>
          </p>
        </div>
        <AdmissionsActions />
        <FounderFilm />
      </Container>
    </section>
  );
}
