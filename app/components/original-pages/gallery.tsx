import { galleries } from "../../data/utility-pages";
import { FacilityGallery } from "../facility-gallery";
import { LodgingVideo } from "../lodging-video";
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
        <FacilityGallery
          key={location}
          id={location + "-full-gallery"}
          photos={photos}
          label={doc.title}
        />
        <div className="place-links">
          <TextLink to={lodging ? "/gallery/office" : "/gallery/lodging"}>
            <T>{lodging ? "View facility gallery" : "View lodging gallery"}</T>
          </TextLink>
          <TextLink to="/speak-with-admissions">
            <T>{copy("Speak with admissions")}</T>
          </TextLink>
        </div>
        {lodging && <LodgingVideo />}
      </Container>
    </main>
  );
}
