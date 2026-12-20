import type { FacilityPhoto } from "../data/facility-photos";
import { FacilityImage } from "./facility-image";
import { LocaleLink as Link, T } from "./locale";

export function FacilityPreview({ photo, to, label }: { photo: FacilityPhoto; to: string; label: string }) {
  return (
    <Link className="facility-preview" to={to}>
      <FacilityImage photo={photo} sizes="(max-width: 900px) 94vw, 44vw" />
      <span className="facility-preview-link"><T>{label}</T><span aria-hidden="true">↗</span></span>
    </Link>
  );
}
