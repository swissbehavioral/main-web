import { T, useTranslate } from "./locale";
import type { LegalDoc } from "../data/legal";
import { Container } from "./ui/container";

export function LegalDocument({
  doc,
  showIndex = true,
  headingLevel: Heading = "h2",
}: {
  doc: LegalDoc;
  showIndex?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const t = useTranslate();
  return (
    <Container className="policy-reading">
      {showIndex && (
        <nav className="topic-guide" aria-label={t("On this page")}>
          <Heading>
            <T>On this page</T>
          </Heading>
          <ul role="list">
            {doc.sections.map((section) => (
              <li key={section.id}>
                <a href={"#" + section.id}>
                  <T>{section.heading}</T>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="policy-copy">
        <p className="read-note">
          <T>{"Last updated: "}</T>
          <T>{doc.updated}</T>
        </p>
        {doc.sections.map((section) => (
          <section key={section.id} id={section.id}>
            <Heading>
              <T>{section.heading}</T>
            </Heading>
            {section.blocks.map((block, index) => (
              <div key={index}>
                {block.p && (
                  <p>
                    <T>{block.p}</T>
                  </p>
                )}
                {block.list && (
                  <ul className="read-points">
                    {block.list.map((item, i) => (
                      <li key={i}>
                        <T>{item}</T>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
    </Container>
  );
}
