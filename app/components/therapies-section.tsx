import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { ArrowLeftIcon, ArrowRightIcon, CaretDownIcon, CheckIcon } from "@phosphor-icons/react/ssr";
import { photos } from "../data/facility-photos";
import { therapies as source } from "../data/site";
import { therapyExplanations } from "../data/therapy-explanations";
import { FacilityImage } from "./facility-image";
import { usePageData } from "./page-copy";
import { SectionIntro, TextLink, useLabel } from "./public-reading";
import { T, useTranslate } from "./locale";
import { Container } from "./ui/container";

const therapyPhotos = [photos.counseling, photos.group];

export function TherapiesSection() {
  const therapies = usePageData(source);
  const explanations = usePageData(therapyExplanations);
  const t = useTranslate(),
    label = useLabel(),
    location = useLocation();
  const [current, setCurrent] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const choices = useRef<(HTMLButtonElement | null)[]>([]);
  const library = useRef<HTMLDivElement>(null);
  const size = therapies.modalities.length;
  const move = (i: number, focus = false) => {
    const next = (i + size) % size;
    setCurrent(next);
    if (focus) choices.current[next]?.focus();
  };
  useEffect(() => {
    const target = location.hash.match(/^#therapy-(\d+)$/);
    const index = Number(target?.[1]) - 1;
    if (!(index >= 0 && index < size)) return;
    setCurrent(index);
    setExpanded(false);
    const frame = requestAnimationFrame(() => {
      library.current?.scrollIntoView({ block: "start" });
      library.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, location.hash, size]);
  return (
    <section id="therapies" className="methods-section" aria-labelledby="therapy-title">
      <Container>
        <SectionIntro
          id="therapy-title"
          title={therapies.heading}
          eyebrow={therapies.eyebrow}
          description={therapies.intro}
        />
        <div className="methods" ref={library} tabIndex={-1} data-all={expanded}>
          <div className="method-browser" hidden={expanded}>
            <div
              className="method-nav"
              role="tablist"
              aria-orientation="vertical"
              aria-label={t(therapies.eyebrow)}
            >
              {therapies.modalities.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  ref={(node) => {
                    choices.current[i] = node;
                  }}
                  id={`method-${i}`}
                  role="tab"
                  tabIndex={current === i ? 0 : -1}
                  aria-selected={current === i}
                  aria-controls={`therapy-${i + 1}`}
                  onClick={() => move(i)}
                  onKeyDown={(event) => {
                    const opts: Record<string, number> = {
                      Home: 0,
                      End: size - 1,
                      ArrowDown: i + 1,
                      ArrowRight: i + 1,
                      ArrowLeft: i - 1,
                      ArrowUp: i - 1,
                    };
                    if (!Object.hasOwn(opts, event.key)) return;
                    event.preventDefault();
                    move(opts[event.key], true);
                  }}
                >
                  <span>
                    <T>{item.title}</T>
                  </span>
                  <ArrowRightIcon size={21} aria-hidden />
                </button>
              ))}
            </div>
            <div className="method-mobile">
              <label>
                <span className="sr-only">
                  <T>{therapies.eyebrow}</T>
                </span>
                <select value={current} onChange={(e) => move(Number(e.target.value))}>
                  {therapies.modalities.map((item, i) => (
                    <option key={i} value={i}>
                      {t(item.title)}
                    </option>
                  ))}
                </select>
                <CaretDownIcon size={19} aria-hidden />
              </label>
              <nav aria-label={t(therapies.eyebrow)}>
                <button
                  type="button"
                  onClick={() => move(current - 1)}
                  aria-label={label("Previous therapy", "Terapia anterior")}
                >
                  <ArrowLeftIcon aria-hidden size={22} />
                </button>
                <span aria-live="polite">
                  {current + 1} / {size}
                </span>
                <button
                  type="button"
                  onClick={() => move(current + 1)}
                  aria-label={label("Next therapy", "Terapia siguiente")}
                >
                  <ArrowRightIcon aria-hidden size={22} />
                </button>
              </nav>
            </div>
          </div>
          <div className="method-text" id="methods-list">
            {therapies.modalities.map((item, i) => (
              <article
                id={`therapy-${i + 1}`}
                key={i}
                hidden={!expanded && current !== i}
                role={expanded ? undefined : "tabpanel"}
                aria-labelledby={`method-title-${i}`}
                tabIndex={expanded ? undefined : 0}
              >
                {!expanded && current === i && therapyPhotos[i] && (
                  <FacilityImage
                    className="method-photo"
                    photo={therapyPhotos[i]}
                    sizes="(max-width:760px) 92vw, 37vw"
                  />
                )}
                <div>
                  <h3 id={`method-title-${i}`}>
                    <T>{item.title}</T>
                  </h3>
                  <p>
                    <T>{explanations[i].body}</T>
                  </p>
                  {!expanded && (
                    <TextLink to="/speak-with-admissions">
                      <T>Speak with admissions</T>
                    </TextLink>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="methods-end">
          <p className="read-note">
            <T>{therapies.note}</T>
          </p>
          <button
            type="button"
            className="read-all"
            aria-expanded={expanded}
            aria-controls="methods-list"
            onClick={() => {
              setExpanded(!expanded);
              requestAnimationFrame(() => {
                library.current?.focus({ preventScroll: true });
                library.current?.scrollIntoView({ block: "start" });
              });
            }}
          >
            {expanded ? (
              <>
                <CheckIcon aria-hidden size={18} />
                {label("Read one therapy at a time", "Ver las terapias una a una")}
              </>
            ) : (
              label("Read all therapies", "Leer todas las terapias")
            )}
          </button>
        </div>
      </Container>
    </section>
  );
}
