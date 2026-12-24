import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon, SpeakerHighIcon } from "@phosphor-icons/react/ssr";
import { useLocale, useTranslate } from "./locale";

const durationLabel = "0:59";
const poster = "/videos/sbh-welcome.webp";
const film = "/videos/sbh-welcome.mp4";
const smallFilm = "/videos/sbh-welcome-640.mp4";

// Do not expose a video source to the preload scanner. A visitor can still
// start playback synchronously with a gesture before the idle callback runs.
function attachFilm(video: HTMLVideoElement) {
  if (!video.hasAttribute("src")) {
    video.src = window.matchMedia("(max-width: 600px)").matches ? smallFilm : film;
  }
}

export function FounderFilm() {
  const { locale } = useLocale();
  const t = useTranslate();
  const player = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLProgressElement>(null);
  const automatic = useRef(true);
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [listening, setListening] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = player.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    let inView = !("IntersectionObserver" in window);
    let ready = false;
    let cancelIdle: (() => void) | undefined;

    function syncPreview() {
      if (!automatic.current) return;
      if (
        !inView ||
        document.hidden ||
        motion.matches ||
        connection?.saveData ||
        connection?.effectiveType?.includes("2g")
      ) {
        if (!video.paused) video.pause();
        return;
      }
      if (!ready || video.ended || !video.paused) return;
      video.muted = true;
      attachFilm(video);
      // Low Power Mode and browser autoplay policies can require a tap.
      void video.play().catch(() => {});
    }
    function afterLoad() {
      const begin = () => {
        ready = true;
        syncPreview();
      };
      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(begin, { timeout: 1800 });
        cancelIdle = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(begin, 350);
        cancelIdle = () => window.clearTimeout(id);
      }
    }

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.intersectionRatio >= 0.25;
              syncPreview();
            },
            { threshold: 0.25 },
          )
        : null;
    observer?.observe(video);
    document.addEventListener("visibilitychange", syncPreview);
    motion.addEventListener("change", syncPreview);
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });

    return () => {
      ready = false;
      observer?.disconnect();
      window.removeEventListener("load", afterLoad);
      document.removeEventListener("visibilitychange", syncPreview);
      motion.removeEventListener("change", syncPreview);
      cancelIdle?.();
      video.pause();
    };
  }, []);

  function start(withSound: boolean) {
    const video = player.current!;
    automatic.current = false;
    setFailed(false);
    if (video.error) video.load();
    attachFilm(video);
    video.muted = !withSound;
    if (withSound) {
      // The first sentence starts immediately. Let the listener hear all of it.
      video.currentTime = 0;
      video.controls = true;
      video.focus({ preventScroll: true });
      setListening(true);
    }
    void video.play().catch(() => {
      if (!withSound || !video.isConnected) return;
      video.muted = true;
      video.controls = false;
      setListening(false);
    });
  }

  function togglePreview() {
    const video = player.current!;
    automatic.current = false;
    if (video.paused) start(false);
    else video.pause();
  }

  return (
    <div className="opening-film">
      <link rel="preload" as="image" href={poster} fetchPriority="high" />
      <video
        ref={player}
        width={848}
        height={478}
        poster={poster}
        playsInline
        preload="none"
        muted={!listening}
        controls={listening}
        aria-label={t("A message from Ali Mirza, founder of Swiss Behavioral Health")}
        onLoadStart={() => setLoaded(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          automatic.current = false;
          setListening(false);
          setFailed(true);
        }}
        onTimeUpdate={(event) => {
          if (progress.current) progress.current.value = event.currentTarget.currentTime;
        }}
      >
        {loaded && locale === "es" && (
          <track kind="subtitles" srcLang="es" label="Español" src="/videos/sbh-welcome.es.vtt" default />
        )}
      </video>
      {!listening && (
        <>
          <button className="film-listen" type="button" onClick={() => start(true)}>
            <span>
              <SpeakerHighIcon weight="fill" size={22} aria-hidden />
              {t(failed ? "Retry video" : "Play with sound")}
            </span>
          </button>
          <button
            type="button"
            className="film-toggle"
            onClick={togglePreview}
            aria-label={`${t(playing ? "Pause video" : "Play muted video")}, ${durationLabel}`}
          >
            {playing ? <PauseIcon weight="fill" aria-hidden /> : <PlayIcon weight="fill" aria-hidden />}
            <span>{durationLabel}</span>
          </button>
          <progress ref={progress} aria-hidden className="film-progress" max={59} value={0} />
        </>
      )}
      <noscript>
        <a href={film}>{t("Play with sound")}</a>
      </noscript>
    </div>
  );
}
