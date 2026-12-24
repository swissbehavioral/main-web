import { statistics as supplied } from "../data/site";
import { T, useTranslate } from "./locale";
import { usePageData } from "./page-copy";
import { Container } from "./ui/container";

export function Statistics() {
  const statistics = usePageData(supplied);
  const t = useTranslate();
  return (
    <section className="practice-facts" id="highlights" aria-labelledby="highlights-heading">
      <Container>
        <h2 id="highlights-heading">
          <T>{statistics.eyebrow}</T>
        </h2>
        <dl>
          {statistics.items.map(({ label, value }, index) => {
            const title = t(value);
            const split = index === 0 && title.match(/^(\d+\.?)\s+(.+)$/);
            return (
              <div key={index}>
                <dt>
                  {split ? (
                    <>
                      <span>{split[1]}</span> {split[2]}
                    </>
                  ) : (
                    title
                  )}
                </dt>
                <dd>
                  <T>{label}</T>
                </dd>
              </div>
            );
          })}
        </dl>
      </Container>
    </section>
  );
}
