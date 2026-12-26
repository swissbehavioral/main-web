import {
  ArrowDownIcon,
  ArrowRightIcon,
  CaretDownIcon,
  BookOpenIcon,
  ChatsCircleIcon,
  HandHeartIcon,
  SignpostIcon,
} from "@phosphor-icons/react/ssr";
import { useEffect, useState, type KeyboardEvent } from "react";
import { useLocation } from "react-router";
import { photos } from "../../data/facility-photos";
import {
  experience,
  type ExperienceTopic,
} from "../../data/treatment-experience";
import { FacilityImage } from "../facility-image";
import { T, useTranslate } from "../locale";
import { PageHero } from "../page-hero";
import { usePageText } from "../page-copy";
import { TextLink } from "../public-reading";
import { ButtonLink } from "../ui/button";
import { Container } from "../ui/container";

const { clinical, wellness, family, week } = experience;
const parts = { clinical, wellness, family, week };
const photoSizes = "(min-width: 1680px) 620px, (min-width: 900px) 40vw, 92vw";

function ExperienceNav() {
  const t = useTranslate();
  return (
    <Container>
      <nav className="experience-nav" aria-label={t("On this page")}>
        {Object.entries(parts).map(([id, { label }]) => (
          <a key={id} href={"#" + id}>
            <T>{label}</T>
            <ArrowDownIcon size={17} aria-hidden />
          </a>
        ))}
      </nav>
    </Container>
  );
}

function Takeaway({ text }: { text: string }) {
  return (
    <p className="experience-takeaway">
      <strong>
        <T>What you take away</T>
      </strong>
      <T>{text}</T>
    </p>
  );
}

/** Keep topic fields together. Shared words, such as Yoga, can also be used in
 * a schedule cell without a change to one silently renaming the other. */
function useTopicCopy() {
  const copy = usePageText();
  return (topic: ExperienceTopic) => copy(topic.join("\n")).split("\n");
}

function ClinicalCare() {
  const copy = usePageText();
  const topicCopy = useTopicCopy();
  return (
    <section
      id="clinical"
      className="experience-clinical"
      aria-labelledby="clinical-title"
    >
      <Container className="experience-split">
        <div>
          <p className="experience-label">
            <T>{clinical.label}</T>
          </p>
          <h2 id="clinical-title">
            <T>{copy(clinical.title)}</T>
          </h2>
          <p>
            <T>{copy(clinical.intro)}</T>
          </p>
          <FacilityImage photo={photos.group} sizes={photoSizes} />
          <TextLink to="/team/kelly-caleb">
            <T>Meet our Clinical Director</T>
          </TextLink>
        </div>
        <div className="experience-groups">
          {clinical.topics.map((topic, i) => {
            const [title, body, takeaway] = topicCopy(topic);
            return (
              <details key={topic[0]} open={i === 0}>
                <summary>
                  <h3>
                    <T>{title}</T>
                  </h3>
                  <CaretDownIcon size={20} aria-hidden />
                </summary>
                <div>
                  <p>
                    <T>{body}</T>
                  </p>
                  <Takeaway text={takeaway} />
                </div>
              </details>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

function moveSelection(
  event: KeyboardEvent<HTMLButtonElement>,
  current: number,
  count: number,
  select: (i: number) => void,
) {
  const next: Record<string, number> = {
    ArrowLeft: (current + count - 1) % count,
    ArrowRight: (current + 1) % count,
    Home: 0,
    End: count - 1,
  };
  const index = next[event.key];
  if (
    typeof index !== "number" ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  event.preventDefault();
  select(index);
  event.currentTarget.parentElement
    ?.querySelectorAll("button")
    [index]?.focus({ preventScroll: true });
}

function Wellness() {
  const copy = usePageText();
  const t = useTranslate();
  const topicCopy = useTopicCopy();
  const { hash, search } = useLocation();
  const [active, setActive] = useState(0);
  useEffect(() => {
    // A saved editor preview can link to a particular group, including after login.
    const id = hash.slice(1) || new URLSearchParams(search).get("section");
    const index = wellness.areas.findIndex((area) => area.id === id);
    if (index < 0) return;
    setActive(index);
    const frame = requestAnimationFrame(() =>
      document
        .getElementById("wellness-choices")
        ?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [hash, search]);
  return (
    <section
      id="wellness"
      className="experience-wellness"
      aria-labelledby="wellness-title"
    >
      <Container>
        <header>
          <p className="experience-label">
            <T>{wellness.label}</T>
          </p>
          <h2 id="wellness-title">
            <T>{copy(wellness.title)}</T>
          </h2>
          <p>
            <T>{copy(wellness.intro)}</T>
          </p>
        </header>
        <div
          className="wellness-choices"
          id="wellness-choices"
          role="tablist"
          aria-label={t("Wellness topics")}
        >
          {wellness.areas.map((area, i) => (
            <button
              key={area.id}
              type="button"
              role="tab"
              id={area.id + "-tab"}
              aria-controls={area.id}
              aria-selected={active === i}
              tabIndex={active === i ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) =>
                moveSelection(e, i, wellness.areas.length, setActive)
              }
            >
              <T>{copy(area.title)}</T>
            </button>
          ))}
        </div>
        {wellness.areas.map((area, i) => (
          <div
            className="wellness-area"
            key={area.id}
            id={area.id}
            role="tabpanel"
            aria-labelledby={area.id + "-tab"}
            tabIndex={0}
            data-current={i === active}
          >
            <h3>
              <T>{copy(area.title)}</T>
            </h3>
            <p>
              <T>{copy(area.intro)}</T>
            </p>
            <ul role="list">
              {area.topics.map((topic) => {
                const [title, body, takeaway] = topicCopy(topic);
                return (
                  <li key={topic[0]}>
                    <h4>
                      <T>{title}</T>
                    </h4>
                    <p>
                      <T>{body}</T>
                    </p>
                    <Takeaway text={takeaway} />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className="experience-note">
          <T>{copy(wellness.note)}</T>
        </p>
      </Container>
    </section>
  );
}

const familyIcons = [ChatsCircleIcon, BookOpenIcon, HandHeartIcon, SignpostIcon];

function FamilySupport() {
  const copy = usePageText();
  const topicCopy = useTopicCopy();
  return (
    <section
      id="family"
      className="experience-family"
      aria-labelledby="family-title"
    >
      <Container className="experience-split">
        <div>
          <p className="experience-label">
            <T>{family.label}</T>
          </p>
          <h2 id="family-title">
            <T>{copy(family.title)}</T>
          </h2>
          <p>
            <T>{copy(family.intro)}</T>
          </p>
          <p>
            <T>{copy(family.body)}</T>
          </p>
          <FacilityImage photo={photos.family} sizes={photoSizes} />
        </div>
        <div className="family-practices">
          <h3>
            <T>{copy(family.subtitle)}</T>
          </h3>
          <dl>
            {family.topics.map((topic, index) => {
              const Icon = familyIcons[index];
              const [title, body] = topicCopy(topic);
              return (
                <div key={topic[0]}>
                  <dt>
                    {Icon && <Icon aria-hidden size={30} weight="duotone" />}
                    <T>{title}</T>
                  </dt>
                  <dd>
                    <T>{body}</T>
                  </dd>
                </div>
              );
            })}
          </dl>
          <p>
            <T>{copy(family.message)}</T>
          </p>
          <TextLink to="/treatment#families">
            <T>Talking with a loved one</T>
          </TextLink>
        </div>
      </Container>
    </section>
  );
}

const sessionKinds = {
  clinical: week.legend[0],
  wellness: week.legend[1],
  family: week.legend[2],
  break: "",
};

function SampleWeek() {
  const t = useTranslate();
  const copy = usePageText();
  const [selected, setSelected] = useState(0);
  const days = week.plan.map((day) =>
    copy(day.map(([name]) => name).join("\n")).split("\n"),
  );
  return (
    <section
      id="week"
      className="experience-week"
      aria-labelledby="example-title"
    >
      <Container>
        <header>
          <p className="experience-label">
            <T>{week.label}</T>
          </p>
          <h2 id="example-title">
            <T>{copy(week.title)}</T>
          </h2>
          <p>
            <T>{copy(week.intro)}</T>
          </p>
        </header>
        <ul className="session-key" role="list">
          {Object.entries(sessionKinds).map(
            ([key, label]) =>
              label && (
                <li key={key} data-kind={key}>
                  <T>{label}</T>
                </li>
              ),
          )}
        </ul>
        <div
          className="weekdays"
          role="group"
          aria-label={t("Choose a weekday")}
        >
          {week.days.map((day, i) => {
            const name = t(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={selected === i}
                aria-controls="php-sample"
                onClick={() => setSelected(i)}
                onKeyDown={(e) =>
                  moveSelection(e, i, week.days.length, setSelected)
                }
              >
                {name.slice(0, 3)}
                <span className="weekday-ending">{name.slice(3)}</span>
              </button>
            );
          })}
        </div>
        <div className="sample-plan">
          <table id="php-sample" aria-describedby="sample-note">
            <caption className="sr-only">
              <T>{week.label}</T>
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  <T>Session</T>
                </th>
                {week.days.map((day, i) => (
                  <th key={day} scope="col" data-current={i === selected}>
                    <T>{day}</T>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {week.sessions.map((slot, row) => (
                <tr key={slot}>
                  <th scope="row">
                    <T>{slot}</T>
                  </th>
                  {week.plan.map((day, i) => {
                    const kind = day[row][1];
                    return (
                      <td
                        key={week.days[i]}
                        data-current={i === selected}
                        data-kind={kind}
                      >
                        {sessionKinds[kind] && (
                          <span className="sr-only">
                            <T>{sessionKinds[kind]}</T>
                            {" · "}
                          </span>
                        )}
                        <T>{days[i][row]}</T>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="experience-note" id="sample-note">
          <T>{copy(week.note)}</T>
        </p>
        <TextLink to="/treatment/php">
          <T>Explore partial hospitalization</T>
        </TextLink>
      </Container>
    </section>
  );
}

export default function TreatmentExperience() {
  return (
    <main id="main-content" className="treatment-experience">
      <PageHero
        eyebrow={experience.eyebrow}
        title={experience.title}
        intro={experience.summary}
      />
      <ExperienceNav />
      <ClinicalCare />
      <Wellness />
      <FamilySupport />
      <SampleWeek />
      <Container className="experience-close">
        <div>
          <h2>
            <T>Take the first step.</T>
          </h2>
          <p>
            <T>
              Explore whether Swiss Behavioral Health is the right fit for you.
            </T>
          </p>
        </div>
        <div className="read-actions">
          <ButtonLink to="/admissions">
            <T>Admissions information</T>
            <ArrowRightIcon size={18} aria-hidden />
          </ButtonLink>
          <TextLink to="/">
            <T>Return to homepage</T>
          </TextLink>
        </div>
      </Container>
    </main>
  );
}
