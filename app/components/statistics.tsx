import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useRef } from "react";
import { statistics as supplied } from "../data/site";
import { T, useTranslate } from "./locale";
import { usePageData } from "./page-copy";
import { Container } from "./ui/container";

export function Statistics() {
  const statistics = usePageData(supplied);
  const t = useTranslate();
  const list = useRef<HTMLDListElement>(null);
  // Only put the list in the tab order when the compact view can scroll.
  useEffect(() => {
    const el = list.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (el.scrollWidth > el.clientWidth) el.tabIndex = 0;
      else el.removeAttribute("tabindex");
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function move(direction: number) {
    const el = list.current;
    if (!el?.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    const count = el.children.length;
    const target = (index + direction + count) % count;
    el.scrollTo({ left: target * el.clientWidth });
  }

  return (
    <section className="practice-facts" id="highlights" aria-labelledby="highlights-heading">
      <Container>
        <h2 id="highlights-heading">
          <T>{statistics.eyebrow}</T>
        </h2>
        <div className="highlight-list">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-controls="care-facts"
            aria-label={t("Previous care highlight")}
          >
            <CaretLeftIcon size={19} aria-hidden />
          </button>
          <dl
            id="care-facts"
            ref={list}
            aria-labelledby="highlights-heading"
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              move(event.key === "ArrowRight" ? 1 : -1);
            }}
          >
            {statistics.items.map(({ label, value }, index) => {
              const title = t(value);
              const split = index === 0 && title.match(/^(\d+\.?)\s+(.+)$/);
              return (
                <div key={index}>
                  <dt>
                    {split ? (
                      <>
                        <span>{split[1]}</span> {split[2]}
                      </>
                    ) : (
                      title
                    )}
                  </dt>
                  <dd>
                    <T>{label}</T>
                  </dd>
                </div>
              );
            })}
          </dl>
          <button
            type="button"
            onClick={() => move(1)}
            aria-controls="care-facts"
            aria-label={t("Next care highlight")}
          >
            <CaretRightIcon size={19} aria-hidden />
          </button>
        </div>
      </Container>
    </section>
  );
}
