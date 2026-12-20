import { photos } from "../data/facility-photos";
import { families as baseFamilies } from "../data/site";
import { FacilityImage } from "./facility-image";
import { IconArrowRight } from "./icons";
import { LocaleLink as Link, T } from "./locale";
import { usePageData } from "./page-copy";
import { ButtonLink } from "./ui/button";
import { Container } from "./ui/container";

export function FamiliesSection() {
  const families = usePageData(baseFamilies);
  return (
    <section id="families" className="section-surface surface-deep relative overflow-hidden bg-sand py-20 text-navy-950 sm:py-28" aria-labelledby="families-heading">
      <Container className="relative">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div>
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-teal-700">
              <span aria-hidden className="h-px w-8 bg-teal-400/70"/>
              <T>{families.eyebrow}</T>
            </p>
            <h2 id="families-heading" className="mt-5 font-display text-3xl font-semibold leading-[1.1] tracking-tight text-balance sm:text-4xl lg:text-5xl">
              <T>{families.heading}</T>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-900/75 sm:text-lg">
              <T>{families.body}</T>
            </p>
            <div className="mt-7">
              <ButtonLink to={families.cta.to} variant="accent" size="md">
                <T>{families.cta.label}</T>
                <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5"/>
              </ButtonLink>
            </div>
          </div>
          <div>
            <FacilityImage photo={photos.family} className="family-photo" sizes="(max-width: 1023px) 92vw, 40vw" />
            <p className="mt-5 text-base leading-relaxed sm:text-lg"><T>{families.conversation}</T></p>
            <Link to="/resources/supporting-a-loved-one-in-recovery" className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
              <T>Supporting a Loved One in Recovery</T>
              <IconArrowRight className="h-4 w-4 shrink-0"/>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
