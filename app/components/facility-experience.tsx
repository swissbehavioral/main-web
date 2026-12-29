import { useState, type ReactNode } from "react";
import { ArrowRightIcon, ArrowLeftIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { galleries } from "../data/utility-pages";
import { lodgingPhotos, officePhotos } from "../data/facility-photos";
import { facility as supplied } from "../data/recovered-content";
import { LocaleLink, T, useTranslate } from "./locale";
import { usePageData } from "./page-copy";
import { SectionIntro, TextLink, useLabel } from "./public-reading";
import { Container } from "./ui/container";
import { FacilityImage } from "./facility-image";
import { usePhotoControls } from "./use-photo-controls";

function LocationTour({ location, heading, children }: {
  location: keyof typeof galleries;
  heading: string;
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const { title } = galleries[location];
  const photos = location === "office" ? officePhotos : lodgingPhotos;
  const photo = photos[index];
  const t = useTranslate();
  const label = useLabel();
  const go = (by: number) => setIndex(i => (i + by + photos.length) % photos.length);
  const controls = usePhotoControls(go);
  const name = t(heading);
  const [place, city] = name.split(" · ");
  const id = "tour-" + location;
  const path = "/gallery/" + location;
  return (
    <article className="location-tour" aria-labelledby={id}>
      <h3 id={id} aria-label={name}>
        {place}
        {city && <span>{city}</span>}
      </h3>
      <figure {...controls}>
        <LocaleLink to={path} aria-label={t(title)} className="tour-photo">
          <FacilityImage key={photo.src} photo={photo} sizes="(max-width: 800px) 94vw, min(45vw, 1120px)" />
        </LocaleLink>
        <figcaption>
          <LocaleLink to={path}>
            <T>{location === "office" ? "View facility gallery" : "View lodging gallery"}</T>
            <ArrowUpRightIcon size={19} aria-hidden />
          </LocaleLink>
          <span aria-live="polite" aria-atomic="true" id={id + "-frame"}>
            {index + 1} / {photos.length}
            <span className="sr-only"> · {name} · {t(photo.caption)}</span>
          </span>
          <button type="button" onClick={() => go(-1)}
            aria-label={label("Previous photo", "Foto anterior") + " · " + name}
            aria-controls={id + "-frame"}>
            <ArrowLeftIcon size={21} aria-hidden />
          </button>
          <button type="button" onClick={() => go(1)}
            aria-label={label("Next photo", "Foto siguiente") + " · " + name}
            aria-controls={id + "-frame"}>
            <ArrowRightIcon size={21} aria-hidden />
          </button>
        </figcaption>
      </figure>
      <div className="tour-copy">{children}</div>
    </article>
  );
}

export function FacilityExperience() {
  const facility = usePageData(supplied);
  return (
    <section className="places" aria-labelledby="facility-heading" id="settings">
      <Container>
        <SectionIntro
          title={facility.settingTitle}
          id="facility-heading"
          eyebrow={facility.settingEyebrow}
          description={facility.lodgingNote}
        />
        <div className="location-tours">
          <LocationTour location="office" heading="Treatment facility · Oldsmar">
            <h4><T>Individual and Group Therapy</T></h4>
            <p><T>{facility.settingText}</T></p>
            <TextLink to="/about"><T>Our story &amp; approach</T></TextLink>
          </LocationTour>
          <LocationTour location="lodging" heading={facility.lodgingEyebrow}>
            <h4><T>{facility.lodgingTitle}</T></h4>
            <p><T>{facility.lodgingText}</T></p>
            <div className="read-actions">
              <TextLink to="/speak-with-admissions"><T>{facility.askLodging}</T></TextLink>
              <TextLink to="/gallery/lodging#park"><T>Waterfront views and park amenities</T></TextLink>
            </div>
          </LocationTour>
        </div>
        <ul className="tour-highlights" role="list">
          {[facility.settingList1, facility.settingList2, facility.settingList3].map((point, i) => (
            <li key={i}><T>{point}</T></li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
