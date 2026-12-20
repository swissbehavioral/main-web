import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {listLeads} from "../lib/leads.server";
import {listConversations} from "../lib/chat.server";
import {staffDeletionError} from "../lib/staff-deletion";
import { staffMatches } from "../lib/staff-search";
import { readFormData } from "../lib/security.server";
import { Form, Link, data, useFetcher, useFetchers, useNavigation, useRevalidator } from "react-router";
import { requirePermission } from "../lib/auth.server";
import { appwriteAuthEnabled, getUsers } from "../lib/appwrite.server";
import { createStaff, listStaff, StaffCreationCleanupError } from "../lib/staff.server";
import {
  MANAGED_STAFF_ROLES,
  STAFF_ROLES,
  canResetStaffPassword,
  roleLabels,
  roleFromLabels,
} from "../lib/permissions";
import { sameOrigin, privateHeaders } from "../lib/security.server";
import { isEmail } from "../lib/validation";
import type { Route } from "./+types/admin.staff";
export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requirePermission(request, "staff");
  const staff = await listStaff().catch(() => null);
  return data(
    { staff: staff ?? [], staffUnavailable: staff === null, enabled: appwriteAuthEnabled, actorId: identity.id, actorRole: identity.role },
    { headers: privateHeaders },
  );
}
export async function action({ request }: Route.ActionArgs) {
  sameOrigin(request);
  let identity: Awaited<ReturnType<typeof requirePermission>>;
  try { identity = await requirePermission(request, "staff"); }
  catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data({ error: "Your session has ended. The staff action was not completed. Sign in again to continue.", sessionExpired: true }, { status: 401, headers: privateHeaders });
    throw error;
  }
  if (!appwriteAuthEnabled)
    return data(
      { error: "Staff account management is temporarily unavailable." },
      { status: 400 },
    );
  const form = await readFormData(request),
    intent = String(form.get("intent")),
    role = MANAGED_STAFF_ROLES.find(value => value === form.get("role"));
  if (form.get("actorId") !== identity.id)
    return data({ error: "The signed-in account changed. The staff action was not completed. Sign in again to continue.", sessionExpired: true }, { status: 409, headers: privateHeaders });
  try {
    if (intent === "create") {
      const name = String(form.get("name") || "").trim(),
        email = String(form.get("email") || "").trim(),
        password = String(form.get("password") || "");
      if (
        name.length < 2 ||
        name.length > 128 ||
        !isEmail(email) ||
        email.length > 254 ||
        password.length < 12 ||
        password.length > 256 ||
        !role
      )
        return data(
          {
            error:
              "Enter a name, valid email, role, and password of 12–256 characters.",
          },
          { status: 400 },
        );
      await createStaff({ name, email, password, role });
      return data({
        success:
          "Staff account created. Share the credentials through your approved secure channel.",
      });
    }
    const id = String(form.get("id") || "");
    if (!id || !["name", "update", "password", "delete"].includes(intent))
      return data({ error: "Choose a staff account and action." }, { status: 400 });
    const user = await getUsers().get({ userId: id });
    const targetRole = roleFromLabels(user.labels);
    if (!targetRole)
      return data({ error: "Staff account not found." }, { status: 404 });
    if (targetRole === "superadmin") {
      return data({ error: "Super Admin accounts are managed in Appwrite." }, { status: 403 });
    }
    if(intent==='name') {
      const name=String(form.get('name')||'').trim();if(name.length<2||name.length>128)return data({error:'Enter a name of 2–128 characters.'},{status:400});
      await getUsers().updateName({userId:id,name});return data({success:'Staff name updated.'});
    }
    if (intent === "delete") {
      const confirmation = {
        actorId: identity.id,
        targetId: id,
        email: user.email,
        confirmation: String(form.get("confirmEmail") || ""),
        confirmed: form.get("confirmDelete") === "on",
      };
      const invalid = staffDeletionError({ ...confirmation, assigned: false });
      if (invalid) return data({ error: invalid }, { status: 400 });
      const [leads, chats] = await Promise.all([listLeads(), listConversations(identity)]);
      const assignedLeads = leads.filter(lead => lead.assignedTo === id);
      const assignedChats = chats.filter(chat => chat.assignedTo === id);
      const error = staffDeletionError({
        ...confirmation,
        assigned: assignedLeads.length > 0 || assignedChats.length > 0,
      });
      if (error) return data({ error, handover: {
        id,
        leads: assignedLeads.filter(lead => lead.kind !== "insurance" && lead.status !== "deleted").length,
        deletedLeads: assignedLeads.filter(lead => lead.kind !== "insurance" && lead.status === "deleted").length,
        insurance: assignedLeads.filter(lead => lead.kind === "insurance" && lead.status !== "deleted").length,
        deletedInsurance: assignedLeads.filter(lead => lead.kind === "insurance" && lead.status === "deleted").length,
        chats: assignedChats.filter(chat => chat.status !== "deleted").length,
        deletedChats: assignedChats.filter(chat => chat.status === "deleted").length,
      } }, { status: 400 });
      await getUsers().delete({ userId: id });
      return data({ success: "Staff account deleted. The account can no longer sign in." });
    }
    if (intent === "update") {
      if (id === identity.id || targetRole === "admin") {
        return data({ error: "Administrator role and access changes are managed in Appwrite." }, { status: 403 });
      }
      if (!role)
        return data({ error: "Choose a valid role." }, { status: 400 });
      if (form.get("originalRole") !== targetRole || form.get("originalActive") !== String(user.status))
        return data({ error: "This account’s role or access changed since you opened it. Refresh the staff list and review the current settings before saving.", refresh: true }, { status: 409, headers: privateHeaders });
      const active = form.get("active") === "on";
      if (role === targetRole && active === user.status)
        return data({ success: "No access changes to save. Existing sessions remain signed in." });
      await getUsers().updateLabels({
        userId: id,
        labels: [
          ...user.labels.filter((label) => !STAFF_ROLES.some(staffRole => label === `sbh${staffRole}`)),
          `sbh${role}`,
        ],
      });
      try {
        await getUsers().updateStatus({ userId: id, status: active });
      } catch {
        try { await getUsers().deleteSessions({ userId: id }); } catch {}
        return data({ error: `The role changed, but account status could not be updated. Check the account and its sessions in Appwrite before retrying. Account: ${user.email}.`, partial: true }, { status: 503 });
      }
      // Force old browser/realtime sessions to re-authenticate after any access change.
      try { await getUsers().deleteSessions({ userId: id }); }
      catch { return data({ error: `Role and account status changed, but existing sessions could not be signed out. Revoke the sessions in Appwrite. Account: ${user.email}.`, partial: true }, { status: 503 }); }
      return data({
        success:
          "Staff access updated; existing sessions have been signed out.",
      });
    }
    if (intent === "password") {
      if (id === identity.id || !canResetStaffPassword(identity.role, targetRole)) {
        return data({ error: "Only a Super Admin can reset another administrator’s password." }, { status: 403 });
      }
      const password = String(form.get("password") || "");
      if (password.length < 12 || password.length > 256)
        return data(
          { error: "Use a password of 12–256 characters." },
          { status: 400 },
        );
      await getUsers().updatePassword({ userId: id, password });
      try { await getUsers().deleteSessions({ userId: id }); }
      catch { return data({ error: `The password changed, but existing sessions could not be signed out. Revoke the sessions in Appwrite. Account: ${user.email}.`, passwordChanged: true }, { status: 503 }); }
      return data({
        success: "Password changed and existing sessions signed out.",
      });
    }
    return data({ error: "Unknown action." }, { status: 400 });
  } catch (e) {
    if (e instanceof StaffCreationCleanupError)
      return data({ error: `The role assignment could not be confirmed and cleanup failed. The account may still exist; check its access in Appwrite before retrying. Account: ${String(form.get("email") || "").trim()}.`, partial: true }, { status: 503 });
    const code = (e as { code?: number }).code;
    return data(
      {
        error:
          code === 409
            ? "An account with this email already exists."
            : code === 401 || code === 403
              ? "The staff service rejected this operation. Ask the account owner to check the Appwrite API key permissions."
              : code === 404
                ? "The account or its assignment records could not be found. Refresh the page and try again."
                : "The staff action could not be completed. Please try again or contact the account owner.",
      },
      { status: 400 },
    );
  }
}
function StaffAccessForm({ id, actorId, initialRole, initialActive, busy }: {
  id: string;
  actorId: string;
  initialRole: (typeof MANAGED_STAFF_ROLES)[number];
  initialActive: boolean;
  busy: boolean;
}) {
  const [role, setRole] = useState(initialRole);
  const [active, setActive] = useState(initialActive);
  const changed = role !== initialRole || active !== initialActive;
  return <Form method="post" className="management-form">
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="actorId" value={actorId} />
    <input type="hidden" name="intent" value="update" />
    <input type="hidden" name="originalRole" value={initialRole} />
    <input type="hidden" name="originalActive" value={String(initialActive)} />
    <fieldset disabled={busy}>
      <label>Role<select name="role" value={role} onChange={event => setRole(event.target.value as typeof role)}>
        {MANAGED_STAFF_ROLES.map(option => <option key={option} value={option}>{roleLabels[option]}</option>)}
      </select></label>
      <label className="check-label"><input type="checkbox" name="active" checked={active} onChange={event => setActive(event.target.checked)} />Account enabled</label>
      <p className="management-help">Saving an access change signs this account out of existing sessions.</p>
      <button className="admin-button secondary" type="submit" disabled={!changed}>Save access</button>
    </fieldset>
  </Form>;
}
function StaffCredentialForm({
  intent,
  staffId,
  actorId,
  label,
  pendingLabel,
  disabled,
  onPartial,
  children,
}: {
  intent: "create" | "password";
  staffId?: string;
  actorId: string;
  label: string;
  pendingLabel: string;
  disabled: boolean;
  onPartial: (message: string) => void;
  children: ReactNode;
}) {
  const fetcher = useFetcher<typeof action>();
  const formRef = useRef<HTMLFormElement>(null);
  const [edited, setEdited] = useState(false);
  const pending = fetcher.state !== "idle";
  const result = fetcher.data;
  useEffect(() => {
    if (!pending && result && ("success" in result || "passwordChanged" in result)) formRef.current?.reset();
  }, [pending, result]);
  useEffect(() => {
    if (!pending && result && "error" in result && ("passwordChanged" in result || "partial" in result)) onPartial(result.error);
  }, [pending, result, onPartial]);

  return (
    <fetcher.Form ref={formRef} method="post" className="management-form staff-credential-form" aria-busy={pending} onChange={() => setEdited(true)} onSubmit={() => setEdited(false)}>
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="actorId" value={actorId} />
      {staffId && <input type="hidden" name="id" value={staffId} />}
      <fieldset disabled={disabled || pending}>{children}</fieldset>
      <button
        className={intent === "create" ? "admin-button" : "admin-button secondary"}
        type="submit"
        disabled={disabled || pending}
      >
        {pending ? pendingLabel : label}
      </button>
      {!pending && !edited && result && !("passwordChanged" in result) && !("partial" in result) && (
        "success" in result
          ? <p className="management-success" role="status">{result.success}</p>
          : <p className="management-error" role="alert">{result.error}{"sessionExpired" in result && result.sessionExpired === true && <> <Link to="/admin/login?redirectTo=%2Fadmin%2Fstaff">Sign in again</Link></>}</p>
      )}
    </fetcher.Form>
  );
}

export default function Staff({
  loaderData: d,
  actionData,
}: Route.ComponentProps) {
  const navigation = useNavigation(), fetchers = useFetchers();
  const busy = navigation.state !== "idle" || fetchers.some(fetcher => fetcher.state !== "idle");
  const revalidator = useRevalidator();
  const [query, setQuery] = useState("");
  const [partialWarnings, setPartialWarnings] = useState<string[]>([]);
  const addPartialWarning = useCallback((message: string) => {
    setPartialWarnings(warnings => warnings.includes(message) ? warnings : [...warnings, message]);
  }, []);
  const matches = d.staff.filter(member => staffMatches(member, query));
  const handover = actionData && "handover" in actionData ? actionData.handover as { id: string; leads: number; deletedLeads: number; insurance: number; deletedInsurance: number; chats: number; deletedChats: number } | undefined : undefined;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (actionData && "partial" in actionData && actionData.partial === true && "error" in actionData) addPartialWarning(actionData.error);
    if (actionData) feedback.current?.focus();
  }, [actionData, addPartialWarning]);
  return (
    <div className="management staff-workbench">
      {busy && <p role="status" className="management-help">Updating staff account…</p>}
      {d.staffUnavailable && <div className="management-error" role="status"><p>The staff directory is temporarily unavailable. Account creation is paused until it can be checked.</p><button type="button" className="admin-button secondary" disabled={busy || revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Retry loading" : "Retrying…"}</button></div>}
      {(actionData || partialWarnings.length > 0) && (
        <div ref={feedback} tabIndex={-1}>
          {actionData && "error" in actionData && !("partial" in actionData) && <div role="alert" className="management-error"><p>{actionData.error}</p>{"refresh" in actionData && actionData.refresh === true && <button type="button" className="admin-button secondary" disabled={busy || revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Refresh staff list" : "Refreshing…"}</button>}{"sessionExpired" in actionData && actionData.sessionExpired === true && <p><Link to="/admin/login?redirectTo=%2Fadmin%2Fstaff">Sign in again</Link></p>}{handover && <nav className="staff-handover-links" aria-label="Outstanding assignments">{([
            [handover.leads, "active lead", "active leads", `/admin/leads?assignedTo=${encodeURIComponent(handover.id)}`],
            [handover.deletedLeads, "deleted lead", "deleted leads", `/admin/leads?status=deleted&assignedTo=${encodeURIComponent(handover.id)}`],
            [handover.insurance, "active insurance inquiry", "active insurance inquiries", `/admin/insurance?assignedTo=${encodeURIComponent(handover.id)}`],
            [handover.deletedInsurance, "deleted insurance inquiry", "deleted insurance inquiries", `/admin/insurance?status=deleted&assignedTo=${encodeURIComponent(handover.id)}`],
            [handover.chats, "active conversation", "active conversations", `/admin/chat?status=all&queue=${encodeURIComponent(`staff:${handover.id}`)}`],
            [handover.deletedChats, "conversation in Trash", "conversations in Trash", `/admin/chat?status=deleted&queue=${encodeURIComponent(`staff:${handover.id}`)}`],
          ] as const).filter(([count]) => count > 0).map(([count, singular, plural, to]) => <Link key={to} to={to}>{count} {count === 1 ? singular : plural} →</Link>)}</nav>}</div>}
          {actionData && "success" in actionData && <p role="status" className="management-success">{actionData.success}</p>}
          {partialWarnings.map(warning => <div key={warning} role="alert" className="management-error"><p>{warning}</p><button type="button" className="admin-button secondary" disabled={busy || revalidator.state !== "idle"} onClick={() => void revalidator.revalidate()}>{revalidator.state === "idle" ? "Refresh staff list" : "Refreshing…"}</button> <button type="button" className="admin-button secondary" onClick={() => setPartialWarnings(warnings => warnings.filter(item => item !== warning))}>Dismiss</button></div>)}
        </div>
      )}
      {d.enabled && (
        <details className="management-card staff-create" id="create-staff">
          <summary>Create a staff account</summary>
          <StaffCredentialForm actorId={d.actorId} intent="create" label="Create account" pendingLabel="Creating account…" disabled={busy || d.staffUnavailable} onPartial={addPartialWarning}>
            <label>
              Full name
              <input name="name" required minLength={2} maxLength={128} aria-describedby="staff-name-help" />
              <small id="staff-name-help">Use 2–128 characters.</small>
            </label>
            <label>
              Email
              <input name="email" type="email" required maxLength={254} />
            </label>
            <label>
              Initial password
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={256}
                autoComplete="new-password"
                aria-describedby="initial-password-help"
              />
            </label>
            <label>
              Role
              <select name="role" defaultValue="agent">
                {MANAGED_STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {roleLabels[r]}
                  </option>
                ))}
              </select>
            </label>
            <p id="initial-password-help" className="management-help">Use 12–256 characters for the initial password.</p>
          </StaffCredentialForm>
        </details>
      )}
      <section className="staff-directory" aria-labelledby="staff-directory-title">
        <header className="staff-directory-toolbar">
          <div>
            <h2 id="staff-directory-title">Staff directory</h2>
            <p role="status">{d.staffUnavailable ? "Directory unavailable" : `${matches.length} of ${d.staff.length} accounts`}</p>
          </div>
          <label>
            Find staff
            <input type="search" value={query} disabled={busy || d.staffUnavailable} onChange={event => setQuery(event.target.value)} placeholder="Name, email, role or status" />
          </label>
        </header>
        <div className="staff-directory-labels" aria-hidden="true"><span>Account</span><span>Role</span><span>Access</span><span /></div>
        {matches.map(s => {
          const canEditAccess = d.enabled && s.role !== "admin" && s.role !== "superadmin";
          const canReset = d.enabled && s.id !== d.actorId && canResetStaffPassword(d.actorRole, s.role);
          return (
          <details className="staff-directory-entry" key={s.id} name="staff-account">
            <summary>
              <span className="staff-identity">
                <strong>{s.name || s.email}</strong>
                <small>{s.email}{s.id === d.actorId && " · You"}</small>
              </span>
              <span className="staff-role"><span className="sr-only">Role: </span>{roleLabels[s.role]}</span>
              <span className="staff-state"><span className="sr-only">Access: </span>{s.active ? "Active" : "Disabled"}</span>
              <span className="staff-manage-label">
                {canEditAccess ? "Role & password" : canReset ? "Reset password" : "Manage"}
                <span aria-hidden="true">⌄</span>
              </span>
            </summary>
            <div className="staff-account-actions">
              <p className="management-help">Email {s.verified ? "verified" : "not verified"}</p>
              {canEditAccess || canReset ? (
                <div className="staff-access-controls">
                  {canEditAccess && <section aria-label={`Role and account access for ${s.name || s.email}`}>
                    <h3>Role and account access</h3>
                    <StaffAccessForm key={`${s.role}:${s.active}`} id={s.id} actorId={d.actorId} initialRole={s.role as (typeof MANAGED_STAFF_ROLES)[number]} initialActive={s.active} busy={busy} />
                  </section>}
                  {canReset && <section aria-label={`Reset password for ${s.name || s.email}`}>
                    <h3>Reset password</h3>
                    <StaffCredentialForm actorId={d.actorId} intent="password" staffId={s.id} label="Reset password" pendingLabel="Resetting password…" disabled={busy} onPartial={addPartialWarning}>
                      <label>
                        New password
                        <input name="password" type="password" required minLength={12} maxLength={256} autoComplete="new-password" aria-describedby={`password-help-${s.id}`} />
                      </label>
                      <p id={`password-help-${s.id}`} className="management-help">Use 12–256 characters. Resetting the password signs this account out.</p>
                    </StaffCredentialForm>
                  </section>}
                </div>
              ) : (
                <p className="staff-access-note management-help">
                  {!d.enabled
                    ? "Account changes are unavailable in this workspace."
                    : s.role === "superadmin"
                      ? "Super Admin accounts are managed in Appwrite."
                      : s.id === d.actorId && s.role === "admin"
                        ? "Ask a Super Admin to reset your password."
                      : "A Super Admin can reset another administrator’s password."}
                </p>
              )}
              {d.enabled && s.role !== "superadmin" && (
                <details className="staff-name-editor">
                  <summary>Edit name</summary>
                  <Form method="post" className="management-form">
                    <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="actorId" value={d.actorId} />
                    <fieldset disabled={busy}>
                    <label>Full name<input name="name" defaultValue={s.name} required minLength={2} maxLength={128} aria-describedby={`name-help-${s.id}`} /><small id={`name-help-${s.id}`}>Use 2–128 characters.</small></label>
                    <button className="admin-button secondary" name="intent" value="name" disabled={busy}>Save name</button>
                    </fieldset>
                  </Form>
                </details>
              )}
            {d.enabled && s.id !== d.actorId && s.role !== "superadmin" && (
              <details className="staff-delete-panel"><summary>Delete staff account</summary><p className="management-help">Permanent removal. Reassign this person’s leads and chats first, including records in Deleted and Trash. Restore a deleted record before reassigning it. Their sign-in access will be removed.</p><nav className="staff-handover-links" aria-label={`Find assignments for ${s.name || s.email}`}><Link to={`/admin/leads?assignedTo=${encodeURIComponent(s.id)}`}>Find leads</Link><Link to={`/admin/insurance?assignedTo=${encodeURIComponent(s.id)}`}>Find insurance inquiries</Link><Link to={`/admin/chat?status=all&queue=${encodeURIComponent(`staff:${s.id}`)}`}>Find conversations</Link><Link to={`/admin/chat?status=deleted&queue=${encodeURIComponent(`staff:${s.id}`)}`}>Find chats in Trash</Link></nav><Form method="post" className="management-form"><input type="hidden" name="intent" value="delete"/><input type="hidden" name="id" value={s.id}/><input type="hidden" name="actorId" value={d.actorId}/><fieldset disabled={busy}><label>Type {s.email} to confirm<input name="confirmEmail" type="email" required autoComplete="off"/></label><label className="check-label"><input type="checkbox" name="confirmDelete" required/>I understand this account will be permanently deleted.</label><button className="admin-button danger" type="submit" disabled={busy}>Delete staff account</button></fieldset></Form></details>
            )}
            </div>
          </details>
          );
        })}
        {!d.staffUnavailable && !matches.length && <div className="management-empty"><p>{query ? "No staff accounts match your search." : "No staff accounts are available."}</p>{query && <button type="button" className="admin-button secondary" onClick={() => setQuery("")}>Clear search</button>}</div>}
      </section>
      <details className="management-card staff-role-guide">
        <summary>Role permissions</summary>
        <dl>
          <div><dt>Super Admin</dt><dd>Administrator access and permission to reset other administrators’ passwords</dd></div>
          <div><dt>Administrator</dt><dd>Full access, including staff and website content</dd></div>
          <div><dt>Manager</dt><dd>Manage leads, assignments, exports, chat, and website content</dd></div>
          <div><dt>Representative</dt><dd>Work assigned leads and chats, plus the unassigned chat queue</dd></div>
          <div><dt>Viewer</dt><dd>Read-only access</dd></div>
        </dl>
      </details>
    </div>
  );
}
