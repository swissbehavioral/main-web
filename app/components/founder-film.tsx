import { useEffect, useRef, useState } from "react";
import {
  ArrowCounterClockwiseIcon,
  PauseIcon,
  PlayIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
} from "@phosphor-icons/react/ssr";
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
  const [preview, setPreview] = useState(true);
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);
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

  function playbackFailed() {
    automatic.current = false;
    setPreview(true);
    setMuted(true);
    setPlaying(false);
    setFailed(true);
  }

  function play(fromStart = false) {
    const video = player.current!;
    automatic.current = false;
    setFailed(false);
    if (video.error) video.load();
    attachFilm(video);
    if (fromStart) {
      // The first sentence begins immediately. Restart only on the first sound request.
      video.muted = false;
      setMuted(false);
      setPreview(false);
    }
    if (fromStart || video.ended) video.currentTime = 0;
    void video.play().catch((error) => {
      // An intentional pause can interrupt a pending play() on a slow connection.
      if (video.isConnected && error.name !== "AbortError") playbackFailed();
    });
  }

  function toggleSound() {
    if (preview) {
      play(true);
      return;
    }
    const video = player.current!;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  function togglePlayback() {
    const video = player.current!;
    automatic.current = false;
    if (video.paused || video.ended) play();
    else video.pause();
  }

  const soundLabel = preview
    ? t(failed ? "Retry video" : "Play with sound")
    : t(muted ? "Unmute video" : "Mute video");
  const playLabel = playing ? "Pause video" : ended ? "Replay video" : muted ? "Play muted video" : "Play video";
  const Sound = muted && !preview ? SpeakerSlashIcon : SpeakerHighIcon;
  const Playback = playing ? PauseIcon : ended ? ArrowCounterClockwiseIcon : PlayIcon;

  return (
    <div className="opening-film" onContextMenu={(event) => event.preventDefault()}>
      <link rel="preload" as="image" href={poster} fetchPriority="high" />
      <video
        ref={player}
        width={848}
        height={478}
        poster={poster}
        playsInline
        preload="none"
        muted={muted}
        controlsList="nodownload noremoteplayback nofullscreen"
        disablePictureInPicture
        disableRemotePlayback
        aria-label={t("A message from Ali Mirza, founder of Swiss Behavioral Health")}
        onLoadStart={() => setLoaded(true)}
        onLoadedMetadata={({ currentTarget }) => {
          if (progress.current && Number.isFinite(currentTarget.duration)) {
            progress.current.max = currentTarget.duration;
          }
        }}
        onPlay={() => {
          setPlaying(true);
          setEnded(false);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setEnded(true);
        }}
        onError={playbackFailed}
        onTimeUpdate={(event) => {
          if (progress.current) progress.current.value = event.currentTarget.currentTime;
        }}
      >
        {loaded && locale === "es" && (
          <track kind="subtitles" srcLang="es" label="Español" src="/videos/sbh-welcome.es.vtt" default />
        )}
      </video>
      <button
        className={preview ? "film-listen" : "film-volume"}
        type="button"
        onClick={toggleSound}
        aria-label={soundLabel}
        title={preview ? undefined : soundLabel}
      >
        <span>
          <Sound weight="fill" size={22} aria-hidden />
          {preview && soundLabel}
        </span>
      </button>
      <button
        type="button"
        className="film-toggle"
        onClick={togglePlayback}
        aria-label={`${t(playLabel)}, ${durationLabel}`}
      >
        <span className="film-control">
          <Playback weight={ended ? "bold" : "fill"} aria-hidden />
          <span>{durationLabel}</span>
        </span>
      </button>
      <progress ref={progress} aria-hidden className="film-progress" max={59} value={0} />
      <noscript>
        <a href={film}>{t("Play with sound")}</a>
      </noscript>
    </div>
  );
}
