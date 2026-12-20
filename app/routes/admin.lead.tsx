import { openInsurance } from "../lib/insurance-crypto.server";
import { insuranceFields } from "../lib/insurance";
import { readFormData } from "../lib/security.server";
import { contactHref } from "../lib/validation";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { deletedLeadsView } from "../lib/admin-navigation";
import { formatFacilityTimestamp } from "../lib/calendar";
import { useEffect, useRef, useState } from "react";
import { Form, Link, data, redirect, useLocation, useNavigation, useOutletContext, useRevalidator } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";
import { requireAdmin, requirePermission } from "../lib/auth.server";
import { getLead, updateLead } from "../lib/leads.server";
import { listStaff, validateAssignee } from "../lib/staff.server";
import { can, canWork } from "../lib/permissions";
import {
  LEAD_STATUSES,
  isLeadStatus,
  leadKindLabels,
  leadStatusLabels,
  VERIFICATION_STATUSES,
  verificationLabels,
  type VerificationStatus,
} from "../lib/leads.types";
import { sameOrigin, privateHeaders } from "../lib/security.server";
import type { Route } from "./+types/admin.lead";
export function meta() {
  return [{ title: "Inquiry details | SBH Admin" }];
}
// Keep the user's unsaved form mounted when a save fails, including conflicts.
export function shouldRevalidate({ actionResult, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return actionResult && typeof actionResult === "object" && "error" in actionResult
    ? false : defaultShouldRevalidate;
}
export async function loader({ request, params }: Route.LoaderArgs) {
  const identity = await requireAdmin(request),
    lead = await getLead(params.id, { includeInsurance: false });
  if (!lead || (identity.role === "agent" && lead.assignedTo !== identity.id))
    throw new Response("Lead not found", { status: 404 });
  let insurance = null, insuranceError = false;
  if (lead.kind === "insurance" && identity.role !== "viewer") {
    try {
      const protectedLead = await getLead(params.id);
      if (protectedLead && identity.role === "agent" && protectedLead.assignedTo !== identity.id)
        throw new Response("Lead not found", { status: 404 });
      if (protectedLead?.insuranceDetails) insurance = openInsurance(protectedLead.insuranceDetails);
      else insuranceError = true;
    } catch (error) {
      if (error instanceof Response) throw error;
      insuranceError = true;
    }
  }
  const { insuranceDetails, memberId, ...safeLead } = lead;
  const publicLead = { ...safeLead, memberId: identity.role === "viewer" ? undefined : memberId };
  const insuranceRestricted = lead.kind === "insurance" && identity.role === "viewer";
  const staff = await listStaff().catch(() => null);
  return data(
    {
      lead: publicLead,
      insurance,
      insuranceError,
      insuranceRestricted,
      identity,
      staff: staff ?? [],
      staffUnavailable: staff === null,
    },
    { headers: privateHeaders },
  );
}
export async function action({ request, params }: Route.ActionArgs) {
  sameOrigin(request);
  let identity: Awaited<ReturnType<typeof requireAdmin>>;
  try { identity = await requireAdmin(request); }
  catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data({ error: "Your session has expired. Your entries are still here. Copy any unsaved changes before signing in again.", sessionExpired: true }, { status: 401, headers: privateHeaders });
    throw error;
  }
  const form = await readFormData(request),
    intent = String(form.get("intent") || "save");
  if (form.get("staffId") !== identity.id)
    return data({ error: "The signed-in account changed. Your action was not completed; copy any unsaved changes before signing in again.", sessionExpired: true }, { status: 409, headers: privateHeaders });
  let lead;
  try {
    lead = await getLead(params.id);
  } catch {
    return data({ error: "The lead could not be checked. Your entries are still here; please try again." }, { status: 503 });
  }
  if (!lead) return data({ error: "This lead is no longer available. Copy your entries before leaving this page." }, { status: 404 });
  if (intent === "delete" || intent === "restore") {
    await requirePermission(request, "delete");
    if (intent === "restore" && lead.status !== "deleted")
      return data({ error: "This lead is no longer in Deleted. Refresh the record to see its current status.", refresh: true }, { status: 409 });
    if (intent === "delete" && lead.status === "deleted")
      return data({ error: "This lead is already in Deleted. Refresh the record to see its current status.", refresh: true }, { status: 409 });
    if (intent === "delete" && form.get("confirm") !== "on")
      return data(
        { error: "Confirm moving this lead to Deleted." },
        { status: 400 },
      );
    try {
      const updated = await updateLead(lead.id, {
        status: intent === "delete" ? "deleted" : "new",
        deletedAt: intent === "delete" ? new Date().toISOString() : "",
        deletedBy: intent === "delete" ? identity.id : "",
      });
      if (!updated) return data({ error: "This lead is no longer available." }, { status: 404 });
    } catch {
      return data({ error: "We could not confirm the lead's status. Check the lead before trying again." }, { status: 503 });
    }
    return intent === "delete"
      ? redirect(deletedLeadsView(new URL(request.url).search, lead.kind))
      : data({ restored: true });
  }
  if (intent !== "save") throw new Response("Invalid action", { status: 400 });
  if (
    !canWork(identity.role, identity.id, lead.assignedTo) ||
    lead.status === "deleted"
  )
    return data({ error: "You cannot edit this lead. Its access or status may have changed." }, { status: 403 });
  if (String(form.get("revision") || "") !== lead.updatedAt)
    return data({ error: "This record changed since you opened it. Your entries are still here. Review the latest record in a separate tab, then copy any notes you need before refreshing this form.", refresh: true, conflict: true }, { status: 409 });
  const status = String(form.get("status")),
    notes = String(form.get("notes") || ""),
    assignedTo = String(form.get("assignedTo") ?? lead.assignedTo ?? "");
  const verificationStatus = String(
    form.get("verificationStatus") || lead.verificationStatus || "pending",
  );
  if (
    !isLeadStatus(status) ||
    status === "deleted" ||
    notes.length > 5000 ||
    !VERIFICATION_STATUSES.includes(verificationStatus as VerificationStatus)
  )
    return data(
      { error: "Check the status and notes (maximum 5,000 characters)." },
      { status: 400 },
    );
  if (assignedTo !== (lead.assignedTo || "")) {
    await requirePermission(request, "assign");
    try {
      await validateAssignee(assignedTo);
    } catch (error) {
      if (error instanceof Response) return data({ error: await error.text() }, { status: error.status });
      return data({ error: "Unable to check the representative right now. Your changes are still here; please try again." }, { status: 503 });
    }
  }
  try {
    const updated = await updateLead(lead.id, {
      status,
      notes,
      assignedTo,
      ...(lead.kind === "insurance"
        ? { verificationStatus: verificationStatus as VerificationStatus }
        : {}),
    });
    if (!updated) return data({ error: "This lead is no longer available. Your changes were not saved." }, { status: 404 });
  } catch {
    return data({ error: "We could not confirm that your changes were saved. Your entries are still here; check the lead before retrying." }, { status: 503 });
  }
  return data({ saved: true });
}
export default function LeadDetail({
  loaderData: d,
  actionData,
}: Route.ComponentProps) {
  const [changed, setChanged] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [clearedError, setClearedError] = useState<typeof actionData>();
  const revalidator = useRevalidator();
  const location = useLocation();
  const workspace = useOutletContext<{ sessionExpired: boolean } | undefined>();
  const errorNotice = useRef<HTMLParagraphElement>(null);
  useUnsavedChanges(changed);
  useEffect(() => setChanged(false), [d.lead.id]);
  useEffect(() => {
    if (actionData && "saved" in actionData) setChanged(false);
    if (actionData && "error" in actionData) errorNotice.current?.focus();
  }, [actionData]);
  const l = d.lead,
    assignee = d.staff.find((staff) => staff.id === l.assignedTo),
    navigation = useNavigation(),
    busy = navigation.state !== "idle" || revalidator.state !== "idle",
    pendingIntent = navigation.formMethod === "POST" ? navigation.formData?.get("intent") || "save" : null,
    editable =
      canWork(d.identity.role, d.identity.id, l.assignedTo) &&
      l.status !== "deleted";
  function refreshRecord() {
    if (!changed || window.confirm("Refreshing may discard your unsaved changes. Continue?"))
      void revalidator.revalidate().then(() => { setRefreshKey(key => key + 1); setChanged(false); setClearedError(actionData); });
  }
  return (
    <div className="management">
      <div className="management-heading">
        <div>
          <h2>{l.name}</h2>
          <p>
            {leadKindLabels[l.kind]} · {leadStatusLabels[l.status]}
          </p>
        </div>
      </div>
      {actionData && "restored" in actionData && <p role="status" className="management-success">{l.kind === "insurance" ? "Insurance inquiry" : "Lead"} restored to New.</p>}
      <div className={`management-columns lead-detail-layout ${d.insurance || d.insuranceError || d.insuranceRestricted ? "has-insurance" : ""}`}>
        <section className="management-card lead-contact-panel">
          <h3>Contact & submission</h3>
          <dl className="management-details">
            {Object.entries({
              Received: formatFacilityTimestamp(l.createdAt),
              Email: l.email,
              Phone: l.phone,
              "Preferred contact": l.preferredContact,
              "Best time": l.bestTime,
              Reason: l.reason,
              "Insurance provider": l.insurer,
              "Member ID": l.memberId,
              Consent: l.consent ? "Yes" : "No",
              Source: l.source,
              "Assigned to": assignee?.name || assignee?.email || (l.assignedTo ? "Assigned (name unavailable)" : "Unassigned"),
            }).filter(([key, value]) => !["Preferred contact", "Best time", "Reason", "Insurance provider", "Member ID", "Source"].includes(key) || Boolean(value)).map(([k, v]) => (
              <div key={k} className={k === "Email" ? "lead-contact-email" : k === "Received" ? "lead-contact-received" : undefined}>
                <dt>{k}</dt>
                <dd>{v && (k === "Email" || k === "Phone") && contactHref(k === "Email" ? "email" : "phone", v)
                  ? <a href={contactHref(k === "Email" ? "email" : "phone", v)}>{v}</a>
                  : v || "Not provided"}</dd>
              </div>
            ))}
          </dl>
          {l.message && (
            <>
              <h3>Visitor message</h3>
              <p className="pre-wrap">{l.message}</p>
            </>
          )}
          <small>Reference: {l.id}</small>
        </section>
        {(d.insurance || d.insuranceError || d.insuranceRestricted) && (
          <section className="management-card lead-policy-panel">
            <h3>Insurance review details</h3>
            {d.insurance ? (
              <>
                <dl className="management-details">
                  {Object.entries(insuranceFields).map(([key, label]) => (
                    <div key={key}>
                      <dt>{label}</dt>
                      <dd>{d.insurance?.[key as keyof typeof insuranceFields] || "Not provided"}</dd>
                    </div>
                  ))}
                </dl>
                <p className="management-help">
                  Coverage review authorized:{" "}
                  {d.insurance.coverageAuthorization ? "Yes" : "Not recorded"}
                  {d.insurance.authorizationAt
                    ? ` · ${formatFacilityTimestamp(d.insurance.authorizationAt)}`
                    : ""}
                </p>
              </>
            ) : d.insuranceRestricted ? (
              <p>Protected insurance details are available to staff with edit access.</p>
            ) : (
              <div role="alert">
                <p>Protected insurance details could not be found or opened. Retry, or contact your administrator before processing this request.</p>
                <button type="button" className="admin-button secondary" disabled={busy} onClick={refreshRecord}>{revalidator.state === "idle" ? "Retry loading details" : "Retrying…"}</button>
              </div>
            )}
          </section>
        )}
        <section className="management-card lead-workflow-panel">
          <h3>{l.kind === "insurance" ? "Inquiry workflow" : "Lead workflow"}</h3>
          {revalidator.state !== "idle" && <p role="status" className="management-help">Refreshing record…</p>}
          {d.staffUnavailable && <div role="status" className="management-error"><p>Staff names and assignment changes are temporarily unavailable. Existing assignments are retained.</p><button type="button" className="admin-button secondary" disabled={busy} onClick={refreshRecord}>{revalidator.state === "idle" ? "Retry loading" : "Retrying…"}</button></div>}
          {actionData && "error" in actionData && actionData !== clearedError && (
            <div className="management-error"><p ref={errorNotice} tabIndex={-1} role="alert">{"sessionExpired" in actionData && actionData.sessionExpired === true && workspace?.sessionExpired ? "Your changes were not saved. Your entries are still here." : actionData.error}</p>{"sessionExpired" in actionData && actionData.sessionExpired === true && !workspace?.sessionExpired && <p><Link to={`/admin/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`}>Sign in again</Link></p>}{"conflict" in actionData && actionData.conflict === true && <p><Link to={`/admin/leads/${encodeURIComponent(l.id)}`} target="_blank" rel="noopener noreferrer">Review latest record in a new tab ↗<span className="sr-only"> (opens in a new tab)</span></Link></p>}{"refresh" in actionData && actionData.refresh === true && <button type="button" className="admin-button secondary" disabled={busy} onClick={refreshRecord}>{revalidator.state === "idle" ? "Refresh record" : "Refreshing…"}</button>}</div>
          )}
          <Form method="post" key={`${l.updatedAt}:${refreshKey}`} className="management-form" aria-busy={busy} onChange={() => setChanged(true)}>
            <input type="hidden" name="revision" value={l.updatedAt} />
            <input type="hidden" name="staffId" value={d.identity.id} />
            <fieldset disabled={!editable || busy}>
              <label>
                Status
                <select name="status" defaultValue={l.status}>
                  {LEAD_STATUSES.filter((s) => s !== "deleted").map((s) => (
                    <option key={s} value={s}>
                      {leadStatusLabels[s]}
                    </option>
                  ))}
                </select>
              </label>
              {can(d.identity.role, "assign") && (
                <label>
                  Assigned representative
                  <select name="assignedTo" defaultValue={l.assignedTo || ""} disabled={d.staffUnavailable}>
                    <option value="">Unassigned</option>
                    {l.assignedTo && (!assignee || assignee.role === "viewer") && <option value={l.assignedTo}>{assignee ? `${assignee.name || assignee.email} (no longer assignable)` : "Assigned (name unavailable)"}</option>}
                    {d.staff
                      .filter(
                        (s) =>
                          s.role !== "viewer" &&
                          (s.active || s.id === l.assignedTo),
                      )
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name || s.email}
                          {!s.active ? " (inactive)" : ""}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {l.kind === "insurance" && (
                <label>
                  Insurance verification
                  <select
                    name="verificationStatus"
                    aria-describedby="insurance-review-help"
                    defaultValue={l.verificationStatus || "pending"}
                  >
                    {VERIFICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {verificationLabels[s]}
                      </option>
                    ))}
                  </select>
                  <p id="insurance-review-help" className="management-help">
                    Record the outcome after checking with the insurer. This
                    site does not automatically confirm benefits or guarantee
                    payment.
                  </p>
                </label>
              )}
              <label>
                Internal notes
                <textarea
                  name="notes"
                  rows={4}
                  maxLength={5000}
                  aria-describedby="lead-notes-help"
                  placeholder="Add a follow-up note…"
                  defaultValue={l.notes || ""}
                />
              </label>
              <p id="lead-notes-help" className="management-help">
                Staff only, up to 5,000 characters. Keep clinical records in the approved clinical system.
              </p>
              {editable && (
                <button className="admin-button" name="intent" value="save">
                  {busy && pendingIntent === "save" ? "Saving…" : "Save changes"}
                </button>
              )}
            </fieldset>
            {changed ? (
              <p className="management-help" role="status">Unsaved changes</p>
            ) : actionData && "saved" in actionData && !busy ? (
              <p role="status" className="management-success">Changes saved.</p>
            ) : null}
          </Form>
          {!editable && (
            <p className="management-help">
              This record is read-only for your role or its current status.
            </p>
          )}
          {can(d.identity.role, "delete") && (
            <Form method="post" className="management-danger" onSubmit={event => {
              if (changed && !window.confirm("Unsaved changes will be lost. Continue?")) event.preventDefault();
            }}>
              <input type="hidden" name="staffId" value={d.identity.id} />
              {l.status === "deleted" ? (
                <>
                  <p>
                    Deleted{" "}
                    {l.deletedAt ? formatFacilityTimestamp(l.deletedAt) : ""}.
                    Restore returns this {l.kind === "insurance" ? "inquiry" : "lead"} to New.
                  </p>
                  <button
                    className="admin-button secondary"
                    name="intent"
                    value="restore"
                    disabled={busy}
                  >
                    {busy && pendingIntent === "restore" ? "Restoring…" : l.kind === "insurance" ? "Restore inquiry" : "Restore lead"}
                  </button>
                </>
              ) : (
                <>
                  <label className="check-label">
                    <input type="checkbox" name="confirm" required />
                    Move this {l.kind === "insurance" ? "inquiry" : "lead"} to the Deleted view
                  </label>
                  <button
                    className="admin-button danger"
                    name="intent"
                    value="delete"
                    disabled={busy}
                  >
                    {busy && pendingIntent === "delete" ? "Moving to Deleted…" : l.kind === "insurance" ? "Delete inquiry" : "Delete lead"}
                  </button>
                </>
              )}
            </Form>
          )}
        </section>
      </div>
    </div>
  );
}
