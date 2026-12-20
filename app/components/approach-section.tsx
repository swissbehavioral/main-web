import {
  FirstAidKitIcon,
  FlowerLotusIcon,
  UsersThreeIcon,
  CaretDownIcon,
} from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { approach as source } from "../data/site";
import { usePageData } from "./page-copy";
import { useTranslate, T } from "./locale";
import { SectionIntro, useLabel } from "./public-reading";
import { Container } from "./ui/container";

const pillarIcons = [FirstAidKitIcon, FlowerLotusIcon, UsersThreeIcon];
// Split only at a complete sentence. Short CMS edits need no disclosure.
function firstSentence(value: string) {
  const cut = value.match(/^(.{38,}?[.!?])\s+(?=\S)/u);
  if (!cut || value.length - cut[0].length < 64) return [value, ""];
  return [cut[1], value.slice(cut[0].length)];
}

export function ApproachSection() {
  const approach = usePageData(source);
  const t = useTranslate(),
    label = useLabel();
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const chapters = approach.pillars.map((p) => firstSentence(t(p.body)));
  const canExpand = chapters.some(([, rest]) => rest);
  const all = chapters.every(([, rest], i) => !rest || expanded.has(i));
  function toggle(index: number) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }
  return (
    <section id="approach" className="outlook" aria-labelledby="approach-heading">
      <Container>
        <SectionIntro
          eyebrow={approach.eyebrow}
          title={approach.heading}
          id="approach-heading"
          description={approach.intro}
        >
          {canExpand && (
            <button
              className="read-all"
              type="button"
              aria-controls="approach-text"
              onClick={() => {
                setExpanded(new Set(all ? [] : chapters.map((_, i) => i)));
              }}
            >
              {all ? label("Collapse all", "Contraer todo") : label("Read all three", "Leer los tres")}
            </button>
          )}
        </SectionIntro>
        <div id="approach-text" className="outlook-items">
          {approach.pillars.map((pillar, i) => {
            const Icon = pillarIcons[i % pillarIcons.length],
              [opening, rest] = chapters[i];
            return (
              <article key={i}>
                <div className="outlook-heading">
                  <Icon size={38} weight="duotone" aria-hidden />
                  <h3>
                    <T>{pillar.title}</T>
                  </h3>
                </div>
                <div>
                  <p>
                    {opening}
                    {rest && (
                      <>
                        {" "}
                        <span id={"pillar-" + i} hidden={!expanded.has(i)}>
                          {rest}
                        </span>
                      </>
                    )}
                  </p>
                  {rest && (
                    <button
                      className="read-all"
                      type="button"
                      aria-expanded={expanded.has(i)}
                      aria-controls={"pillar-" + i}
                      onClick={() => toggle(i)}
                    >
                      <span>
                        {expanded.has(i)
                          ? label("Read less", "Leer menos")
                          : label("Read more", "Leer más")}
                        <span className="sr-only">
                          {" "}
                          · <T>{pillar.title}</T>
                        </span>
                      </span>
                      <CaretDownIcon aria-hidden size={18} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
