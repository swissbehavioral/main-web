import { ArrowRightIcon, CaretDownIcon, PhoneCallIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useRef, useState } from "react";
import { detox } from "../data/care";
import { photos } from "../data/facility-photos";
import { admissions, site } from "../data/site";
import { FacilityImage } from "./facility-image";
import { LocaleLink as Link, T, useTranslate } from "./locale";
import { usePageData, usePageHeading } from "./page-copy";
import { Container } from "./ui/container";

const stepLinks = {
  "01": { label: "Speak With Admissions", to: "/speak-with-admissions" },
  "02": { label: detox.label, to: detox.path },
  "03": { label: "Verify Insurance", to: "/verify-insurance" },
  "04": { label: "Levels of Care", to: "/treatment" },
  "05": { label: "Get directions", to: "/contact#location-heading" },
} as const satisfies Record<(typeof admissions.steps)[number]["number"], { label: string; to: string }>;

function CallSteps({ steps }: { steps: typeof admissions.steps }) {
  const list = useRef<HTMLOListElement>(null);
  const [interactive, setInteractive] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Each native disclosure also works before React loads. The group control
  // mirrors their actual open state, including changes made with the keyboard.
  function syncExpanded() {
    if (list.current) setExpanded(!list.current.querySelector("details:not([open])"));
  }
  useEffect(() => {
    syncExpanded();
    setInteractive(true);
  }, []);
  function toggleAll() {
    list.current?.querySelectorAll("details").forEach((item) => {
      item.open = !expanded;
    });
    setExpanded(!expanded);
  }

  return (
    <div className="admit-steps">
      <div className="admit-steps-heading">
        <p>
          <T>What to expect</T>
        </p>
        <button
          className="read-all"
          type="button"
          hidden={!interactive}
          onClick={toggleAll}
          aria-controls="call-step-list"
        >
          <T>{expanded ? "Collapse all steps" : "Show all steps"}</T>
        </button>
      </div>
      <ol id="call-step-list" ref={list}>
        {steps.map((step, index) => {
          const link = stepLinks[step.number];
          return (
            <li key={step.number}>
              <details open={index === 0} onToggle={syncExpanded}>
                <summary>
                  <span className="admit-step-index" aria-hidden="true">
                    {step.number}
                  </span>
                  <span>
                    <T>{step.title}</T>
                  </span>
                  <CaretDownIcon size={20} weight="bold" aria-hidden="true" />
                </summary>
                <div className="admit-step-detail">
                  <p>
                    <T>{step.body}</T>
                  </p>
                  <Link className="read-link" to={link.to}>
                    <T>{link.label}</T>
                    <ArrowRightIcon size={17} aria-hidden="true" />
                  </Link>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
      <p className="admit-steps-note read-note">
        <T>{site.emergencyNote}</T>
      </p>
    </div>
  );
}

/** Shared by the homepage and the full Admissions route, each with its own CMS fields. */
export function AdmissionsSteps({ standalone = false }: { standalone?: boolean }) {
  const content = usePageData(admissions);
  const edits = usePageHeading();
  const t = useTranslate();
  const title = standalone ? (edits.title ?? content.heading) : content.heading;
  const eyebrow = standalone ? (edits.eyebrow ?? content.eyebrow) : content.eyebrow;
  const intro = standalone ? (edits.intro ?? content.intro) : content.intro;
  const Heading = standalone ? "h1" : "h2";

  return (
    <section
      id="admissions"
      className="admit-guide"
      data-admissions-page={standalone}
      aria-labelledby="call-guide-title"
    >
      <Container className="admit-guide-layout">
        <div className="admit-intro">
          <div className="admit-intro-content">
            {standalone ? (
              <nav className="admit-breadcrumb" aria-label={t("Breadcrumb")}>
                <Link to="/">
                  <T>Home</T>
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">
                  <T>{eyebrow}</T>
                </span>
              </nav>
            ) : (
              <p className="read-label">
                <T>{eyebrow}</T>
              </p>
            )}
            <Heading id="call-guide-title">
              <T>{title}</T>
            </Heading>
            <p className="read-lead">
              <T>{intro}</T>
            </p>
            {standalone && (
              <a href="#approach" className="read-link">
                <T>Our clinical approach</T>
                <CaretDownIcon aria-hidden size={18} />
              </a>
            )}
            <div className="admit-contact">
              <FacilityImage photo={photos.admissions} sizes="(max-width: 900px) 91vw, 38vw" />
              <div className="admit-contact-actions">
                <a className="admit-number" href={site.phone.href}>
                  <PhoneCallIcon size={25} weight="fill" aria-hidden="true" />
                  <span>
                    <T>{content.callout.primaryCta.label}</T>
                    <strong>{site.phone.display}</strong>
                  </span>
                </a>
                <Link className="read-link" to={content.callout.secondaryCta.to}>
                  <T>{content.callout.secondaryCta.label}</T>
                  <ArrowRightIcon size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
        <CallSteps steps={content.steps} />
      </Container>
    </section>
  );
}
