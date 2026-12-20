import { T, useTranslate } from "./locale";
import { useCookieConsent } from "./cookie-consent";
import { site } from "../data/site";

/** Keep Google out of the page until the visitor permits external media. */
export function LocationMap() {
  const t = useTranslate(),
    { externalMedia: loaded, allowMedia } = useCookieConsent();
  return loaded ? (
    <iframe
      className="location-map-frame"
      title={t("Swiss Behavioral Health contact location in Oldsmar")}
      src={site.mapEmbedUrl}
      loading="lazy"
      referrerPolicy="no-referrer"
      allowFullScreen
    />
  ) : (
    <div className="map-choice">
      <p className="map-address">
        <strong>
          <T>SBH</T>
        </strong>{" "}
        <T>209 STATE ST E</T> · <T>OLDSMAR, FLORIDA</T>
      </p>
      <button className="read-link" type="button" onClick={allowMedia}>
        <T>Allow Google Maps &amp; load ↗</T>
      </button>
      <p className="read-note">
        <T>Loads Google Maps. Google will receive connection information.</T>
      </p>
    </div>
  );
}
