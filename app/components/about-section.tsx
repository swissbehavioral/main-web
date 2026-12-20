import { T, useTranslate } from "./locale";
import { usePageData, usePageText } from "./page-copy";
import { about as supplied } from "../data/site";
import { TextLink } from "./public-reading";
import { Container } from "./ui/container";

export function AboutSection({ withHeading = true }: { withHeading?: boolean }) {
  const about = usePageData(supplied),
    t = useTranslate(),
    copy = usePageText();
  const heading = t(about.heading);
  const parts = heading.match(/^(\d{1,3}\.?)\s+(.+)$/);
  return (
    <section id="about" className="our-scale" aria-label={t(about.eyebrow)}>
      <Container className="read-pair">
        <div className="scale-opening">
          {withHeading && (
            <>
              <p className="read-label">
                <T>{about.eyebrow}</T>
              </p>
              <h2 id="about-heading">
                {parts ? (
                  <>
                    <span>{parts[1]}</span> <em>{parts[2]}</em>
                  </>
                ) : (
                  heading
                )}
              </h2>
            </>
          )}
          <blockquote>
            <T>{copy("“")}</T>
            <T>{about.quote}</T>
            <T>{copy("”")}</T>
          </blockquote>
        </div>
        <div className="scale-copy">
          <p>
            <T>{about.intro}</T>
          </p>
          <p>
            <T>{about.body}</T>
          </p>
          <ul className="read-points">
            {about.benefits.map((benefit, i) => (
              <li key={i}>
                <T>{benefit}</T>
              </li>
            ))}
          </ul>
          {withHeading && (
            <TextLink to="/about">
              <T>{copy("More about Swiss Behavioral Health")}</T>
            </TextLink>
          )}
        </div>
      </Container>
    </section>
  );
}
