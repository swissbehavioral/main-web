import { MapPinIcon } from "@phosphor-icons/react/ssr";
import { galleries } from "../../data/utility-pages";
import { ResidenceCertification } from "../residence-certification";
import { FacilityGallery } from "../facility-gallery";
import { T, useTranslate } from "../locale";
import { PageHero } from "../page-hero";
import { usePageData, usePageDocument, usePageText } from "../page-copy";
import { TextLink } from "../public-reading";
import { Container } from "../ui/container";

function PhilippePark() {
  const park = usePageData(galleries.lodging.park);
  const t = useTranslate();
  return (
    <section id="park" className="nearby-park" aria-labelledby="park-heading">
      <div className="park-copy">
        <h2 id="park-heading">
          <T>{park.title}</T>
        </h2>
        <p>
          <T>{park.description}</T>
        </p>
        <p>
          <T>{park.waterfront}</T>
        </p>
        <p>
          <T>{park.history}</T>
        </p>
        <div className="park-visit">
          <MapPinIcon size={23} aria-hidden />
          <div>
            <span>2525 Philippe Parkway, Safety Harbor, FL 34695</span>
            <TextLink to="https://pinellas.gov/parks/philippe-park/" external>
              <T>Park hours, map and visitor information</T>
            </TextLink>
          </div>
        </div>
      </div>
      <figure>
        <div className="park-views">
          <img
            src="/images/philippe-park/old-tampa-bay-800.webp"
            srcSet="/images/philippe-park/old-tampa-bay-480.webp 480w, /images/philippe-park/old-tampa-bay-800.webp 800w, /images/philippe-park/old-tampa-bay-1200.webp 1200w, /images/philippe-park/old-tampa-bay-1600.webp 1600w"
            sizes="(max-width: 900px) 80vw, min(41vw, 1280px)"
            width={800}
            height={600}
            loading="lazy"
            decoding="async"
            alt={t("Old Tampa Bay seen through the trees from the Tocobaga mound in Philippe Park")}
          />
          <img
            src="/images/philippe-park/shaded-steps-480.webp"
            srcSet="/images/philippe-park/shaded-steps-320.webp 320w, /images/philippe-park/shaded-steps-480.webp 480w, /images/philippe-park/shaded-steps-800.webp 800w"
            sizes="(max-width: 900px) 38vw, min(20vw, 640px)"
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            alt={t("Stone steps leading down through palms toward the water at Philippe Park")}
          />
        </div>
        <figcaption>
          <span>
            <a
              href="https://commons.wikimedia.org/wiki/File:Old_tampa_bay_01.jpg"
              title="Old tampa bay 01.jpg"
            >
              Old Tampa Bay
            </a>
            {" · "}Philipp Michel Reichold, 2005{" · "}
            <a href="https://creativecommons.org/licenses/by-sa/2.5/">CC BY-SA 2.5</a>
          </span>
          <span>
            <a
              href="https://commons.wikimedia.org/wiki/File:Safety_Harbor_Site_top-down_01.jpg"
              title="Safety Harbor Site top-down 01.jpg"
            >
              Safety Harbor Site
            </a>
            {" · "}Ebyabe, 2007{" · "}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>
          </span>
          <T>Both photos resized and converted to WebP.</T>
        </figcaption>
      </figure>
    </section>
  );
}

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
        <FacilityGallery key={location} id={location + "-full-gallery"} photos={photos} label={doc.title} />
        <div className="place-links">
          <TextLink to={lodging ? "/gallery/office" : "/gallery/lodging"}>
            <T>{lodging ? "Explore the Oldsmar facility" : "Explore Safety Harbor lodging"}</T>
          </TextLink>
          <TextLink to="/speak-with-admissions">
            <T>{copy("Speak with admissions")}</T>
          </TextLink>
        </div>
        {lodging && <PhilippePark />}
      </Container>
    </main>
  );
}
