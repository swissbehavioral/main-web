import { Icon } from "../components/workspace/icon";
import { Notice, Portrait, Sheet } from "../components/workspace/ui";
import { listConversations } from "../lib/chat.server";
import { isAppwriteConfigured } from "../lib/appwrite.server";
import { openInsurance } from "../lib/insurance-crypto.server";
import { insuranceFields } from "../lib/insurance";
import { readFormData } from "../lib/security.server";
import { contactHref } from "../lib/validation";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { deletedLeadsView } from "../lib/admin-navigation";
import { formatFacilityTimestamp } from "../lib/calendar";
import { useEffect, useRef, useState } from "react";
import {
  Form,
  Link,
  data,
  redirect,
  useLocation,
  useNavigation,
  useOutletContext,
  useRevalidator,
} from "react-router";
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
    ? false
    : defaultShouldRevalidate;
}
export async function loader({ request, params }: Route.LoaderArgs) {
  const identity = await requireAdmin(request),
    lead = await getLead(params.id, { includeInsurance: false });
  if (!lead || (identity.role === "agent" && lead.assignedTo !== identity.id))
    throw new Response("Lead not found", { status: 404 });
  let insurance = null,
    insuranceError = false;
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
  const [staff, chats] = await Promise.all([
    listStaff().catch(() => null),
    lead.kind === "chat" && isAppwriteConfigured() ? listConversations(identity).catch(() => null) : [],
  ]);
  const linked = chats?.find((c) => c.leadId === lead.id);
  return data(
    {
      lead: publicLead,
      linked: linked ? { id: linked.$id, status: linked.status } : null,
      chatUnavailable: chats === null,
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
  try {
    identity = await requireAdmin(request);
  } catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data(
        {
          error:
            "Your session has expired. Your entries are still here. Copy any unsaved changes before signing in again.",
          sessionExpired: true,
        },
        { status: 401, headers: privateHeaders },
      );
    throw error;
  }
  const form = await readFormData(request),
    intent = String(form.get("intent") || "save");
  if (form.get("staffId") !== identity.id)
    return data(
      {
        error:
          "The signed-in account changed. Your action was not completed; copy any unsaved changes before signing in again.",
        sessionExpired: true,
      },
      { status: 409, headers: privateHeaders },
    );
  let lead;
  try {
    lead = await getLead(params.id, { includeInsurance: false });
  } catch {
    return data(
      { error: "The lead could not be checked. Your entries are still here; please try again." },
      { status: 503 },
    );
  }
  if (!lead)
    return data(
      { error: "This lead is no longer available. Copy your entries before leaving this page." },
      { status: 404 },
    );
  if (intent === "delete" || intent === "restore") {
    await requirePermission(request, "delete");
    if (form.get("revision") !== lead.updatedAt)
      return data(
        { error: "This record changed. Refresh before changing its status.", refresh: true },
        { status: 409 },
      );
    if (intent === "restore" && lead.status !== "deleted")
      return data(
        {
          error: "This lead is no longer in Deleted. Refresh the record to see its current status.",
          refresh: true,
        },
        { status: 409 },
      );
    if (intent === "delete" && lead.status === "deleted")
      return data(
        {
          error: "This lead is already in Deleted. Refresh the record to see its current status.",
          refresh: true,
        },
        { status: 409 },
      );
    if (intent === "delete" && form.get("confirm") !== "on")
      return data({ error: "Confirm moving this lead to Deleted." }, { status: 400 });
    try {
      const updated = await updateLead(lead.id, {
        status: intent === "delete" ? "deleted" : "new",
        deletedAt: intent === "delete" ? new Date().toISOString() : "",
        deletedBy: intent === "delete" ? identity.id : "",
      });
      if (!updated) return data({ error: "This lead is no longer available." }, { status: 404 });
    } catch {
      return data(
        { error: "We could not confirm the lead's status. Check the lead before trying again." },
        { status: 503 },
      );
    }
    return intent === "delete"
      ? redirect(deletedLeadsView(new URL(request.url).search, lead.kind))
      : data({ restored: true });
  }
  if (intent !== "save") throw new Response("Invalid action", { status: 400 });
  if (!canWork(identity.role, identity.id, lead.assignedTo) || lead.status === "deleted")
    return data(
      { error: "You cannot edit this lead. Its access or status may have changed." },
      { status: 403 },
    );
  if (String(form.get("revision") || "") !== lead.updatedAt)
    return data(
      {
        error:
          "This record changed since you opened it. Your entries are still here. Review the latest record in a separate tab, then copy any notes you need before refreshing this form.",
        refresh: true,
        conflict: true,
      },
      { status: 409 },
    );
  const status = String(form.get("status")),
    notes = String(form.get("notes") || ""),
    assignedTo = String(form.get("assignedTo") ?? lead.assignedTo ?? "");
  const verificationStatus = String(form.get("verificationStatus") || lead.verificationStatus || "pending");
  if (
    !isLeadStatus(status) ||
    status === "deleted" ||
    notes.length > 5000 ||
    !VERIFICATION_STATUSES.includes(verificationStatus as VerificationStatus)
  )
    return data({ error: "Check the status and notes (maximum 5,000 characters)." }, { status: 400 });
  if (assignedTo !== (lead.assignedTo || "")) {
    await requirePermission(request, "assign");
    try {
      if (
        lead.kind === "chat" &&
        isAppwriteConfigured() &&
        (await listConversations(identity)).some((c) => c.leadId === lead.id)
      )
        return data(
          {
            error: "Assign this lead in the linked conversation so both records stay together.",
            refresh: true,
          },
          { status: 409 },
        );
      await validateAssignee(assignedTo);
    } catch (error) {
      if (error instanceof Response) return data({ error: await error.text() }, { status: error.status });
      return data(
        {
          error:
            "Unable to check the representative right now. Your changes are still here; please try again.",
        },
        { status: 503 },
      );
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
    if (!updated)
      return data(
        { error: "This lead is no longer available. Your changes were not saved." },
        { status: 404 },
      );
  } catch {
    return data(
      {
        error:
          "We could not confirm that your changes were saved. Your entries are still here; check the lead before retrying.",
      },
      { status: 503 },
    );
  }
  return data({ saved: true });
}
export default function LeadDetail({ loaderData: d, actionData }: Route.ComponentProps) {
  const [changed, setChanged] = useState(false);
  const [reveal, setReveal] = useState(false),
    [confirming, setConfirming] = useState(false);
  useEffect(() => {
    setReveal(false);
    setConfirming(false);
    const hide = () => {
      if (document.hidden) setReveal(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [d.lead.id]);
  useEffect(() => {
    if (actionData) setConfirming(false);
  }, [actionData]);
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
    editable = canWork(d.identity.role, d.identity.id, l.assignedTo) && l.status !== "deleted";
  function refreshRecord() {
    if (!changed || window.confirm("Refreshing may discard your unsaved changes. Continue?"))
      void revalidator.revalidate().then(() => {
        setRefreshKey((key) => key + 1);
        setChanged(false);
        setClearedError(actionData);
      });
  }
  return (
    <div className="desk-record">
      <div className="desk-record-summary">
        <Portrait name={l.name} />
        <div>
          <h2>{l.name || "Website visitor"}</h2>
          <p>
            {leadKindLabels[l.kind]} · {formatFacilityTimestamp(l.createdAt)}
          </p>
        </div>
        <span className="desk-tag positive">{leadStatusLabels[l.status]}</span>
        <span className="desk-reference">Reference {l.id}</span>
      </div>
      {actionData && "restored" in actionData && (
        <Notice>{l.kind === "insurance" ? "Insurance inquiry" : "Lead"} restored to New.</Notice>
      )}
      <div className="desk-record-grid">
        <div className="desk-stack">
          <section className="desk-panel">
            <div className="desk-row-title">
              <h2>Contact &amp; submission</h2>
              {d.linked && (
                <Link
                  className="desk-link"
                  to={"/admin/chat?" + new URLSearchParams({ id: d.linked.id, status: d.linked.status })}
                >
                  Open conversation <Icon name="ArrowRight" />
                </Link>
              )}
            </div>
            <dl className="desk-facts">
              {Object.entries({
                Phone: l.phone,
                Email: l.email,
                "Preferred contact": l.preferredContact,
                "Best time": l.bestTime,
                Reason: l.reason,
                "Insurance provider": l.kind !== "insurance" ? l.insurer : undefined,
                "Contact consent": l.consent ? "Recorded" : "Not recorded",
                Source: l.source,
                "Assigned to":
                  assignee?.name ||
                  assignee?.email ||
                  (l.assignedTo ? "Assigned (name unavailable)" : "Unassigned"),
              })
                .filter(([key, value]) => key === "Email" || key === "Phone" || !!value)
                .map(([k, v]) => {
                  const href =
                    v && (k === "Phone" || k === "Email")
                      ? contactHref(k === "Phone" ? "phone" : "email", v)
                      : undefined;
                  return (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{href ? <a href={href}>{v}</a> : v || "Not provided"}</dd>
                    </div>
                  );
                })}
            </dl>
            {l.message && (
              <div className="desk-message">
                <h3>Message</h3>
                <p>{l.message}</p>
              </div>
            )}
          </section>
          {l.kind === "insurance" && (
            <section className="desk-panel">
              <div className="desk-row-title">
                <h2>Patient &amp; policy</h2>
                {(d.insurance || l.memberId) && !d.insuranceRestricted && (
                  <button
                    className="desk-link"
                    type="button"
                    aria-pressed={reveal}
                    onClick={() => setReveal((v) => !v)}
                  >
                    <Icon name={reveal ? "EyeSlash" : "Eye"} />
                    {reveal ? "Hide identifiers" : "Show identifiers"}
                  </button>
                )}
              </div>
              <dl className="desk-facts">
                <div>
                  <dt>Insurance provider</dt>
                  <dd>{l.insurer || "Not provided"}</dd>
                </div>
                {d.insurance &&
                  Object.entries(insuranceFields).map(([key, label]) => {
                    const value =
                      d.insurance?.[key as keyof typeof insuranceFields] ||
                      (key === "memberId" ? l.memberId : "");
                    const sensitive = ["patientDob", "policyholderDob", "memberId", "groupNumber"].includes(
                      key,
                    );
                    return (
                      <div key={key}>
                        <dt>{label}</dt>
                        <dd>{!value ? "Not provided" : sensitive && !reveal ? "Hidden" : value}</dd>
                      </div>
                    );
                  })}
                {!d.insurance && l.memberId && !d.insuranceRestricted && (
                  <div>
                    <dt>Member ID</dt>
                    <dd>{reveal ? l.memberId : "Hidden"}</dd>
                  </div>
                )}
              </dl>
              {d.insurance ? (
                <p className="desk-consent">
                  Coverage review authorized · {d.insurance.coverageAuthorization ? "Yes" : "Not recorded"}
                  {d.insurance.authorizationAt
                    ? " · " + formatFacilityTimestamp(d.insurance.authorizationAt)
                    : ""}
                </p>
              ) : d.insuranceRestricted ? (
                <p>Protected insurance details are available to staff with edit access.</p>
              ) : (
                <Notice error>
                  Protected insurance details could not be found or opened. Retry, or contact your
                  administrator before processing this request.
                  <br />
                  <button className="desk-link" type="button" onClick={refreshRecord} disabled={busy}>
                    {busy ? "Retrying…" : "Retry loading details"}
                  </button>
                </Notice>
              )}
            </section>
          )}
        </div>
        <section className="desk-panel desk-workflow">
          <div className="desk-row-title">
            <h2>{l.kind === "insurance" ? "Manage request" : "Manage lead"}</h2>
            {changed && (
              <span role="status" className="desk-tag">
                Unsaved changes
              </span>
            )}
          </div>
          {revalidator.state !== "idle" && <p role="status">Refreshing record…</p>}
          {(d.staffUnavailable || d.chatUnavailable) && (
            <Notice error>
              Assignment changes are unavailable. Existing assignments are retained.{" "}
              <button className="desk-link" type="button" disabled={busy} onClick={refreshRecord}>
                Retry loading
              </button>
            </Notice>
          )}
          {actionData && "error" in actionData && actionData !== clearedError && (
            <Notice error>
              <p ref={errorNotice} tabIndex={-1}>
                {"sessionExpired" in actionData &&
                actionData.sessionExpired === true &&
                workspace?.sessionExpired
                  ? "Your changes were not saved. Your entries are still here."
                  : actionData.error}
              </p>
              {"sessionExpired" in actionData &&
                actionData.sessionExpired === true &&
                !workspace?.sessionExpired && (
                  <p>
                    <Link
                      to={
                        "/admin/login?redirectTo=" + encodeURIComponent(location.pathname + location.search)
                      }
                    >
                      Sign in again
                    </Link>
                  </p>
                )}
              {"conflict" in actionData && actionData.conflict === true && (
                <p>
                  <Link
                    to={"/admin/leads/" + encodeURIComponent(l.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Review latest record in a new tab <Icon name="ArrowUpRight" />
                  </Link>
                </p>
              )}
              {"refresh" in actionData && actionData.refresh === true && (
                <button className="desk-link" type="button" disabled={busy} onClick={refreshRecord}>
                  Refresh record
                </button>
              )}
            </Notice>
          )}
          <Form
            method="post"
            key={l.id + ":" + l.updatedAt + ":" + refreshKey}
            aria-busy={busy}
            onChange={() => {
              setChanged(true);
              if (actionData && !("conflict" in actionData)) setClearedError(actionData);
            }}
          >
            <input type="hidden" name="revision" value={l.updatedAt} />
            <input type="hidden" name="staffId" value={d.identity.id} />
            <fieldset disabled={!editable || busy}>
              {l.kind === "insurance" && (
                <label className="desk-field">
                  Insurance verification
                  <select
                    name="verificationStatus"
                    defaultValue={l.verificationStatus || "pending"}
                    aria-describedby="insurance-review-help"
                  >
                    {VERIFICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {verificationLabels[s]}
                      </option>
                    ))}
                  </select>
                  <small id="insurance-review-help">
                    Record the insurer’s response here. Updating this field does not verify benefits or
                    guarantee payment.
                  </small>
                </label>
              )}
              <label className="desk-field">
                Lead status
                <select name="status" defaultValue={l.status}>
                  {LEAD_STATUSES.filter((s) => s !== "deleted" || l.status === "deleted").map((s) => (
                    <option key={s} value={s}>
                      {leadStatusLabels[s]}
                    </option>
                  ))}
                </select>
              </label>
              {can(d.identity.role, "assign") &&
                (d.linked ? (
                  <p>
                    Assignment follows the linked chat.{" "}
                    <Link
                      className="desk-link"
                      to={
                        "/admin/chat?" + new URLSearchParams({ id: d.linked.id, status: d.linked.status })
                      }
                    >
                      Manage conversation <Icon name="ArrowRight" />
                    </Link>
                  </p>
                ) : (
                  <label className="desk-field">
                    Assigned representative
                    <select
                      name="assignedTo"
                      defaultValue={l.assignedTo || ""}
                      disabled={d.staffUnavailable || d.chatUnavailable}
                    >
                      <option value="">Unassigned</option>
                      {l.assignedTo && (!assignee || assignee.role === "viewer") && (
                        <option value={l.assignedTo}>
                          {assignee
                            ? (assignee.name || assignee.email) + " (no longer assignable)"
                            : "Assigned (name unavailable)"}
                        </option>
                      )}
                      {d.staff
                        .filter((s) => s.role !== "viewer" && (s.active || s.id === l.assignedTo))
                        .map((s) => (
                          <option value={s.id} key={s.id}>
                            {s.name || s.email}
                            {s.id === d.identity.id ? " (me)" : ""}
                            {!s.active ? " (inactive)" : ""}
                          </option>
                        ))}
                    </select>
                  </label>
                ))}
              <label className="desk-field">
                Internal notes
                <textarea
                  name="notes"
                  rows={4}
                  maxLength={5000}
                  aria-describedby="lead-notes-help"
                  placeholder={editable ? "Add a follow-up note…" : "No notes yet"}
                  defaultValue={l.notes || ""}
                />
                <small id="lead-notes-help">
                  Staff only, up to 5,000 characters. Keep clinical records in the approved clinical system.
                </small>
              </label>
              {editable && (
                <button className="desk-btn" name="intent" value="save" disabled={!changed || busy}>
                  <Icon name="Check" />
                  {busy && pendingIntent === "save" ? "Saving…" : "Save changes"}
                </button>
              )}
            </fieldset>
            {!changed && actionData && "saved" in actionData && !busy && <Notice>Changes saved.</Notice>}
          </Form>
          {!editable && <p>This record is read-only for your role or its current status.</p>}
          {can(d.identity.role, "delete") && (
            <div className="desk-record-footer">
              {l.status === "deleted" ? (
                <Form method="post">
                  <input type="hidden" name="staffId" value={d.identity.id} />
                  <input type="hidden" name="revision" value={l.updatedAt} />
                  <p>
                    Moved to Deleted{l.deletedAt ? " on " + formatFacilityTimestamp(l.deletedAt) : ""}.
                    Restoring returns this record to New.
                  </p>
                  <button className="desk-btn secondary" name="intent" value="restore" disabled={busy}>
                    <Icon name="ArrowBendUpLeft" />
                    {busy && pendingIntent === "restore" ? "Restoring…" : "Restore record"}
                  </button>
                </Form>
              ) : (
                <button
                  type="button"
                  className="desk-link"
                  disabled={busy}
                  onClick={() => setConfirming(true)}
                >
                  <Icon name="Trash" />
                  Move to Deleted
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      {confirming && (
        <Sheet title="Move this record to Deleted?" onClose={() => setConfirming(false)}>
          <p>
            <strong>{l.name}</strong> will leave the active queue. You can restore the record from Deleted.
          </p>
          {changed && <p>Unsaved changes will be discarded.</p>}
          <Form method="post" className="desk-actions">
            <input type="hidden" name="staffId" value={d.identity.id} />
            <input type="hidden" name="revision" value={l.updatedAt} />
            <input type="hidden" name="confirm" value="on" />
            <button
              type="button"
              className="desk-btn secondary"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="desk-btn" name="intent" value="delete" disabled={busy}>
              {busy && pendingIntent === "delete" ? "Moving…" : "Move to Deleted"}
            </button>
          </Form>
        </Sheet>
      )}
    </div>
  );
}
