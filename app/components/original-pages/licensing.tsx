import { MapPinAreaIcon } from "@phosphor-icons/react/ssr";
import { T } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { PageHero } from "../page-hero";
import { Container } from "../ui/container";
import { dcfDirectory, dcfLicense, licensing as base } from "../../data/licensing";

export default function LicensingPage() {
  const copy = usePageText();
  const licensing = usePageData(base);
  return (
    <main id="main-content">
      <PageHero eyebrow={licensing.eyebrow} title={licensing.heading} intro={licensing.intro} />
      <section className="credentials" aria-labelledby="licensing-status">
        <Container>
          <h2 id="licensing-status">
            <T>{copy("Current status")}</T>
          </h2>
          <ul role="list">
            {licensing.items.map((item) => (
              <li key={item.authority}>
                <div>
                  <h3>
                    <T>{item.authority}</T>
                  </h3>
                  <p className="license-status">
                    <T>{item.statusLabel}</T>
                  </p>
                </div>
                <div>
                  <p className="license-scope">
                    <T>{item.scope}</T>
                  </p>
                  {item.dcfRecord && (
                    <a className="read-link" href={dcfDirectory} target="_blank" rel="noreferrer">
                      <T>Verify Florida DCF license</T> {dcfLicense} <span aria-hidden>↗</span>
                    </a>
                  )}
                  <p>
                    <T>{item.note}</T>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <aside className="licensed-places">
        <Container className="read-pair">
          <div>
            <p className="read-label">
              <T>{licensing.facility.heading}</T>
            </p>
            <p>
              <T>{licensing.facility.body}</T>
            </p>
          </div>
          <p>
            <MapPinAreaIcon size={30} weight="duotone" aria-hidden />
            <T>{licensing.facility.address}</T>
          </p>
        </Container>
      </aside>
    </main>
  );
}
