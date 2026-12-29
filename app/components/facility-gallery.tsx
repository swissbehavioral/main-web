import { useRef, useState } from "react";
import { ArrowsOutSimpleIcon, ArrowLeftIcon, ArrowRightIcon, XIcon } from "@phosphor-icons/react/ssr";
import { photos as collection, type FacilityPhoto } from "../data/facility-photos";
import { usePhotoControls } from "./use-photo-controls";
import { FacilityImage } from "./facility-image";
import { useTranslate } from "./locale";

// Four photos, one wide frame, then four more in reading order.
const featureIndex = 4;

// Identify the subject by its source so editors can change the alt text safely.
const framing = new Map([
  [collection.entrance.src, "entrance"],
  [collection.counseling.src, "counseling"],
  [collection.path.src, "path"],
  [collection.quiet.src, "chair"],
  [collection.peer.src, "wall-quote"],
  [collection.help.src, "wall-sign"],
]);

interface GalleryProps {
  photos: readonly FacilityPhoto[];
  id: string;
  label: string;
}

export function FacilityGallery({ photos, id, label }: GalleryProps) {
  const [active, setActive] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const t = useTranslate();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const opener = useRef<number | null>(null);
  const move = (direction: number) => {
    setActive((index) => (index === null ? null : (index + direction + photos.length) % photos.length));
  };

  const controls = usePhotoControls(move);
  const current = active === null ? null : photos[active];
  return (
    <div className="photo-collection">
      <div className="photo-collection-grid" role="group" aria-label={t(label)}>
        {photos.map((photo, index) => (
          <button
            key={photo.src}
            data-framing={framing.get(photo.src)}
            type="button"
            aria-label={t(photo.caption)}
            aria-haspopup="dialog"
            aria-controls={`${id}-viewer`}
            ref={(el) => {
              buttons.current[index] = el;
            }}
            onClick={() => {
              opener.current = index;
              setActive(index);
              dialog.current?.showModal();
            }}
          >
            <FacilityImage
              photo={photo}
              priority={index === featureIndex ? "high" : undefined}
              sizes={
                index === featureIndex
                  ? "(max-width: 760px) 92vw, (min-width: 1950px) min(41vw, 1440px), min(45vw, 820px)"
                  : "(max-width: 760px) 44vw, (min-width: 1950px) min(20vw, 720px), min(22vw, 410px)"
              }
            />
            <span className="photo-collection-expand" aria-hidden="true">
              <ArrowsOutSimpleIcon size={21} weight="bold" />
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        id={`${id}-viewer`}
        className="photo-viewer"
        aria-label={t(label)}
        onClose={() => {
          setActive(null);
          if (opener.current !== null) buttons.current[opener.current]?.focus({ preventScroll: true });
          opener.current = null;
        }}
        {...controls}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="photo-viewer-toolbar">
          <span aria-live="polite" aria-atomic="true">
            {active !== null &&
              `${String(active + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`}
            {current && <span className="sr-only"> {t(current.caption)}</span>}
          </span>
          <button type="button" autoFocus aria-label={t("Close")} onClick={() => dialog.current?.close()}>
            <XIcon aria-hidden size={22} />
          </button>
        </div>
        {current && (
          <FacilityImage
            key={current.src}
            photo={current}
            priority="viewer"
            sizes={current.height > current.width ? "min(92vw, 52vh, 768px)" : "min(92vw, 1160px)"}
          />
        )}
        <div className="photo-viewer-navigation">
          <button type="button" aria-label={t("Previous photo")} onClick={() => move(-1)}>
            <ArrowLeftIcon aria-hidden size={24} />
          </button>
          <button type="button" aria-label={t("Next photo")} onClick={() => move(1)}>
            <ArrowRightIcon aria-hidden size={24} />
          </button>
        </div>
      </dialog>
    </div>
  );
}
