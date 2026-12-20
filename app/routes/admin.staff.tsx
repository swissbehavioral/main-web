import { useEffect, useRef, useState, type ReactNode } from "react";
import { listLeads } from "../lib/leads.server";
import { listConversations } from "../lib/chat.server";
import { staffDeletionError } from "../lib/staff-deletion";
import { staffMatches } from "../lib/staff-search";
import { readFormData } from "../lib/security.server";
import { Form, Link, data, useFetcher, useSearchParams, useNavigation, useRevalidator } from "react-router";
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

import type { StaffMember } from "../lib/staff.server";
import { RoleSummary } from "../components/workspace/access";
import { Icon } from "../components/workspace/icon";
import { Blank, Notice, Portrait } from "../components/workspace/ui";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";

export function meta() {
  return [{ title: "Staff & access | SBH Admin" }];
}
export function headers() {
  return privateHeaders;
}

async function assignmentCounts(id: string, identity: Awaited<ReturnType<typeof requirePermission>>) {
  const [leads, chats] = await Promise.all([listLeads(), listConversations(identity)]);
  const owned = leads.filter((row) => row.assignedTo === id);
  const threads = chats.filter((row) => row.assignedTo === id);
  return {
    id,
    leads: owned.filter((row) => row.kind !== "insurance" && row.status !== "deleted").length,
    deletedLeads: owned.filter((row) => row.kind !== "insurance" && row.status === "deleted").length,
    insurance: owned.filter((row) => row.kind === "insurance" && row.status !== "deleted").length,
    deletedInsurance: owned.filter((row) => row.kind === "insurance" && row.status === "deleted").length,
    chats: threads.filter((row) => row.status !== "deleted").length,
    deletedChats: threads.filter((row) => row.status === "deleted").length,
  };
}
type Handover = Awaited<ReturnType<typeof assignmentCounts>>;
function assigned(h: Handover) {
  return h.leads + h.deletedLeads + h.insurance + h.deletedInsurance + h.chats + h.deletedChats;
}

export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requirePermission(request, "staff");
  const staff = await listStaff().catch(() => null);
  const params = new URL(request.url).searchParams;
  const member = staff?.find((s) => s.id === params.get("member"));
  const removal =
    member &&
    member.id !== identity.id &&
    member.role !== "superadmin" &&
    params.get("panel") === "removal";
  const handover = removal ? await assignmentCounts(member.id, identity).catch(() => null) : undefined;
  return data(
    {
      staff: staff ?? [],
      staffUnavailable: staff === null,
      enabled: appwriteAuthEnabled,
      actorId: identity.id,
      actorRole: identity.role,
      handover,
    },
    { headers: privateHeaders },
  );
}

export async function action({ request }: Route.ActionArgs) {
  sameOrigin(request);
  let identity: Awaited<ReturnType<typeof requirePermission>>;
  try {
    identity = await requirePermission(request, "staff");
  } catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data(
        {
          error: "Your session has ended. The staff action was not completed. Sign in again to continue.",
          sessionExpired: true,
        },
        { status: 401, headers: privateHeaders },
      );
    throw error;
  }
  if (!appwriteAuthEnabled)
    return data({ error: "Staff account management is temporarily unavailable." }, { status: 400 });
  const form = await readFormData(request),
    intent = String(form.get("intent")),
    role = MANAGED_STAFF_ROLES.find((value) => value === form.get("role"));
  if (form.get("actorId") !== identity.id)
    return data(
      {
        error:
          "The signed-in account changed. The staff action was not completed. Sign in again to continue.",
        sessionExpired: true,
      },
      { status: 409, headers: privateHeaders },
    );
  try {
    if (
      (intent === "create" || intent === "password") &&
      form.has("confirmation") &&
      form.get("confirmation") !== form.get("password")
    )
      return data(
        { error: "The passwords do not match. Enter both again." },
        { status: 400, headers: privateHeaders },
      );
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
            error: "Enter a name, valid email, role, and password of 12–256 characters.",
          },
          { status: 400 },
        );
      await createStaff({ name, email, password, role });
      return data({
        success: "Staff account created. Share the credentials through your approved secure channel.",
      });
    }
    const id = String(form.get("id") || "");
    if (!id || !["name", "update", "password", "delete"].includes(intent))
      return data({ error: "Choose a staff account and action." }, { status: 400 });
    const user = await getUsers().get({ userId: id });
    const targetRole = roleFromLabels(user.labels);
    if (!targetRole) return data({ error: "Staff account not found." }, { status: 404 });
    if (targetRole === "superadmin") {
      return data({ error: "Super Admin accounts are managed in Appwrite." }, { status: 403 });
    }
    if (intent === "name") {
      if (form.has("previousName") && form.get("previousName") !== user.name)
        return data(
          { error: "Someone else updated this name. Refresh before saving.", refresh: true },
          { status: 409, headers: privateHeaders },
        );
      const name = String(form.get("name") || "").trim();
      if (name.length < 2 || name.length > 128)
        return data({ error: "Enter a name of 2–128 characters." }, { status: 400 });
      await getUsers().updateName({ userId: id, name });
      return data({ success: "Staff name updated." });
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

      const handover = await assignmentCounts(id, identity);
      const error = staffDeletionError({ ...confirmation, assigned: assigned(handover) > 0 });
      if (error) return data({ error, handover }, { status: 400, headers: privateHeaders });

      await getUsers().delete({ userId: id });
      return data({ success: "Staff account deleted. The account can no longer sign in.", removedId: id });
    }
    if (intent === "update") {
      if (id === identity.id || targetRole === "admin") {
        return data(
          { error: "Administrator role and access changes are managed in Appwrite." },
          { status: 403 },
        );
      }
      if (!role) return data({ error: "Choose a valid role." }, { status: 400 });
      if (form.get("originalRole") !== targetRole || form.get("originalActive") !== String(user.status))
        return data(
          {
            error:
              "This account’s role or access changed since you opened it. Refresh the staff list and review the current settings before saving.",
            refresh: true,
          },
          { status: 409, headers: privateHeaders },
        );
      const active = form.get("active") === "on";
      if (role === targetRole && active === user.status)
        return data({ success: "No access changes to save. Existing sessions remain signed in." });
      await getUsers().updateLabels({
        userId: id,
        labels: [
          ...user.labels.filter((label) => !STAFF_ROLES.some((staffRole) => label === `sbh${staffRole}`)),
          `sbh${role}`,
        ],
      });
      try {
        await getUsers().updateStatus({ userId: id, status: active });
      } catch {
        try {
          await getUsers().deleteSessions({ userId: id });
        } catch {}
        return data(
          {
            error: `The role changed, but account status could not be updated. Check the account and its sessions in Appwrite before retrying. Account: ${user.email}.`,
            partial: true,
          },
          { status: 503 },
        );
      }
      // Force old browser/realtime sessions to re-authenticate after any access change.
      try {
        await getUsers().deleteSessions({ userId: id });
      } catch {
        return data(
          {
            error: `Role and account status changed, but existing sessions could not be signed out. Revoke the sessions in Appwrite. Account: ${user.email}.`,
            partial: true,
          },
          { status: 503 },
        );
      }
      return data({
        success: "Staff access updated. Existing sessions have been signed out.",
      });
    }
    if (intent === "password") {
      if (id === identity.id || !canResetStaffPassword(identity.role, targetRole)) {
        return data(
          { error: "Only a Super Admin can reset another administrator’s password." },
          { status: 403 },
        );
      }
      const password = String(form.get("password") || "");
      if (password.length < 12 || password.length > 256)
        return data({ error: "Use a password of 12–256 characters." }, { status: 400 });
      await getUsers().updatePassword({ userId: id, password });
      try {
        await getUsers().deleteSessions({ userId: id });
      } catch {
        return data(
          {
            error: `The password changed, but existing sessions could not be signed out. Revoke the sessions in Appwrite. Account: ${user.email}.`,
            passwordChanged: true,
          },
          { status: 503 },
        );
      }
      return data({
        success: "Password changed and existing sessions signed out.",
      });
    }
    return data({ error: "Unknown action." }, { status: 400 });
  } catch (e) {
    if (e instanceof StaffCreationCleanupError)
      return data(
        {
          error: `The role assignment could not be confirmed and cleanup failed. The account may still exist; check its access in Appwrite before retrying. Account: ${String(form.get("email") || "").trim()}.`,
          partial: true,
        },
        { status: 503 },
      );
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

type StaffData = Route.ComponentProps["loaderData"];
type Change = NonNullable<Route.ComponentProps["actionData"]>;
const personName = (s: StaffMember) => s.name.trim() || roleLabels[s.role];
function staffLink(id: string, panel = "access") {
  return "/admin/staff?" + new URLSearchParams({ member: id, panel });
}

function AssignmentLinks({ counts: h }: { counts: Handover }) {
  const lead = encodeURIComponent(h.id),
    chat = encodeURIComponent("staff:" + h.id);
  const links = [
    [h.leads, "active lead", "active leads", `/admin/leads?assignedTo=${lead}`],
    [h.deletedLeads, "deleted lead", "deleted leads", `/admin/leads?status=deleted&assignedTo=${lead}`],
    [
      h.insurance,
      "active insurance inquiry",
      "active insurance inquiries",
      `/admin/insurance?assignedTo=${lead}`,
    ],
    [
      h.deletedInsurance,
      "deleted insurance inquiry",
      "deleted insurance inquiries",
      `/admin/insurance?status=deleted&assignedTo=${lead}`,
    ],
    [h.chats, "active conversation", "active conversations", `/admin/chat?status=all&queue=${chat}`],
    [
      h.deletedChats,
      "conversation in Trash",
      "conversations in Trash",
      `/admin/chat?status=deleted&queue=${chat}`,
    ],
  ] as const;
  return (
    <div className="desk-handover">
      {links
        .filter(([count]) => count > 0)
        .map(([count, singular, plural, to]) => (
          <Link key={to} className="desk-link" to={to}>
            {count} {count === 1 ? singular : plural} →
          </Link>
        ))}
    </div>
  );
}

function Feedback({ result, afterRefresh }: { result: Change; afterRefresh?: () => void }) {
  const reload = useRevalidator();
  if ("success" in result) return <Notice>{result.success}</Notice>;
  return (
    <Notice error>
      {result.error}
      {"handover" in result && !!result.handover && (
        <AssignmentLinks counts={result.handover as Handover} />
      )}
      {"sessionExpired" in result && (
        <Link className="desk-link" to="/admin/login">
          Sign in again
        </Link>
      )}
      {("partial" in result ||
        "refresh" in result ||
        "handover" in result ||
        "passwordChanged" in result) && (
        <button
          type="button"
          className="desk-link"
          disabled={reload.state !== "idle"}
          onClick={() => void reload.revalidate().then(afterRefresh)}
        >
          <Icon name="ArrowClockwise" />
          Refresh accounts
        </button>
      )}
    </Notice>
  );
}

function StaffChange({
  member,
  actor,
  intent,
  children,
  submit,
  disabled,
  unchanged,
  onSuccess,
  onEdit,
  readOnly,
  onRefresh,
}: {
  member?: StaffMember;
  actor: string;
  intent: "name" | "update" | "create" | "password";
  children: ReactNode;
  submit: string;
  disabled?: boolean;
  unchanged?: boolean;
  onSuccess?: () => void;
  onEdit?: () => void;
  readOnly?: ReactNode;
  onRefresh?: () => void;
}) {
  const f = useFetcher<typeof action>(),
    form = useRef<HTMLFormElement>(null);
  const busy = f.state !== "idle";
  const [outcome, setOutcome] = useState<Change>();
  const saved = useRef(onSuccess);
  saved.current = onSuccess;
  useEffect(() => {
    if (busy || !f.data) return;
    setOutcome(f.data);
    if ("success" in f.data) {
      form.current?.reset();
      saved.current?.();
    } else {
      form.current?.querySelectorAll<HTMLInputElement>("input[type=password]").forEach((field) => {
        field.value = "";
      });
      if ("sessionExpired" in f.data) window.dispatchEvent(new Event("sbh-session-expired"));
    }
  }, [busy, f.data]);
  const locked =
    outcome &&
    ("refresh" in outcome ||
      "partial" in outcome ||
      "passwordChanged" in outcome ||
      "sessionExpired" in outcome);
  const feedback = outcome && (
    <Feedback
      result={outcome}
      afterRefresh={() => {
        setOutcome(undefined);
        onRefresh?.();
      }}
    />
  );
  if (readOnly)
    return (
      <>
        {readOnly}
        {feedback}
      </>
    );
  return (
    <f.Form
      method="post"
      ref={form}
      className="desk-change desk-stack"
      aria-busy={busy}
      autoComplete="off"
      onChange={() => {
        if (!locked) setOutcome(undefined);
        onEdit?.();
      }}
      onSubmit={() => setOutcome(undefined)}
    >
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="actorId" value={actor} />
      {member && <input type="hidden" name="id" value={member.id} />}
      <fieldset disabled={disabled || busy || !!locked} className="desk-stack">
        {children}
      </fieldset>
      <div className="desk-actions">
        <button
          type="submit"
          disabled={busy || disabled || unchanged || !!locked}
          className={intent === "name" ? "desk-btn secondary" : "desk-btn"}
        >
          <Icon name={intent === "create" ? "UserPlus" : intent === "password" ? "Key" : "Check"} />
          {busy ? "Saving…" : submit}
        </button>
        {intent === "create" && (
          <Link className="desk-link" to="/admin/staff">
            View staff directory
          </Link>
        )}
      </div>
      {feedback}
    </f.Form>
  );
}

function RoleChoice({
  role,
  select,
}: {
  role: StaffMember["role"];
  select: (role: StaffMember["role"]) => void;
}) {
  return (
    <label className="desk-field">
      Role
      <select name="role" value={role} onChange={(e) => select(e.target.value as typeof role)}>
        {MANAGED_STAFF_ROLES.map((r) => (
          <option value={r} key={r}>
            {roleLabels[r]}
          </option>
        ))}
      </select>
    </label>
  );
}
function PasswordFields({ initial = false }: { initial?: boolean }) {
  return (
    <div className="desk-stack">
      <div className="desk-fields">
        <label className="desk-field">
          {initial ? "Initial password" : "New password"}
          <input
            type="password"
            name="password"
            required
            autoComplete="new-password"
            onInput={(e) =>
              e.currentTarget.form
                ?.querySelector<HTMLInputElement>("[name=confirmation]")
                ?.setCustomValidity("")
            }
            minLength={12}
            maxLength={256}
            aria-describedby="staff-password-help"
          />
        </label>
        <label className="desk-field">
          Confirm password
          <input
            type="password"
            name="confirmation"
            required
            autoComplete="new-password"
            minLength={12}
            maxLength={256}
            onInput={(e) => e.currentTarget.setCustomValidity("")}
            onBlur={(e) => {
              const match = e.currentTarget.form?.querySelector<HTMLInputElement>("[name=password]");
              e.currentTarget.setCustomValidity(
                e.currentTarget.value && e.currentTarget.value !== match?.value
                  ? "The passwords do not match."
                  : "",
              );
            }}
          />
        </label>
      </div>
      <p id="staff-password-help">
        Use 12–256 characters. Share the password through your approved secure channel.
      </p>
    </div>
  );
}

function AddStaff({ d }: { d: StaffData }) {
  const [role, select] = useState<StaffMember["role"]>("agent");
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty, true);
  return (
    <div className="desk-staff-layout">
      <section className="desk-panel desk-stack">
        <h2>Account details</h2>
        <StaffChange
          actor={d.actorId}
          intent="create"
          submit="Create account"
          onEdit={() => setDirty(true)}
          onSuccess={() => {
            select("agent");
            setDirty(false);
          }}
        >
          <label className="desk-field">
            Full name
            <input required name="name" minLength={2} maxLength={128} autoComplete="off" />
          </label>
          <div className="desk-fields">
            <label className="desk-field">
              Work email
              <input required name="email" type="email" maxLength={254} autoComplete="off" />
            </label>
            <RoleChoice role={role} select={select} />
          </div>
          <PasswordFields initial />
          {role === "admin" && (
            <label className="desk-check">
              <input required type="checkbox" />
              Grant full administrator access, including account removal.
            </label>
          )}
        </StaffChange>
      </section>
      <section className="desk-panel">
        <h2>Permissions for this role</h2>
        <RoleSummary role={role} />
      </section>
    </div>
  );
}

function StaffProfile({ member: s, panel, d }: { member: StaffMember; panel: string; d: StaffData }) {
  const [name, setName] = useState(s.name);
  const [savedName, setSavedName] = useState(s.name);
  const [savedAccess, setSavedAccess] = useState({ role: s.role, active: s.active });
  const current = useRef(s);
  current.current = s;
  const [role, select] = useState(s.role);
  const [active, toggle] = useState(s.active);
  const [credentials, setCredentials] = useState(false);
  const self = s.id === d.actorId;
  const managed = d.enabled && !self && s.role !== "superadmin";
  const canAssign = managed && s.role !== "admin";
  const canReset = managed && canResetStaffPassword(d.actorRole, s.role);
  const tab =
    managed && panel === "removal" ? "removal" : canReset && panel === "security" ? "security" : "access";
  const changedName = savedName !== name.trim(),
    changedAccess = savedAccess.role !== role || savedAccess.active !== active;
  function updateName() {
    setName(current.current.name);
    setSavedName(current.current.name);
  }
  function updateAccess() {
    const { role, active } = current.current;
    select(role);
    toggle(active);
    setSavedAccess({ role, active });
  }
  const navigation = useNavigation();
  const reload = useRevalidator();
  const pending = navigation.state !== "idle" || reload.state !== "idle";
  useUnsavedChanges(
    (tab === "access" && managed && (changedName || (canAssign && changedAccess))) ||
      (tab === "security" && credentials),
    true,
  );
  return (
    <>
      <nav aria-label="Staff profile" className="desk-switcher">
        <Link to={staffLink(s.id)} aria-current={tab === "access" ? "page" : undefined}>
          Profile & access
        </Link>
        {canReset && (
          <Link to={staffLink(s.id, "security")} aria-current={tab === "security" ? "page" : undefined}>
            Reset password
          </Link>
        )}
        {managed && (
          <Link to={staffLink(s.id, "removal")} aria-current={tab === "removal" ? "page" : undefined}>
            Remove account
          </Link>
        )}
      </nav>
      <div className="desk-staff-layout">
        <div className="desk-stack">
          <div className="desk-panel desk-staff-card">
            <Portrait name={personName(s)} />
            <div>
              <h2>{s.email || personName(s)}</h2>
              <div className="desk-actions">
                <span>{roleLabels[s.role]}</span>
                <span className={s.active ? "desk-tag positive" : "desk-tag muted"}>
                  {s.active ? "Active" : "Disabled"}
                </span>
                {d.enabled && <span>{s.verified ? "Email verified" : "Email unverified"}</span>}
              </div>
            </div>
          </div>
          {tab === "access" ? (
            <>
              {managed ? (
                <section className="desk-panel">
                  <StaffChange
                    actor={d.actorId}
                    intent="name"
                    member={s}
                    submit="Save name"
                    unchanged={!changedName}
                    disabled={pending}
                    onSuccess={updateName}
                    onRefresh={updateName}
                  >
                    <input type="hidden" name="previousName" value={savedName} />
                    <label className="desk-field">
                      Full name
                      <input
                        name="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        minLength={2}
                        maxLength={128}
                      />
                    </label>
                  </StaffChange>
                </section>
              ) : (
                <section className="desk-panel">
                  <h2>{self ? "Your account" : "Account settings"}</h2>
                  <p>
                    {self
                      ? "Update your own account in My account. You can review your role here."
                      : d.enabled
                        ? "Super Admin accounts are managed in Appwrite."
                        : "Account changes are unavailable in this workspace."}
                  </p>
                  {self && (
                    <Link to="/admin/account" className="desk-link">
                      Open My account <Icon name="ArrowRight" />
                    </Link>
                  )}
                </section>
              )}
              {managed && (
                <section className="desk-panel desk-stack">
                  <h2>{canAssign ? "Role & sign-in" : "Administrator access"}</h2>
                  <StaffChange
                    actor={d.actorId}
                    member={s}
                    intent="update"
                    submit="Save access"
                    unchanged={!changedAccess}
                    disabled={pending}
                    onSuccess={updateAccess}
                    onRefresh={updateAccess}
                    readOnly={
                      !canAssign && (
                        <p>
                          Administrator roles and sign-in access are managed in Appwrite.
                          {!canReset && " Only a Super Admin can reset this person’s password."}
                        </p>
                      )
                    }
                  >
                    <input type="hidden" name="originalRole" value={savedAccess.role} />
                    <input type="hidden" name="originalActive" value={String(savedAccess.active)} />
                    <RoleChoice role={role} select={select} />
                    <label className="desk-check">
                      <input
                        type="checkbox"
                        name="active"
                        checked={active}
                        onChange={(e) => toggle(e.target.checked)}
                      />
                      Allow this person to sign in
                    </label>
                    {role === "admin" && (
                      <label className="desk-check">
                        <input type="checkbox" required />
                        Grant full administrator access, including account removal.
                      </label>
                    )}
                    <p>
                      {!changedAccess
                        ? "Saving an access change signs this person out on all devices."
                        : `${roleLabels[s.role]} → ${roleLabels[role]}. ${active ? "They’ll need to sign in again." : "Sign-in will be disabled on all devices."}`}
                    </p>
                  </StaffChange>
                </section>
              )}
            </>
          ) : tab === "security" ? (
            <section className="desk-panel desk-stack">
              <h2>Reset password</h2>
              <p>
                Saving a new password signs {personName(s)} out on all devices. Their access level stays the
                same.
              </p>
              <StaffChange
                actor={d.actorId}
                member={s}
                intent="password"
                submit="Reset password"
                onEdit={() => setCredentials(true)}
                onSuccess={() => setCredentials(false)}
              >
                <PasswordFields />
              </StaffChange>
            </section>
          ) : (
            <section className="desk-panel desk-stack">
              <h2>Delete staff account</h2>
              {!d.handover ? (
                <Notice error>
                  We couldn’t check this person’s assignments.{" "}
                  <button
                    type="button"
                    className="desk-link"
                    disabled={pending}
                    onClick={() => void reload.revalidate()}
                  >
                    Check again
                  </button>
                </Notice>
              ) : assigned(d.handover) > 0 ? (
                <>
                  <p>
                    Reassign this work before deleting the account. Items in Trash need to be restored
                    before you can reassign them.
                  </p>
                  <AssignmentLinks counts={d.handover} />
                  <div className="desk-actions">
                    <button
                      type="button"
                      className="desk-btn secondary"
                      disabled={pending}
                      onClick={() => void reload.revalidate()}
                    >
                      <Icon name="ArrowClockwise" />
                      Check again
                    </button>
                    {canAssign && (
                      <Link to={staffLink(s.id)} className="desk-link">
                        Manage sign-in
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p>
                    No work is assigned to this person. Deleting the account permanently removes their
                    sign-in and profile.
                  </p>
                  <Form method="post" className="desk-stack">
                    <input type="hidden" name="intent" value="delete" />
                    <input type="hidden" name="actorId" value={d.actorId} />
                    <input type="hidden" name="id" value={s.id} />
                    <label className="desk-field">
                      Type {s.email} to confirm
                      <input type="email" autoComplete="off" required name="confirmEmail" />
                    </label>
                    <label className="desk-check">
                      <input type="checkbox" name="confirmDelete" required />I understand that this cannot
                      be undone.
                    </label>
                    <div className="desk-actions">
                      <button className="desk-btn" disabled={pending} type="submit">
                        <Icon name="Trash" />
                        {pending ? "Checking…" : "Delete account"}
                      </button>
                      <Link to={staffLink(s.id)} className="desk-btn secondary">
                        Cancel
                      </Link>
                    </div>
                  </Form>
                </>
              )}
            </section>
          )}
        </div>
        {tab === "removal" ? (
          <section className="desk-panel">
            <h2>Taking a break?</h2>
            <p>
              {canAssign
                ? "You can disable sign-in and retain this person’s profile and assignments. Re-enable access when they return."
                : "An account owner can temporarily disable sign-in from Appwrite."}
            </p>
            {canAssign && (
              <Link className="desk-link" to={staffLink(s.id)}>
                Edit sign-in access <Icon name="ArrowRight" />
              </Link>
            )}
          </section>
        ) : (
          <section className="desk-panel">
            <div className="desk-row-title">
              <h2>{role === s.role ? "Permissions" : "Proposed permissions"}</h2>
              {!active && <span className="desk-tag muted">Sign-in disabled</span>}
            </div>
            <RoleSummary role={role} />
          </section>
        )}
      </div>
    </>
  );
}

export default function Staff({ loaderData: d, actionData }: Route.ComponentProps) {
  const [params] = useSearchParams(),
    reload = useRevalidator();
  const [q, search] = useState(""),
    [role, setRole] = useState(""),
    [state, setState] = useState("");
  const id = params.get("member"),
    panel = params.get("panel") ?? "access";
  const add = id === "new" && !params.has("panel") && d.enabled;
  const member = d.staff.find((s) => s.id === id);
  const removed = actionData && "removedId" in actionData && actionData.removedId === id;
  const directory = !id || removed;
  const title = directory
    ? "Staff & access"
    : add
      ? "Add staff member"
      : member
        ? personName(member)
        : "Staff profile";
  const matches = d.staff
    .filter(
      (member) =>
        staffMatches(member, q) &&
        (!role || member.role === role) &&
        (!state || member.active === (state === "active")),
    )
    .sort((a, b) => personName(a).localeCompare(personName(b), "en"));
  const filtered = q || role || state;
  const reset = () => {
    search("");
    setRole("");
    setState("");
  };
  const heading = useRef<HTMLHeadingElement>(null),
    previous = useRef(id);
  useEffect(() => {
    if (id !== previous.current || removed) heading.current?.focus({ preventScroll: true });
    previous.current = id;
  }, [id, removed]);
  return (
    <>
      {!directory && (
        <Link to="/admin/staff" className="desk-back">
          <Icon name="ArrowLeft" />
          Staff directory
        </Link>
      )}
      <div className="desk-head">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {directory && d.enabled && !d.staffUnavailable && (
          <Link to="/admin/staff?member=new" className="desk-btn">
            <Icon name="UserPlus" />
            Add staff
          </Link>
        )}
      </div>
      {actionData && <Feedback result={actionData} />}
      {d.staffUnavailable ? (
        <Notice error>
          Staff accounts could not be loaded.{" "}
          <button
            className="desk-link"
            disabled={reload.state !== "idle"}
            type="button"
            onClick={() => void reload.revalidate()}
          >
            Try again
          </button>
        </Notice>
      ) : directory ? (
        <section aria-label="Staff directory" className="desk-panel desk-staff-directory">
          <div className="desk-staff-tools">
            <label className="desk-search">
              <Icon name="MagnifyingGlass" />
              <input
                type="search"
                aria-label="Search staff"
                placeholder="Search by name or email"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <select
              className="desk-compact-select"
              aria-label="Filter by role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="">All roles</option>
              {STAFF_ROLES.map((r) => (
                <option value={r} key={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
            <select
              className="desk-compact-select"
              aria-label="Filter by access"
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">Any access</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          <div className="desk-pair">
            <p role="status">
              {filtered
                ? `${matches.length} of ${d.staff.length} accounts`
                : `${d.staff.length} ${d.staff.length === 1 ? "account" : "accounts"} · ${d.staff.filter((s) => s.active).length} active`}
            </p>
            {filtered && (
              <button type="button" onClick={reset} className="desk-link">
                Clear filters
              </button>
            )}
          </div>
          {matches.length ? (
            <>
              <div aria-hidden="true" className="desk-staff-entry desk-staff-heading">
                <span>Staff member</span>
                <span>Role</span>
                <span>Sign-in</span>
                <span>Email</span>
              </div>
              <ul>
                {matches.map((s) => (
                  <li key={s.id}>
                    <Link
                      to={s.id === d.actorId ? "/admin/account" : staffLink(s.id)}
                      className="desk-staff-entry"
                    >
                      <span className="desk-person">
                        <Portrait name={personName(s)} />
                        <span>
                          <strong>
                            {personName(s)}
                            {s.id === d.actorId && " (you)"}
                          </strong>
                          <small>{s.email}</small>
                        </span>
                      </span>
                      <span className="desk-staff-position">{roleLabels[s.role]}</span>
                      <span className={s.active ? "desk-tag positive" : "desk-tag muted"}>
                        {s.active ? "Active" : "Disabled"}
                      </span>
                      <span className="desk-staff-verify">
                        {d.enabled ? (s.verified ? "Verified" : "Unverified") : "Local"}
                      </span>
                      <Icon name="CaretRight" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Blank icon="UsersThree" title={filtered ? "No staff match these filters" : "No accounts yet"}>
              {filtered
                ? "Try another name or clear your filters."
                : "Add your first staff member to give them access."}
            </Blank>
          )}
        </section>
      ) : add ? (
        <AddStaff d={d} />
      ) : member ? (
        <StaffProfile key={member.id + ":" + panel} member={member} panel={panel} d={d} />
      ) : (
        <Blank icon="UserCircle" title="Account unavailable">
          This account may have been removed.{" "}
          <Link className="desk-link" to="/admin/staff">
            Return to the directory
          </Link>
        </Blank>
      )}
    </>
  );
}
