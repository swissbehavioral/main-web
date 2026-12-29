import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import type { EmblaCarouselType } from "embla-carousel";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { home } from "../data/home";
import { homeTeam } from "../data/team";
import type { TeamEdits } from "../lib/staff-profile";
import { LocaleLink, T, useTranslate } from "./locale";
import { usePageText } from "./page-copy";
import { ButtonLink } from "./ui/button-link";
import { Container } from "./ui/container";

const portraitSizes =
  "auto, (max-width: 430px) 70vw, (max-width: 559px) 292px, (max-width: 819px) 44vw, (max-width: 1119px) 29vw, (max-width: 2310px) 23vw, 530px";

export function TeamCarousel({ staff }: { staff?: TeamEdits }) {
  const t = useTranslate();
  const copy = usePageText();
  const viewport = useRef<HTMLDivElement>(null);
  const [carousel, setCarousel] = useState<EmblaCarouselType>();
  const [index, setIndex] = useState(0);

  const members = homeTeam.map(member => {
    // Preserve explicit homepage edits. Otherwise follow the published Team page.
    const edits = staff?.[member.id];
    const name = copy(member.name);
    const role = copy(member.role);
    return {
      ...member,
      name: name !== member.name ? name : edits?.name ?? name,
      role: role !== member.role ? role : edits?.role ?? role,
      credentials: edits?.credentials ?? member.credentials,
    };
  });

  // Keep a native scrollable list until the manual carousel is near the viewport.
  useEffect(() => {
    const element = viewport.current;
    if (!element || !("IntersectionObserver" in window)) return;
    let disposed = false;
    let api: EmblaCarouselType | undefined;
    const prepare = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      prepare.disconnect();
      void import("embla-carousel").then(({ default: createCarousel }) => {
        if (disposed) return;
        const first = element.querySelector("li");
        const startIndex = first?.offsetWidth ? Math.round(element.scrollLeft / first.offsetWidth) : 0;
        element.scrollLeft = 0;
        api = createCarousel(element, {
          align: "start",
          startIndex,
          loop: true,
          duration: 23,
          breakpoints: {
            "(max-width: 559px)": { align: "center" },
            "(prefers-reduced-motion: reduce)": { duration: 0 },
          },
        });
        const update = (instance: EmblaCarouselType) => setIndex(instance.selectedScrollSnap());
        api.on("select", update).on("reInit", update);
        update(api);
        setCarousel(api);
      }).catch(() => {
        // If the enhancement is offline the links still work with scroll, swipe and Tab.
      });
    }, { rootMargin: "550px 0px" });
    prepare.observe(element);
    return () => {
      disposed = true;
      prepare.disconnect();
      api?.destroy();
    };
  }, []);

  function browse(event: KeyboardEvent<HTMLDivElement>) {
    if (!carousel || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const links = Array.from(event.currentTarget.querySelectorAll("a"));
    const current = links.findIndex(link => link === document.activeElement);
    if (current === -1) return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = (current + step + links.length) % links.length;
    carousel.scrollTo(next);
    links[next].focus({ preventScroll: true });
  }

  return (
    <section
      className="home-team"
      id="clinical-team"
      aria-labelledby="leadership-heading"
      aria-roledescription={t("Carousel")}
      data-enhanced={!!carousel}
    >
      <Container>
        <div className="team-heading">
          <h2 id="leadership-heading"><T>{copy(home.team)}</T></h2>
          <ButtonLink to="/team">
            <T>Meet the full team</T>
            <ArrowRightIcon size={19} aria-hidden />
          </ButtonLink>
        </div>
        <div className="team-rail">
          <div className="team-arrows" hidden={!carousel}>
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {index + 1} / {members.length} · {members[index]?.name}
            </span>
            <button type="button" aria-controls="team-profiles" aria-label={t("Previous team member")} onClick={() => carousel?.scrollPrev()}>
              <ArrowLeftIcon size={22} aria-hidden />
            </button>
            <button type="button" aria-controls="team-profiles" aria-label={t("Next team member")} onClick={() => carousel?.scrollNext()}>
              <ArrowRightIcon size={22} aria-hidden />
            </button>
          </div>
          <div className="team-window" ref={viewport} onKeyDown={browse}>
            <ul className="home-roster" id="team-profiles" role="list">
              {members.map((member, position) => (
                <li key={member.id} data-current={position === index}>
                  <LocaleLink to={`/team/${member.id}`} className="team-card" draggable={false}>
                    <div className="team-portrait" aria-hidden>
                      {member.photo ? (
                        <img
                          src={member.photo}
                          srcSet={member.srcSet}
                          sizes={portraitSizes}
                          width={member.photoWidth}
                          height={member.photoHeight}
                          loading="lazy"
                          fetchPriority="low"
                          decoding="async"
                          draggable={false}
                          alt=""
                        />
                      ) : (
                        <span className="team-initials">{member.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("")}</span>
                      )}
                    </div>
                    <div className="team-caption">
                      <h3>{member.name}</h3>
                      <p><T>{member.role}</T></p>
                      {member.credentials && <span>{member.credentials}</span>}
                    </div>
                    <span className="team-bio">
                      <T>Read biography</T>
                      <ArrowUpRightIcon size={19} aria-hidden />
                    </span>
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
