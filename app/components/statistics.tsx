import { T, useTranslate } from "./locale";
import { usePageData } from "./page-copy";
import { statistics as supplied } from "../data/site";
import { Container } from "./ui/container";

export function Statistics() {
  const statistics = usePageData(supplied),
    t = useTranslate();
  return (
    <section className="practice-facts" aria-label={t(statistics.eyebrow)}>
      <Container>
        <h2>
          <T>{statistics.eyebrow}</T>
        </h2>
        <dl>
          {statistics.items.map((item, index) => (
            <div key={index}>
              <dt>
                <T>{item.label}</T>
              </dt>
              <dd>
                <T>{item.value}</T>
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
