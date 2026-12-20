import { useState } from "react";
import { ArrowRightIcon, ArrowLeftIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { officePhotos, lodgingPhotos } from "../data/facility-photos";
import { facility as supplied } from "../data/recovered-content";
import { LocaleLink, T } from "./locale";
import { usePageData } from "./page-copy";
import { SectionIntro, TextLink, useLabel } from "./public-reading";
import { Container } from "./ui/container";
import { FacilityImage } from "./facility-image";

// The office and lodging have separate albums. Switching places retains each photo.
export function FacilityExperience() {
  const facility = usePageData(supplied);
  const [lodging, setLodging] = useState(false);
  const [frames, setFrames] = useState([0, 0]);
  const i = Number(lodging);
  const album = lodging ? lodgingPhotos : officePhotos;
  const index = frames[i];
  const photo = album[index];
  const label = useLabel();
  const go = (by: number) =>
    setFrames((prev) => prev.map((n, a) => (i === a ? (n + by + album.length) % album.length : n)));
  return (
    <section className="places" aria-labelledby="facility-heading" id="settings">
      <Container>
        <div className="place-head">
          <SectionIntro
            title={facility.settingTitle}
            id="facility-heading"
            eyebrow={facility.settingEyebrow}
          />
          <div className="place-picker" role="group" aria-label={label("Location", "Ubicación")}>
            <button
              type="button"
              aria-controls="place-information"
              aria-pressed={!lodging}
              onClick={() => setLodging(false)}
            >
              <T>Main office · Oldsmar</T>
            </button>
            <button
              type="button"
              aria-controls="place-information"
              aria-pressed={lodging}
              onClick={() => setLodging(true)}
            >
              <T>{facility.lodgingEyebrow}</T>
            </button>
          </div>
        </div>
        <div id="place-information">
          <figure className="place-image">
            <LocaleLink to={lodging ? "/gallery/lodging" : "/gallery/office"}>
              <FacilityImage key={photo.src} photo={photo} sizes="(max-width:850px) 94vw, 51vw" />
            </LocaleLink>
            <figcaption>
              <span aria-live="polite" aria-atomic>
                <span>
                  {lodging ? "Safety Harbor" : "Oldsmar"} · {index + 1} / {album.length}
                </span>
                <span className="sr-only">
                  <T>{photo.caption}</T>
                </span>
              </span>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={label("Previous photo", "Foto anterior")}
              >
                <ArrowLeftIcon size={23} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={label("Next photo", "Foto siguiente")}
              >
                <ArrowRightIcon size={23} aria-hidden />
              </button>
            </figcaption>
          </figure>
          <div className="place-story">
            <div hidden={lodging}>
              <p className="read-lead">
                <T>{facility.settingText}</T>
              </p>
              <ul className="read-points">
                {[facility.settingList1, facility.settingList2, facility.settingList3].map((point, j) => (
                  <li key={j}>
                    <T>{point}</T>
                  </li>
                ))}
              </ul>
            </div>
            <div hidden={!lodging}>
              <h3>
                <T>{facility.lodgingTitle}</T>
              </h3>
              <p>
                <T>{facility.lodgingText}</T>
              </p>
              <p className="read-note">
                <T>{facility.lodgingNote}</T>
              </p>
              <TextLink to="/speak-with-admissions">
                <T>{facility.askLodging}</T>
              </TextLink>
            </div>
            <nav className="place-links" aria-label={label("Galleries", "Galerías")}>
              <LocaleLink to="/gallery/office">
                <T>View office gallery</T>
                <ArrowUpRightIcon size={19} aria-hidden />
              </LocaleLink>
              <LocaleLink to="/gallery/lodging">
                <T>View lodging gallery</T>
                <ArrowUpRightIcon size={19} aria-hidden />
              </LocaleLink>
            </nav>
          </div>
        </div>
      </Container>
    </section>
  );
}
