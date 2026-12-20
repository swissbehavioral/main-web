import { useRef, useEffect, useState, type ReactNode } from "react";
import {
  type ShouldRevalidateFunctionArgs,
  Form,
  Link,
  useFetcher,
  useSearchParams,
  useRevalidator,
  useFetchers,
} from "react-router";
import { loadAccount, saveAccount, type AccountResult } from "../lib/account.server";
import { formatFacilityTimestamp } from "../lib/calendar";
import { privateHeaders } from "../lib/security.server";
import { can, roleLabels } from "../lib/permissions";
import { RoleSummary } from "../components/workspace/access";
import { PhotoEditor } from "../components/workspace/photo";
import { Icon } from "../components/workspace/icon";
import { Notice, Portrait, Sheet } from "../components/workspace/ui";
import type { Route } from "./+types/admin.account";

export function meta() {
  return [{ title: "My account | SBH Admin" }];
}
export function headers() {
  return privateHeaders;
}
export function loader({ request }: Route.LoaderArgs) {
  return loadAccount(request);
}
export function action({ request }: Route.ActionArgs) {
  return saveAccount(request);
}
export function shouldRevalidate({ actionResult, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return actionResult?.error ? false : defaultShouldRevalidate;
}

function ChangeForm({
  actor,
  intent,
  label,
  children,
  disabled,
  complete = false,
  secondary = false,
}: {
  actor: string;
  intent: string;
  label: string;
  children?: ReactNode;
  disabled?: boolean;
  complete?: boolean;
  secondary?: boolean;
}) {
  const fetcher = useFetcher<AccountResult>(),
    form = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState<AccountResult>();
  const waiting = fetcher.state !== "idle";
  useEffect(() => {
    if (waiting || !fetcher.data) return;
    setMessage(fetcher.data);
    if (fetcher.data.success) form.current?.reset();
    else
      form.current?.querySelectorAll<HTMLInputElement>("input[type=password]").forEach((field) => {
        field.value = "";
      });
    if (fetcher.data.sessionExpired) window.dispatchEvent(new Event("sbh-session-expired"));
  }, [fetcher.data, waiting]);
  if (complete) return message?.success ? <Notice>{message.success}</Notice> : null;
  return (
    <fetcher.Form
      method="post"
      ref={form}
      onChange={() => setMessage(undefined)}
      onSubmit={() => setMessage(undefined)}
      aria-busy={waiting}
      className="desk-change"
    >
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="actorId" value={actor} />
      <fieldset disabled={waiting}>
        {children}
        <button
          type="submit"
          className={"desk-btn" + (secondary ? " secondary" : "")}
          disabled={disabled || waiting}
        >
          {waiting ? "Working…" : label}
        </button>
      </fieldset>
      {message && <Notice error={!!message.error}>{message.error || message.success}</Notice>}
    </fetcher.Form>
  );
}
function CurrentPassword() {
  return (
    <label className="desk-field">
      Current password
      <input
        type="password"
        name="currentPassword"
        autoComplete="current-password"
        maxLength={256}
        required
      />
    </label>
  );
}
function Sessions({
  userId,
  sessions,
}: {
  userId: string;
  sessions: Route.ComponentProps["loaderData"]["sessions"];
}) {
  const revalidator = useRevalidator();
  const [selected, setSelected] = useState("");
  const f = useFetcher<AccountResult>();
  const pending = f.state !== "idle";
  useEffect(() => {
    if (!pending && f.data) setSelected("");
  }, [pending, f.data]);
  return (
    <section className="desk-panel desk-sessions">
      <h2>Signed-in sessions</h2>
      <p>Sign out a session you no longer use. Times are shown in Eastern time.</p>
      {f.data && !pending && <Notice error={!!f.data.error}>{f.data.error || f.data.success}</Notice>}
      {sessions === null ? (
        <Notice error>
          Sessions couldn’t be loaded.{" "}
          <button
            className="desk-link"
            disabled={revalidator.state !== "idle"}
            onClick={() => void revalidator.revalidate()}
          >
            Try again
          </button>
        </Notice>
      ) : sessions.length ? (
        <ul>
          {sessions.map((s) => (
            <li key={s.id}>
              <Icon
                name={/phone|mobile|ios|android|tablet|ipad/i.test(s.device) ? "DeviceMobile" : "Desktop"}
              />
              <span>
                <strong>{s.device}</strong>
                <small>{formatFacilityTimestamp(s.createdAt)}</small>
              </span>
              {s.current ? (
                <span className="desk-tag positive">Current</span>
              ) : (
                <button type="button" className="desk-link" onClick={() => setSelected(s.id)}>
                  Sign out
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No sessions to show.</p>
      )}
      {selected && (
        <Sheet title="Sign out this other session?" onClose={() => setSelected("")}>
          <p>The other session will lose access. You’ll stay signed in here.</p>
          <f.Form method="post" className="desk-actions">
            <input type="hidden" name="intent" value="end-session" />
            <input type="hidden" name="actorId" value={userId} />
            <input type="hidden" name="sessionId" value={selected} />
            <button
              type="button"
              className="desk-btn secondary"
              onClick={() => setSelected("")}
              disabled={pending}
            >
              Cancel
            </button>
            <button type="submit" className="desk-btn" disabled={pending}>
              {pending ? "Signing out…" : "Sign out session"}
            </button>
          </f.Form>
        </Sheet>
      )}
    </section>
  );
}

export default function MyAccount({ loaderData: { identity: user, sessions } }: Route.ComponentProps) {
  const [params] = useSearchParams();
  const section =
    params.get("section") === "access"
      ? "access"
      : params.get("section") === "security"
        ? "security"
        : "profile";
  const individual = user.provider === "appwrite",
    role = roleLabels[user.role];
  const busy = useFetchers().some((f) => f.formAction?.startsWith("/admin/account"));
  return (
    <div className="desk-account" key={user.id}>
      <nav className="desk-switcher" aria-label="Account settings">
        {[
          ["profile", "Profile"],
          ["security", "Sign-in & sessions"],
          ["access", "Permissions"],
        ].map(([id, title]) => (
          <Link
            key={id}
            aria-current={section === id ? "page" : undefined}
            to={id === "profile" ? "/admin/account" : "?section=" + id}
          >
            {title}
          </Link>
        ))}
      </nav>
      <div className="desk-account-layout">
        {section === "profile" && individual ? (
          <PhotoEditor user={user} />
        ) : (
          <aside className="desk-panel desk-account-card">
            <Portrait name={user.name || role} photo={user.photo} />
            <h2>{user.name || role}</h2>
            <span className="desk-tag positive">{role}</span>
            <Form method="post" action="/admin/logout">
              <button className="desk-link" type="submit">
                <Icon name="SignOut" />
                Sign out
              </button>
            </Form>
          </aside>
        )}
        <div className="desk-stack" key={section}>
          {section === "access" ? (
            <>
              <section className="desk-panel">
                <h2>Your permissions</h2>
                <RoleSummary role={user.role} />
              </section>
              <section className="desk-panel">
                <h2>Changing access</h2>
                <p>
                  Your permissions come from your staff role. Ask the account owner for changes. You can’t
                  change your own privileges.
                </p>
                {can(user.role, "staff") && individual && (
                  <Link className="desk-btn secondary" to="/admin/staff">
                    Manage other staff <Icon name="ArrowRight" />
                  </Link>
                )}
              </section>
            </>
          ) : !individual ? (
            <section className="desk-panel">
              <h2>Shared workspace</h2>
              <p>
                This sign-in has no personal profile or individual security settings. Use an individual
                account to make changes.
              </p>
              <Link className="desk-link" to="?section=access">
                View my permissions <Icon name="ArrowRight" />
              </Link>
            </section>
          ) : section === "profile" ? (
            <>
              <section className="desk-panel">
                <h2>Personal details</h2>
                <p>
                  Your display name appears in staff assignments and chat replies. Your profile photo is for
                  your workspace.
                </p>
                <ChangeForm actor={user.id} intent="name" label="Save name" disabled={busy}>
                  <input type="hidden" name="original" value={user.name} />
                  <label className="desk-field">
                    Display name
                    <input
                      name="name"
                      minLength={2}
                      maxLength={128}
                      required
                      autoComplete="name"
                      defaultValue={user.name}
                    />
                  </label>
                </ChangeForm>
                <div className="desk-pair">
                  <span>
                    <small>Role</small>
                    <strong>{role}</strong>
                  </span>
                  <Link className="desk-link" to="?section=access">
                    View permissions <Icon name="CaretRight" />
                  </Link>
                </div>
              </section>
              <section className="desk-panel">
                <h2>Sign-in email</h2>
                <div className="desk-pair">
                  <strong>{user.email}</strong>
                  <span className={"desk-tag" + (user.verified ? " positive" : "")}>
                    {user.verified ? "Verified" : "Unverified"}
                  </span>
                </div>
                {!user.verified && (
                  <ChangeForm
                    actor={user.id}
                    intent="request-code"
                    label="Send verification code"
                    secondary
                    disabled={busy}
                  >
                    <input type="hidden" name="original" value={user.email} />
                  </ChangeForm>
                )}
                <ChangeForm
                  complete={!!user.verified}
                  actor={user.id}
                  intent="verify-email"
                  label="Verify email"
                  disabled={busy}
                >
                  <input type="hidden" name="original" value={user.email} />
                  <label className="desk-field">
                    Six-digit code
                    <input
                      type="text"
                      name="code"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                    />
                  </label>
                </ChangeForm>
                <Link className="desk-link" to="?section=security">
                  Change email or password <Icon name="CaretRight" />
                </Link>
              </section>
            </>
          ) : (
            <>
              <section className="desk-panel">
                <h2>Change password</h2>
                <p>Use 12–256 characters. Choose a password unique to this account.</p>
                <ChangeForm actor={user.id} intent="password" label="Change password" disabled={busy}>
                  <CurrentPassword />
                  <div className="desk-fields">
                    <label className="desk-field">
                      New password
                      <input
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={12}
                        maxLength={256}
                      />
                    </label>
                    <label className="desk-field">
                      Confirm password
                      <input
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        required
                        maxLength={256}
                      />
                    </label>
                  </div>
                </ChangeForm>
              </section>
              <section className="desk-panel">
                <h2>Change sign-in email</h2>
                <p>
                  Signed in as <strong>{user.email}</strong>. Changing your email resets verification. You
                  can request a code from your profile.
                </p>
                <ChangeForm actor={user.id} intent="email" label="Change email" disabled={busy}>
                  <input type="hidden" name="original" value={user.email} />
                  <div className="desk-fields">
                    <label className="desk-field">
                      New email
                      <input type="email" name="email" required maxLength={254} autoComplete="off" />
                    </label>
                    <label className="desk-field">
                      Confirm new email
                      <input type="email" name="confirmEmail" required maxLength={254} autoComplete="off" />
                    </label>
                  </div>
                  <CurrentPassword />
                </ChangeForm>
                {!user.verified && (
                  <Link className="desk-link" to="/admin/account">
                    Verify email in Profile <Icon name="CaretRight" />
                  </Link>
                )}
              </section>
              <Sessions userId={user.id} sessions={sessions} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
