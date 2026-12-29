import { galleries } from "../../data/utility-pages";
import { ResidenceCertification } from "../residence-certification";
import { FacilityGallery } from "../facility-gallery";
import { T } from "../locale";
import { PageHero } from "../page-hero";
import { usePageData, usePageDocument, usePageText } from "../page-copy";
import { TextLink } from "../public-reading";
import { Container } from "../ui/container";

export function Gallery({ location }: { location: keyof typeof galleries }) {
  const doc = usePageDocument()!;
  const photos = usePageData(galleries[location].photos);
  const copy = usePageText();
  const lodging = location === "lodging";
  return (
    <main id="main-content" className="photo-story">
      <PageHero eyebrow={doc.eyebrow} title={doc.title} intro={doc.summary} />
      <Container>
        {lodging && <ResidenceCertification />}
        <FacilityGallery
          key={location}
          id={location + "-full-gallery"}
          photos={photos}
          label={doc.title}
        />
        <div className="place-links">
          <TextLink to={lodging ? "/gallery/office" : "/gallery/lodging"}>
            <T>{lodging ? "Explore the Oldsmar facility" : "Explore Safety Harbor lodging"}</T>
          </TextLink>
          <TextLink to="/speak-with-admissions">
            <T>{copy("Speak with admissions")}</T>
          </TextLink>
        </div>
        {lodging && (
          <section id="park" className="nearby-park" aria-labelledby="park-heading">
            <h2 id="park-heading"><T>{copy(galleries.lodging.park.title)}</T></h2>
            <p><T>{copy(galleries.lodging.park.description)}</T></p>
          </section>
        )}
      </Container>
    </main>
  );
}
