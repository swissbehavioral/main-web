import { FacilityImage } from "./facility-image";
import { photos } from "../data/facility-photos";
import { families } from "../data/site";
import { usePageData } from "./page-copy";
import { TextLink, SectionIntro } from "./public-reading";
import { T } from "./locale";
import { Container } from "./ui/container";

export function FamiliesSection() {
  const family = usePageData(families);
  return (
    <section id="families" className="family-section" aria-labelledby="families-heading">
      <Container>
        <SectionIntro
          eyebrow={family.eyebrow}
          title={family.heading}
          description={family.body}
          id="families-heading"
        >
          <TextLink to={family.cta.to}>
            <T>{family.cta.label}</T>
          </TextLink>
        </SectionIntro>
        <div className="family-conversation">
          <FacilityImage photo={photos.family} sizes="(min-width: 1600px) 625px, (min-width: 761px) 40vw, 92vw" />
          <p>
            <T>{family.conversation}</T>
          </p>
          <TextLink to="/resources/supporting-a-loved-one-in-recovery">
            <T>Supporting a Loved One in Recovery</T>
          </TextLink>
        </div>
      </Container>
    </section>
  );
}
