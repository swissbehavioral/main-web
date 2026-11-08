import { useEffect, useRef, useState, type ReactNode } from "react";
import {listLeads} from "../lib/leads.server";
import {listConversations} from "../lib/chat.server";
import {staffDeletionError} from "../lib/staff-deletion";
import { readFormData } from "../lib/security.server";
import { Form, data, useFetcher, useNavigation } from "react-router";
import { requirePermission } from "../lib/auth.server";
import { appwriteAuthEnabled, getUsers } from "../lib/appwrite.server";
import { createStaff, listStaff } from "../lib/staff.server";
import {
  MANAGED_STAFF_ROLES,
  canResetStaffPassword,
  roleLabels,
  roleFromLabels,
} from "../lib/permissions";
import { sameOrigin, privateHeaders } from "../lib/security.server";
import { isEmail } from "../lib/validation";
import type { Route } from "./+types/admin.staff";
export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requirePermission(request, "staff");
  return data(
    { staff: await listStaff(), enabled: appwriteAuthEnabled, actorId: identity.id, actorRole: identity.role },
    { headers: privateHeaders },
  );
}
export async function action({ request }: Route.ActionArgs) {
  sameOrigin(request);
  const identity = await requirePermission(request, "staff");
  if (!appwriteAuthEnabled)
    return data(
      { error: "Staff account management is temporarily unavailable." },
      { status: 400 },
    );
  const form = await readFormData(request),
    intent = String(form.get("intent")),
    role = MANAGED_STAFF_ROLES.find(value => value === form.get("role"));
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
      const error = staffDeletionError({
        ...confirmation,
        assigned: leads.some(lead => lead.assignedTo === id) || chats.some(chat => chat.assignedTo === id),
      });
      if (error) return data({ error }, { status: 400 });
      await getUsers().delete({ userId: id });
      return data({ success: "Staff account deleted. The account can no longer sign in." });
    }
    if (intent === "update") {
      if (id === identity.id || targetRole === "admin") {
        return data({ error: "Administrator role and access changes are managed in Appwrite." }, { status: 403 });
      }
      if (!role)
        return data({ error: "Choose a valid role." }, { status: 400 });
      await getUsers().updateLabels({
        userId: id,
        labels: [
          ...user.labels.filter((l) => !l.startsWith("sbh")),
          `sbh${role}`,
        ],
      });
      const active = form.get("active") === "on";
      await getUsers().updateStatus({ userId: id, status: active });
      // Force old browser/realtime sessions to re-authenticate after any access change.
      await getUsers().deleteSessions({ userId: id });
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
      await getUsers().deleteSessions({ userId: id });
      return data({
        success: "Password changed and existing sessions signed out.",
      });
    }
    return data({ error: "Unknown action." }, { status: 400 });
  } catch (e) {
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
function StaffCredentialForm({
  intent,
  staffId,
  label,
  pendingLabel,
  disabled,
  children,
}: {
  intent: "create" | "password";
  staffId?: string;
  label: string;
  pendingLabel: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const fetcher = useFetcher<typeof action>();
  const formRef = useRef<HTMLFormElement>(null);
  const pending = fetcher.state !== "idle";
  const result = fetcher.data;
  useEffect(() => {
    if (!pending && result && "success" in result) formRef.current?.reset();
  }, [pending, result]);

  return (
    <fetcher.Form ref={formRef} method="post" className="management-form staff-credential-form" aria-busy={pending}>
      <input type="hidden" name="intent" value={intent} />
      {staffId && <input type="hidden" name="id" value={staffId} />}
      {children}
      <button
        className={intent === "create" ? "admin-button" : "admin-button secondary"}
        type="submit"
        disabled={disabled || pending}
      >
        {pending ? pendingLabel : label}
      </button>
      {!pending && result && (
        "success" in result
          ? <p className="management-success" role="status">{result.success}</p>
          : <p className="management-error" role="alert">{result.error}</p>
      )}
    </fetcher.Form>
  );
}

export default function Staff({
  loaderData: d,
  actionData,
}: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const matches = d.staff.filter(member =>
    `${member.name} ${member.email} ${roleLabels[member.role]}`.toLowerCase().includes(search),
  );
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (actionData) feedback.current?.focus();
  }, [actionData]);
  return (
    <div className="management staff-workbench">
      {actionData && (
        <div ref={feedback} tabIndex={-1}>
          {"error" in actionData && <p role="alert" className="management-error">{actionData.error}</p>}
          {"success" in actionData && <p role="status" className="management-success">{actionData.success}</p>}
        </div>
      )}
      {d.enabled && (
        <details className="management-card staff-create" id="create-staff">
          <summary>Create a staff account</summary>
          <StaffCredentialForm intent="create" label="Create account" pendingLabel="Creating account…" disabled={busy}>
            <label>
              Full name
              <input name="name" required maxLength={128} />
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
            <p className="management-help">Use at least 12 characters for the initial password.</p>
          </StaffCredentialForm>
        </details>
      )}
      <section className="staff-directory" aria-labelledby="staff-directory-title">
        <header className="staff-directory-toolbar">
          <div>
            <h2 id="staff-directory-title">Staff directory</h2>
            <p>{matches.length} of {d.staff.length} accounts</p>
          </div>
          <label>
            Find staff
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, email or role" />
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
              <span className="staff-role">{roleLabels[s.role]}</span>
              <span className="staff-state">{s.active ? "Active" : "Disabled"}</span>
              <span className="staff-manage-label">
                {canEditAccess ? "Role & password" : canReset ? "Reset password" : "Manage"}
                <span aria-hidden="true">⌄</span>
              </span>
            </summary>
            <div className="staff-account-actions">
              <p className="management-help">Email {s.verified ? "verified" : "not verified"}</p>
              {canEditAccess || canReset ? (
                <div className="staff-access-controls">
                  {canEditAccess && <section aria-label="Role and account access">
                    <h3>Role and account access</h3>
                    <Form method="post" className="management-form" key={`${s.role}:${s.active}`}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="intent" value="update" />
                      <fieldset disabled={busy}>
                        <label>
                          Role
                          <select name="role" defaultValue={s.role}>
                            {MANAGED_STAFF_ROLES.map(role => (
                              <option key={role} value={role}>{roleLabels[role]}</option>
                            ))}
                          </select>
                        </label>
                        <label className="check-label">
                          <input type="checkbox" name="active" defaultChecked={s.active} />
                          Account enabled
                        </label>
                        <button className="admin-button secondary" type="submit">Save access</button>
                      </fieldset>
                    </Form>
                  </section>}
                  {canReset && <section aria-label="Reset password">
                    <h3>Reset password</h3>
                    <StaffCredentialForm intent="password" staffId={s.id} label="Reset password" pendingLabel="Resetting password…" disabled={busy}>
                      <label>
                        New password
                        <input name="password" type="password" required minLength={12} maxLength={256} autoComplete="new-password" />
                      </label>
                      <p className="management-help">Use at least 12 characters. Resetting the password signs this account out.</p>
                    </StaffCredentialForm>
                  </section>}
                </div>
              ) : (
                <p className="staff-access-note management-help">
                  {!d.enabled
                    ? "Account changes are unavailable in this workspace."
                    : s.role === "superadmin"
                      ? "Super Admin accounts are managed in Appwrite."
                      : "A Super Admin can reset another administrator’s password."}
                </p>
              )}
              {d.enabled && s.role !== "superadmin" && (
                <details className="staff-name-editor">
                  <summary>Edit name</summary>
                  <Form method="post" className="management-form">
                    <input type="hidden" name="id" value={s.id} />
                    <label>Full name<input name="name" defaultValue={s.name} required minLength={2} maxLength={128} /></label>
                    <button className="admin-button secondary" name="intent" value="name" disabled={busy}>Save name</button>
                  </Form>
                </details>
              )}
            {d.enabled && s.id !== d.actorId && s.role !== "superadmin" && (
              <details className="staff-delete-panel"><summary>Delete staff account</summary><p className="management-help">Permanent removal. Reassign this person’s leads and chats first. Their sign-in access will be removed.</p><Form method="post" className="management-form"><input type="hidden" name="intent" value="delete"/><input type="hidden" name="id" value={s.id}/><label>Type {s.email} to confirm<input name="confirmEmail" type="email" required autoComplete="off"/></label><label className="check-label"><input type="checkbox" name="confirmDelete" required/>I understand this account will be permanently deleted.</label><button className="admin-button danger" type="submit" disabled={busy}>Delete staff account</button></Form></details>
            )}
            </div>
          </details>
          );
        })}
        {!matches.length && <p className="management-empty">No staff accounts match your search.</p>}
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
