import { MapPinAreaIcon } from "@phosphor-icons/react/ssr";
import { LocaleLink, T } from "../locale";
import { usePageData, usePageText } from "../page-copy";
import { PageHero } from "../page-hero";
import { Container } from "../ui/container";
import { dcfDirectory, dcfLicense, farrDirectory, licensing as base } from "../../data/licensing";
import { galleries } from "../../data/utility-pages";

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
            <li id="farr">
              <div>
                <h3><T>{licensing.residence.authority}</T></h3>
                <p className="license-status"><T>{licensing.residence.certification}</T></p>
              </div>
              <div>
                <p className="license-scope">
                  <LocaleLink to="/gallery/lodging"><T>{galleries.lodging.title}</T></LocaleLink>
                </p>
                <a className="read-link" href={farrDirectory} target="_blank" rel="noreferrer">
                  <T>Verify FARR certification</T> <span aria-hidden>↗</span>
                </a>
                <p><T>{licensing.residence.description}</T></p>
              </div>
            </li>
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
