import type { FacilityPhoto } from "../data/facility-photos";
import { useTranslate } from "./locale";

interface ImageProps {
  photo: FacilityPhoto;
  sizes: string;
  className?: string;
  priority?: "high" | "low" | "viewer";
}

/** The page's main photo loads first. Lazy slots use their measured width where supported. */
export function FacilityImage({ photo, sizes, className, priority }: ImageProps) {
  const translate = useTranslate();
  return (
    <img
      className={className}
      alt={translate(photo.caption)}
      width={photo.width}
      height={photo.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority === "viewer" ? undefined : priority}
      decoding="async"
      sizes={priority ? sizes : `auto, ${sizes}`}
      srcSet={photo.srcSet}
      src={photo.src}
    />
  );
}
