import { readFormData } from "../lib/security.server";
import { sameOrigin, rateLimit, privateHeaders } from "../lib/security.server";
import { Logo } from "../components/logo";
import { Form, Link, data, redirect, useNavigation } from "react-router";

import { useState } from "react";
import { Icon } from "../components/workspace/icon";
import { IconButton, Notice } from "../components/workspace/ui";
import "../styles/workspace.css";
import { appwriteAuthEnabled, workspaceSample } from "../lib/appwrite.server";
import { isAdmin, startAdminSession, verifyAdminCredentials } from "../lib/auth.server";
import type { Route } from "./+types/admin.login";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Admin Login | Swiss Behavioral Health" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

export function headers() {
  return privateHeaders;
}
export async function loader({ request }: Route.LoaderArgs) {
  if (await isAdmin(request)) throw redirect("/admin");
  const url = new URL(request.url);
  const redirectTo = url.searchParams.get("redirectTo") ?? "/admin";
  return {
    sample: workspaceSample,
    provider: appwriteAuthEnabled ? ("appwrite" as const) : ("shared-password" as const),
    redirectTo,
  };
}

export async function action({ request }: Route.ActionArgs) {
  sameOrigin(request);
  const form = await readFormData(request);
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const redirectTo = String(form.get("redirectTo") ?? "/admin");

  try {
    rateLimit(`login:${email.toLowerCase()}`, 10, 600000);
  } catch (error) {
    if (error instanceof Response && error.status === 429) {
      const retryAfter = Number(error.headers.get("Retry-After")) || 600;
      const minutes = Math.max(1, Math.ceil(retryAfter / 60));
      return data(
        {
          error: `Too many attempts. Please try again in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
          email,
        },
        { status: 429, headers: { ...privateHeaders, "Retry-After": String(retryAfter) } },
      );
    }
    throw error;
  }
  const result = await verifyAdminCredentials(email, password);
  if (!result.ok || !result.identity) {
    return data(
      { error: result.message ?? "Invalid credentials.", email },
      { status: 401, headers: privateHeaders },
    );
  }

  const cookie = await startAdminSession(request, result.identity);
  return redirect(/^\/admin(?:[/?]|$)/.test(redirectTo) ? redirectTo : "/admin", {
    headers: { "Set-Cookie": cookie },
  });
}

export default function AdminLogin({ loaderData, actionData }: Route.ComponentProps) {
  const { provider, redirectTo } = loaderData;
  const navigation = useNavigation();
  const submitting = navigation.state !== "idle";
  const [visible, show] = useState(false);
  return (
    <main id="main-content" className="desk desk-login">
      <aside>
        <Logo variant="footer" />
        <div>
          <h2>
            A personal approach.
            <br />
            <em>At every step.</em>
          </h2>
          <p>A dedicated space for the admissions team to keep conversations moving forward.</p>
        </div>
        <img
          className="desk-shore"
          src="/images/workspace/shore.webp"
          alt=""
          width="960"
          height="450"
          decoding="async"
        />
      </aside>
      <section>
        <div className="desk-stack">
          <header>
            <small>Staff access</small>
            <h1>Welcome back.</h1>
            <p>Sign in to your admissions workspace.</p>
          </header>
          {loaderData.sample && (
            <Notice>Local preview with sample data. Use fictional details only.</Notice>
          )}
          {actionData?.error && <Notice error>{actionData.error}</Notice>}
          <Form method="post" className="desk-stack" aria-busy={submitting}>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <label className="desk-field" htmlFor="admin-email">
              Email address{provider === "shared-password" && " (if configured)"}
              <input
                id="admin-email"
                name="email"
                type="email"
                maxLength={254}
                autoComplete="username"
                defaultValue={actionData?.email || ""}
                readOnly={submitting}
                required={provider === "appwrite"}
              />
            </label>
            <div className="desk-field desk-signin-secret">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                name="password"
                type={visible ? "text" : "password"}
                required
                autoComplete="current-password"
                readOnly={submitting}
              />
              <IconButton
                icon={visible ? "EyeSlash" : "Eye"}
                label={visible ? "Hide password" : "Show password"}
                onClick={() => show(!visible)}
              />
            </div>
            <button className="desk-btn" type="submit" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in to workspace"}
              <Icon name="ArrowRight" />
            </button>
          </Form>
          <p className="desk-login-help">
            Access is reserved for authorized team members. Contact your administrator if you need help
            signing in.
          </p>
          <Link to="/" className="desk-link">
            <Icon name="ArrowLeft" />
            Back to website
          </Link>
        </div>
      </section>
    </main>
  );
}
