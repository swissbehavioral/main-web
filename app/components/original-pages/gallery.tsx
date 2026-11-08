import { galleries } from "../../data/utility-pages";
import { FacilityGallery } from "../facility-gallery";
import { LodgingVideo } from "../lodging-video";
import { T, LocaleLink as Link } from "../locale";
import { usePageData, usePageDocument, usePageText } from "../page-copy";
import { Container } from "../ui/container";

export function Gallery({ location }: { location: keyof typeof galleries }) {
  const doc = usePageDocument()!;
  const photos = usePageData(galleries[location].photos);
  const copy = usePageText();
  return (
    <main id="main-content" className="facility-gallery-page">
      <Container>
        <Link to="/" className="verification-back">← <T>Home</T></Link>
        <p className="brand-eyebrow"><T>{doc.eyebrow}</T></p>
        <h1><T>{doc.title}</T></h1>
        <p><T>{doc.summary}</T></p>
        <FacilityGallery id={location + "-full-gallery"} photos={photos} label={doc.title} portrait={location === "lodging"} />
        {location === "lodging" && <LodgingVideo />}
        <Link className="facility-preview-link" to="/speak-with-admissions"><T>{copy("Speak with admissions")}</T> ↗</Link>
      </Container>
    </main>
  );
}
