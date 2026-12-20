import { photos } from "../data/facility-photos";
import { FacilityImage } from "./facility-image";

export function HeroSlideshow() {
  return (
    <div className="hero-photo-triptych">
      <figure className="hero-triptych-primary">
        <FacilityImage
          photo={photos.circle}
          sizes="(max-width: 760px) calc(100vw - 44px), (max-width: 1099px) 37vw, (max-width: 1799px) min(44vw, 550px), 40vw"
          priority="high"
        />
      </figure>
      <div className="hero-triptych-interiors">
        {[photos.counseling, photos.group].map(photo => (
          <figure key={photo.src}>
            <FacilityImage photo={photo} priority="low" sizes="(max-width: 760px) 45vw, (max-width: 1099px) 18vw, (max-width: 1799px) min(22vw, 278px), 20vw" />
          </figure>
        ))}
      </div>
    </div>
  );
}
