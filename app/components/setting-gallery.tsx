import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BedIcon,
  ForkKnifeIcon,
  NumberCircleEightIcon,
  PauseIcon,
  PlayIcon,
  TreeIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { photos } from "../data/facility-photos";
import { galleries } from "../data/utility-pages";
import { FacilityImage } from "./facility-image";
import { useTranslate } from "./locale";
import { usePhotoControls } from "./use-photo-controls";

const scenes = [
  { photo: photos.grounds, title: "The grounds", place: "lodging", Icon: TreeIcon, focus: 0.33 },
  { photo: photos.group, title: "Group room", place: "office", Icon: UsersThreeIcon, focus: 0.12 },
  { photo: photos.bedroom, title: "Bedroom", place: "lodging", Icon: BedIcon, focus: 0.65 },
  { photo: photos.breakfast, title: "Dining area", place: "lodging", Icon: ForkKnifeIcon, focus: 0.51 },
  {
    photo: photos.recreation,
    title: "Game room",
    place: "lodging",
    Icon: NumberCircleEightIcon,
    focus: 0.63,
  },
] as const;

const photoSizes =
  "(min-width: 1950px) min(49vw, 1250px), (min-width: 1660px) 864px, (min-width: 701px) 52vw, 64vw";
const initialView = { index: 0, desktop: 0, phone: 0 };

// Keep the strip still when expanding a visible preview. Scroll it only when
// the next photo would fall outside the four desktop or three phone panels.
function reveal(view: typeof initialView, target: number) {
  const index = (target + scenes.length) % scenes.length;
  const first = (start: number, count: number) => Math.max(index - count + 1, Math.min(start, index));
  return { index, desktop: first(view.desktop, 4), phone: first(view.phone, 3) };
}

export function SettingGallery({ children }: { children: ReactNode }) {
  const t = useTranslate();
  const strip = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(initialView);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const rotating = playing && visible && !hovered && !keyboard;
  const selected = scenes[view.index];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const followMotion = () => setPlaying(!motion.matches);
    followMotion();
    motion.addEventListener("change", followMotion);

    let inView = !("IntersectionObserver" in window);
    const sync = () => setVisible(inView && !document.hidden);
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.intersectionRatio >= 0.25;
              // A clipped photo may otherwise stay lazy until halfway through its reveal.
              if (inView) {
                for (const img of entry.target.querySelectorAll("img")) {
                  if (!img.complete && !img.currentSrc) img.loading = "eager";
                }
              }
              sync();
            },
            { threshold: 0.25 },
          )
        : null;
    // Finish resize measurements before canceling old transitions. WebKit can
    // otherwise trigger a second layout inside the same ResizeObserver callback.
    let resizeFrame = 0;
    const resize = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        entry.target.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      });
    });
    if (strip.current) {
      observer?.observe(strip.current);
      resize.observe(strip.current);
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer?.disconnect();
      resize.disconnect();
      cancelAnimationFrame(resizeFrame);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", followMotion);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const next = (view.index + 1) % scenes.length;
    const image = strip.current?.querySelectorAll("img")[next];
    const advance = () => setView((v) => reveal(v, next));
    const skip = () => setView((v) => reveal(v, next + 1));
    const timer = window.setTimeout(() => {
      if (image && !image.complete) {
        image.addEventListener("load", advance, { once: true });
        image.addEventListener("error", skip, { once: true });
      } else if (image?.naturalWidth) {
        advance();
      } else {
        skip();
      }
    }, 2000);
    return () => {
      window.clearTimeout(timer);
      image?.removeEventListener("load", advance);
      image?.removeEventListener("error", skip);
    };
  }, [rotating, view.index]);

  function select(index: number) {
    setView((v) => reveal(v, index));
  }
  function move(by: number) {
    const next = (view.index + by + scenes.length) % scenes.length;
    select(next);
    if (keyboard && strip.current?.contains(document.activeElement)) {
      strip.current.querySelectorAll("button")[next].focus({ preventScroll: true });
    }
  }
  const controls = usePhotoControls(move);

  return (
    <figure
      className="setting-gallery"
      onFocus={(event) => setKeyboard(event.target.matches(":focus-visible"))}
      onBlur={() => setKeyboard(false)}
    >
      <figcaption>
        {children}
        <div className="setting-controls">
          <span className="setting-count" aria-live={rotating ? "off" : "polite"} aria-atomic="true">
            {view.index + 1} / {scenes.length}
            <span className="sr-only"> · {t(selected.photo.caption)}</span>
          </span>
          <button
            type="button"
            aria-label={t("Previous photo")}
            aria-controls="setting-view"
            onClick={() => move(-1)}
          >
            <ArrowLeftIcon aria-hidden size={21} />
          </button>
          <button
            type="button"
            aria-label={t(playing ? "Pause slideshow" : "Play slideshow")}
            aria-controls="setting-view"
            onClick={() => {
              setKeyboard(false);
              setPlaying((value) => !value);
            }}
          >
            {playing ? (
              <PauseIcon aria-hidden weight="fill" size={18} />
            ) : (
              <PlayIcon aria-hidden weight="fill" size={18} />
            )}
          </button>
          <button
            type="button"
            aria-label={t("Next photo")}
            aria-controls="setting-view"
            onClick={() => move(1)}
          >
            <ArrowRightIcon aria-hidden size={21} />
          </button>
        </div>
      </figcaption>
      <div
        className="setting-view"
        id="setting-view"
        ref={strip}
        role="group"
        aria-label={t("Facility and lodging photos")}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        {...controls}
      >
        <div
          className="setting-choices"
          style={{ "--desktop": view.desktop, "--phone": view.phone } as CSSProperties}
        >
          {scenes.map(({ photo, title, place, Icon, focus }, index) => {
            const location = t(galleries[place].title);
            return (
              <button
                type="button"
                key={photo.src}
                aria-pressed={view.index === index}
                tabIndex={view.index === index ? 0 : -1}
                aria-label={t(title) + " " + location}
                aria-description={t(photo.caption)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse" && index !== view.index) select(index);
                }}
                onClick={() => select(index)}
                style={{ "--focus": focus } as CSSProperties}
              >
                <FacilityImage photo={photo} sizes={photoSizes} />
                <span className="setting-caption">
                  <Icon size={24} aria-hidden />
                  <span className="setting-name">{t(title)}</span>{" "}
                  <span className="setting-place">{location}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </figure>
  );
}
