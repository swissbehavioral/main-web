import { detox, treatmentAreas } from "../data/care";
import { lazy, Suspense, useLayoutEffect, useRef } from "react";
const InsuranceDateField = lazy(() =>
  import("./date-field").then((module) => ({ default: module.DateField })),
);
import { insuranceFields } from "../lib/insurance";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { useFetcher } from "react-router";
import { contact, site } from "../data/site";
import { cn } from "../lib/cn";
import type { FieldErrors } from "../lib/validation";
import { IconCheckCircle, IconShieldCheck } from "./icons";
export type LeadFormVariant = "inquiry" | "insurance";
interface ActionResult {
  ok: boolean;
  errors?: FieldErrors;
  id?: string;
}
const inputClasses =
  "w-full rounded-xl border border-navy-900/15 bg-white px-4 py-3 text-sm text-navy-950 placeholder:text-navy-900/40 transition-colors focus:border-navy-800 focus:outline-2 focus:outline-navy-800/15";
const labelClasses =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-900/70";
const errorClasses = "mt-1.5 text-xs font-medium text-navy-700";
const reasons = [
  "Admissions",
  ...treatmentAreas.map(area => area.title),
  detox.label,
  "Levels of Care",
  "Supportive Lodging",
  "Support Beyond Treatment",
  "Insurance / Payment",
  "General Question",
] as const;
const bestTimes = ["Morning", "Afternoon", "Evening", "Any time"] as const;
/**
 * Shared lead-capture form. Posts to `/api/lead` via a fetcher so it works from
 * any page without a full navigation. One component serves both the general
 * inquiry (§Exhibit A #1/#12) and the insurance verification request (#11).
 */
export function LeadForm({
  variant = "inquiry",
  source,
  className,
}: {
  variant?: LeadFormVariant;
  source: string;
  className?: string;
}) {
  const translate = useTranslate();
  const fetcher = useFetcher<ActionResult>();
  const result = fetcher.data;
  const errors: FieldErrors = result?.ok === false ? (result.errors ?? {}) : {};
  const submitting = fetcher.state !== "idle";
  const insuranceReceived = variant === "insurance" && result?.ok === true;
  const receiptHeading = useRef<HTMLHeadingElement>(null);
  const submissionScroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!insuranceReceived) return;
    receiptHeading.current?.focus({ preventScroll: true });
    if (submissionScroll.current !== null) {
      window.scrollTo({ top: submissionScroll.current, behavior: "instant" });
    }
  }, [insuranceReceived]);

  if (result?.ok && !insuranceReceived) {
    return (
      <div
        className={cn(
          "flex h-full flex-col items-center justify-center rounded-xl border border-navy-900/10 bg-white/70 p-8 text-center sm:p-10",
          className,
        )}
      >
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-navy-800 text-cream">
          <IconCheckCircle className="h-7 w-7" />
        </span>
        <h3 className="mt-5 font-display text-2xl font-semibold text-navy-950">
          <T>
            Inquiry sent.
          </T>
        </h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-navy-900/70">
          <T>
            {
              "Thank you for reaching out. Our admissions team will follow up using the contact details you provided. This confirms receipt of your request; insurance coverage is confirmed separately after review."
            }
          </T>
        </p>
        <T>
          {result.id && (
            <p className="mt-4 text-xs text-navy-900/60">
              <T>{"Reference: "}</T>
              <T>{result.id}</T>
            </p>
          )}
        </T>
      </div>
    );
  }
  return (
    <fetcher.Form
      method="post"
      action="/api/lead"
      preventScrollReset
      onSubmit={event => {
        if (insuranceReceived || submitting) {
          event.preventDefault();
        } else if (variant === "insurance") {
          submissionScroll.current = window.scrollY;
        }
      }}
      className={cn(
        "rounded-xl border border-navy-900/10 bg-white/70 p-6 shadow-sm shadow-navy-950/5 sm:p-8",
        className,
      )}
      aria-label={translate(
        variant === "insurance"
          ? "Insurance verification request"
          : "General inquiry",
      )}
    >
      <fieldset disabled={insuranceReceived} className="lead-form-fields min-w-0 border-0 p-0">
      <input type="hidden" name="kind" value={variant} />
      <input type="hidden" name="source" value={source} />
      {/* Honeypot — bots fill this, humans never see it */}
      <input
        type="text"
        name="_hp"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <T>
        {errors.form ? (
          <p
            role="alert"
            className="mb-5 rounded-lg border border-navy-300 bg-navy-50 p-4 text-sm font-medium leading-relaxed text-navy-800"
          >
            <T>{errors.form}</T>
          </p>
        ) : null}
      </T>

      <p className="mb-6 flex items-start gap-2 text-xs leading-relaxed text-navy-900/55">
        <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
        <T>
          {variant === "insurance"
            ? "Use this form for insurance review details only. Do not include medical records, diagnoses, Social Security numbers or payment card information."
            : contact.form.note}
        </T>
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${variant}-name`} className={labelClasses}>
            <T>{"Name"}</T>{" "}
            <span aria-hidden className="text-teal-600">
              <T>{"*"}</T>
            </span>
          </label>
          <input
            id={`${variant}-name`}
            name="name"
            maxLength={120}
            type="text"
            required
            autoComplete="name"
            className={inputClasses}
            aria-invalid={errors.name ? true : undefined}
          />
          <T>
            {errors.name ? (
              <p className={errorClasses}>
                <T>{errors.name}</T>
              </p>
            ) : null}
          </T>
        </div>

        <div>
          <label htmlFor={`${variant}-phone`} className={labelClasses}>
            <T>{"Phone"}</T>{" "}
            <T>
              {variant === "insurance" ? (
                <span aria-hidden className="text-teal-600">
                  <T>{"*"}</T>
                </span>
              ) : null}
            </T>
          </label>
          <input
            id={`${variant}-phone`}
            name="phone"
            type="tel"
            required={variant === "insurance"}
            autoComplete="tel"
            className={inputClasses}
            aria-invalid={errors.phone ? true : undefined}
          />
          <T>
            {errors.phone ? (
              <p className={errorClasses}>
                <T>{errors.phone}</T>
              </p>
            ) : null}
          </T>
        </div>

        <div className={variant==="insurance"?undefined:"sm:col-span-2"}>
          <label htmlFor={`${variant}-email`} className={labelClasses}>
            <T>{"Email"}</T>{" "}
            <T>
              {variant === "insurance" ? null : (
                <span aria-hidden className="text-teal-600">
                  <T>{"*"}</T>
                </span>
              )}
            </T>
          </label>
          <input
            id={`${variant}-email`}
            name="email"
            type="email"
            required={variant !== "insurance"}
            autoComplete="email"
            className={inputClasses}
            aria-invalid={errors.email ? true : undefined}
          />
          <T>
            {errors.email ? (
              <p className={errorClasses}>
                <T>{errors.email}</T>
              </p>
            ) : null}
          </T>
        </div>

        <T>
          {variant === "insurance" ? (
            <>
              <div>
                <label htmlFor="insurance-insurer" className={labelClasses}>
                  <T>{"Insurance provider *"}</T>
                </label>
                <input
                  id="insurance-insurer"
                  name="insurer"
                  required
                  maxLength={120}
                  aria-invalid={errors.insurer ? true : undefined}
                  type="text"
                  placeholder={translate("e.g. Aetna, Cigna, Blue Cross")}
                  className={inputClasses}
                />
                <T>
                  {errors.insurer && (
                    <p className={errorClasses}>
                      <T>{errors.insurer}</T>
                    </p>
                  )}
                </T>
              </div>
              <fieldset className="insurance-detail-fields sm:col-span-2">
                <legend>
                  <T>Patient & policy details</T>
                </legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  {Object.entries(insuranceFields).map(([key, label]) => (
                    <div key={key}>
                      {!key.endsWith("Dob") && (
                        <label
                          className={labelClasses}
                          htmlFor={`insurance-${key}`}
                        >
                          <T>{label}</T>
                          {[
                            "patientName",
                            "patientDob",
                            "relationship",
                          ].includes(key)
                            ? " *"
                            : ""}
                        </label>
                      )}
                      {key.endsWith("Dob") ? (
                        <Suspense
                          fallback={
                            <div>
                              <label className={labelClasses}>
                                <T>{label}</T>
                                <input
                                  name={key}
                                  type="date"
                                  required={key === "patientDob"}
                                  max={new Date().toISOString().slice(0, 10)}
                                  className={inputClasses}
                                />
                              </label>
                            </div>
                          }
                        >
                          <InsuranceDateField
                            name={key}
                            label={`${translate(label)}${key === "patientDob" ? " *" : ""}`}
                            required={key === "patientDob"}
                            maxDate={new Date().toISOString().slice(0, 10)}
                          />
                        </Suspense>
                      ) : key === "relationship" ? (
                        <select
                          id={`insurance-${key}`}
                          name={key}
                          required
                          defaultValue=""
                          className={inputClasses}
                        >
                          <option value="" disabled>
                            <T>Select an option</T>
                          </option>
                          {[
                            ["self", "Self"],
                            ["parent", "Parent or guardian"],
                            ["spouse", "Spouse or partner"],
                            ["family", "Family member"],
                            ["representative", "Authorized representative"],
                            ["other", "Other"],
                          ].map(([v, l]) => (
                            <option key={v} value={v}>
                              <T>{l}</T>
                            </option>
                          ))}
                        </select>
                      ) : key === "planType" ? (
                        <select
                          id={`insurance-${key}`}
                          name={key}
                          defaultValue="Unknown"
                          className={inputClasses}
                        >
                          {["Unknown", "HMO", "PPO", "EPO", "POS", "Other"].map(
                            (v) => (
                              <option key={v} value={v}>
                                <T>{v}</T>
                              </option>
                            ),
                          )}
                        </select>
                      ) : (
                        <input
                          id={`insurance-${key}`}
                          name={key}
                          type={
                            key.endsWith("Dob")
                              ? "date"
                              : key === "insurancePhone"
                                ? "tel"
                                : "text"
                          }
                          max={
                            key.endsWith("Dob")
                              ? new Date().toISOString().slice(0, 10)
                              : undefined
                          }
                          maxLength={120}
                          required={["patientName", "patientDob"].includes(key)}
                          autoComplete="off"
                          className={inputClasses}
                          aria-invalid={!!errors[key]}
                          aria-describedby={
                            errors[key] ? `insurance-${key}-error` : undefined
                          }
                        />
                      )}
                      {errors[key] && (
                        <p
                          id={`insurance-${key}-error`}
                          className={errorClasses}
                        >
                          <T>{errors[key]}</T>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <p className="management-help">
                  <T>
                    If you do not have a member or group number available, leave
                    it blank and Admissions will follow up.
                  </T>
                </p>
              </fieldset>
              <label className="insurance-review-consent sm:col-span-2">
                <input type="checkbox" name="insuranceConsent" required />
                <span>
                  <T>
                    I am the patient or have permission to submit these details.
                    I authorize Swiss Behavioral Health to contact me and my
                    insurer to review coverage. Verification does not guarantee
                    coverage or payment.
                  </T>
                </span>
              </label>
              {errors.insuranceConsent && (
                <p role="alert" className={errorClasses}>
                  <T>{errors.insuranceConsent}</T>
                </p>
              )}
            </>
          ) : (
            <>
              <fieldset className="sm:col-span-2">
                <legend className={labelClasses}>
                  <T>{"Preferred contact method"}</T>
                </legend>
                <div className="flex gap-6">
                  <T>
                    {(["Phone", "Email"] as const).map((method) => (
                      <label
                        key={method}
                        className="inline-flex cursor-pointer items-center gap-2 text-sm text-navy-900"
                      >
                        <input
                          type="radio"
                          name="preferredContact"
                          value={method.toLowerCase()}
                          defaultChecked={method === "Email"}
                          className="h-4 w-4 accent-navy-800"
                        />
                        <T>{method}</T>
                      </label>
                    ))}
                  </T>
                </div>
              </fieldset>

              <div>
                <label htmlFor="inquiry-reason" className={labelClasses}>
                  <T>{"Reason for contacting SBH"}</T>{" "}
                  <span aria-hidden className="text-teal-600">
                    <T>{"*"}</T>
                  </span>
                </label>
                <select
                  id="inquiry-reason"
                  name="reason"
                  required
                  defaultValue=""
                  className={inputClasses}
                >
                  <option value="" disabled>
                    <T>{"Select a reason\u2026"}</T>
                  </option>
                  <T>
                    {reasons.map((reason) => (
                      <option key={reason} value={reason}>
                        <T>{reason}</T>
                      </option>
                    ))}
                  </T>
                </select>
              </div>

              <div>
                <label htmlFor="inquiry-best-time" className={labelClasses}>
                  <T>{"Best time to contact"}</T>
                </label>
                <select
                  id="inquiry-best-time"
                  name="bestTime"
                  defaultValue="Morning"
                  className={inputClasses}
                >
                  <T>
                    {bestTimes.map((time) => (
                      <option key={time} value={time}>
                        <T>{time}</T>
                      </option>
                    ))}
                  </T>
                </select>
              </div>
            </>
          )}
        </T>

        <div className="sm:col-span-2">
          <label htmlFor={`${variant}-message`} className={labelClasses}>
            <T>
              {variant === "insurance"
                ? "Anything we should know?"
                : "Short message"}
            </T>
          </label>
          <textarea
            id={`${variant}-message`}
            name="message"
            maxLength={2000}
            rows={4}
            className={`${inputClasses} resize-y`}
          />
        </div>
      </div>

      {variant === "insurance" && (
        <Link to="/privacy" className="insurance-privacy-link">
          <T>Read the privacy policy</T>
        </Link>
      )}
      <label className="mt-6 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-1 h-4 w-4 shrink-0 accent-navy-800"
          aria-invalid={errors.consent ? true : undefined}
        />
        <span className="text-xs leading-relaxed text-navy-900/70">
          <T>
            {variant === "insurance"
              ? "I consent to being contacted about this insurance inquiry and have read the privacy policy. This form is not for emergencies."
              : contact.form.consent}
          </T>
        </span>
      </label>
      <T>
        {errors.consent ? (
          <p className={errorClasses}>
            <T>{errors.consent}</T>
          </p>
        ) : null}
      </T>

      </fieldset>
      <div className="mt-6">
        {insuranceReceived ? (
          <section className="rounded-xl border border-teal-600/30 bg-teal-50 p-4 text-navy-950">
            <h3 ref={receiptHeading} tabIndex={-1} className="flex items-center gap-2 font-semibold">
              <IconCheckCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-teal-700" />
              <T>Verification request received.</T>
            </h3>
            <p className="mt-2 text-sm leading-relaxed">
              <T>Thank you for reaching out. Our admissions team will follow up using the contact details you provided. This confirms receipt of your request; insurance coverage is confirmed separately after review.</T>
            </p>
            {result.id && <p className="mt-2 text-sm"><T>Reference: </T>{result.id}</p>}
          </section>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-teal-700 px-7 py-3.5 text-base font-semibold text-white shadow-sm shadow-teal-900/20 transition-colors hover:bg-teal-800 disabled:cursor-wait disabled:opacity-70"
          >
            <T>
              {submitting
                ? "Sending…"
                : variant === "insurance"
                  ? "Request verification"
                  : contact.form.submitLabel}
            </T>
          </button>
        )}
      </div>
    </fetcher.Form>
  );
}
