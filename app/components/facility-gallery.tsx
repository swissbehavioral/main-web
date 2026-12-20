import { useRef, useState } from "react";
import type { FacilityPhoto } from "../data/facility-photos";
import { FacilityImage } from "./facility-image";
import { useTranslate } from "./locale";

interface GalleryProps {
  photos: readonly FacilityPhoto[];
  id: string;
  label: string;
}

export function FacilityGallery({ photos, id, label }: GalleryProps) {
  const [active, setActive] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const t = useTranslate();
  const move = (direction: number) => {
    setActive(index => index === null ? null : (index + direction + photos.length) % photos.length);
  };

  return (
    <div className="photo-collection">
      <div className="photo-collection-grid" role="group" aria-label={t(label)}>
        {photos.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            aria-label={t(photo.caption)}
            aria-haspopup="dialog"
            aria-controls={`${id}-viewer`}
            onClick={() => { setActive(index); dialog.current?.showModal(); }}
          >
            <FacilityImage
              photo={photo}
              priority={index === 0 ? "high" : undefined}
              sizes={index === 0
                ? "(max-width: 700px) 92vw, (min-width: 1800px) 44vw, min(46vw, 582px)"
                : "(max-width: 700px) 45vw, 22vw"}
            />
            <span className="photo-collection-expand" aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        id={`${id}-viewer`}
        className="photo-viewer"
        aria-label={t(label)}
        onClose={() => setActive(null)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <div className="photo-viewer-toolbar">
          <span aria-live="polite">
            {active !== null && `${String(active + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`}
          </span>
          <button type="button" autoFocus aria-label={t("Close")} onClick={() => dialog.current?.close()}>×</button>
        </div>
        {active !== null && (
          <FacilityImage key={photos[active].src} photo={photos[active]} priority="viewer" sizes="min(92vw, 1160px)" />
        )}
        <div className="photo-viewer-navigation">
          <button type="button" aria-label={t("Previous photo")} onClick={() => move(-1)}>←</button>
          <button type="button" aria-label={t("Next photo")} onClick={() => move(1)}>→</button>
        </div>
      </dialog>
    </div>
  );
}
