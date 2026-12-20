import { Account } from "node-appwrite";
import { data } from "react-router";
import { getAdminSession, requireAdmin, type AdminIdentity } from "./auth.server";
import { createUserClient } from "./appwrite.server";
import { portraitPreferences, profilePhoto } from "./account-photo.server";
import { rateLimit, sameOrigin, privateHeaders, readFormData } from "./security.server";
import { isEmail } from "./validation";

export interface AccountResult {
  intent: string;
  error?: string;
  success?: string;
  sessionExpired?: boolean;
}
type SessionInfo = { id: string; current: boolean; device: string; createdAt: string };
async function personalAccount(request: Request, identity: AdminIdentity) {
  const session = await getAdminSession(request);
  const secret = session.get("secret");
  if (identity.provider !== "appwrite" || !secret) return;
  // Every self-service call uses this session. Never use the privileged Users client here.
  return new Account(createUserClient().setSession(secret));
}

export async function loadAccount(request: Request) {
  const identity = await requireAdmin(request);
  let sessions: SessionInfo[] | null = [];
  if (new URL(request.url).searchParams.get("section") === "security") {
    const account = await personalAccount(request, identity);
    if (account) {
      try {
        const result = await account.listSessions();
        sessions = result.sessions
          .filter((s) => s.userId === identity.id)
          .map((s) => ({
            id: s.$id,
            current: s.current,
            createdAt: s.$createdAt,
            device:
              [s.clientName, s.osName].filter((v) => v && v !== "unknown").join(" · ") || "Browser session",
          }))
          .sort((a, b) => Number(b.current) - Number(a.current) || b.createdAt.localeCompare(a.createdAt));
      } catch {
        sessions = null;
      }
    }
  }
  return data({ identity, sessions }, { headers: privateHeaders });
}

export async function saveAccount(request: Request) {
  sameOrigin(request);
  let intent = "";
  const fail = (error: string, status = 400, sessionExpired = false) =>
    data<AccountResult>({ error, intent, sessionExpired }, { status, headers: privateHeaders });
  const done = (success: string) => data<AccountResult>({ success, intent }, { headers: privateHeaders });
  try {
    const identity = await requireAdmin(request);
    const account = await personalAccount(request, identity);
    if (!account) return fail("Personal settings require an individual staff account.", 403);
    const form = await readFormData(request);
    const str = (k: string) => (typeof form.get(k) === "string" ? String(form.get(k)) : "");
    intent = str("intent");
    if (str("actorId") !== identity.id)
      return fail("Your account changed. Sign in again to continue.", 409, true);
    rateLimit("account:" + identity.id, 24);
    if (intent === "name") {
      const name = str("name").trim();
      if (name.length < 2 || name.length > 128 || /[\x00-\x1f\x7f]/.test(name))
        return fail("Use 2–128 characters for your display name.");
      if (str("original") !== identity.name)
        return fail("Your display name changed elsewhere. Reload this page to review it.", 409);
      await account.updateName({ name });
      return done("Display name updated.");
    }
    if (intent === "photo" || intent === "remove-photo") {
      const photo = intent === "photo" ? profilePhoto(str("photo")) : undefined;
      if (intent === "photo" && !photo) return fail("Choose a valid photo and crop it before saving.");
      const prefs = portraitPreferences(await account.getPrefs(), photo);
      if (!prefs) return fail("There isn’t enough space in your account preferences for this photo.");
      // Appwrite replaces the entire preferences object.
      await account.updatePrefs<Record<string, unknown>>({ prefs });
      return done(photo ? "Profile photo updated." : "Profile photo removed.");
    }
    if (intent === "email") {
      const email = str("email").trim().toLowerCase(),
        password = str("currentPassword");
      if (!isEmail(email) || email.length > 254 || !password || password.length > 256)
        return fail("Enter your new email and current password.");
      if (email === identity.email.toLowerCase()) return fail("Enter a different email address.");
      if (email !== str("confirmEmail").trim().toLowerCase())
        return fail("The new email addresses don’t match.");
      if (str("original") !== identity.email)
        return fail("Your sign-in email has changed. Refresh before editing.", 409);
      rateLimit("account-secret:" + identity.id, 6);
      await account.updateEmail({ email, password });
      return done("Sign-in email changed. Use your new address next time. Request a code to verify it.");
    }
    if (intent === "request-code" || intent === "verify-email") {
      if (str("original") !== identity.email || identity.verified)
        return fail("Reload this page to check your current email status.", 409);
      if (intent === "request-code") {
        rateLimit("email-code:" + identity.id, 2);
        await account.createEmailVerificationOTP();
        return done("Check your email for a six-digit code.");
      }
      rateLimit("verify-code:" + identity.id, 5);
      const secret = str("code").trim();
      if (!/^\d{6}$/.test(secret)) return fail("Enter the six-digit code from your email.");
      await account.updateEmailVerificationOTP({ userId: identity.id, secret });
      return done("Email address verified.");
    }
    if (intent === "password") {
      const password = str("password"),
        oldPassword = str("currentPassword");
      if (!oldPassword || oldPassword.length > 256 || password.length < 12 || password.length > 256)
        return fail("Enter your current password and a new password of 12–256 characters.");
      if (password !== str("confirmPassword")) return fail("The new passwords don’t match.");
      if (password === oldPassword) return fail("Choose a different password.");
      rateLimit("account-secret:" + identity.id, 6);
      await account.updatePassword({ password, oldPassword });
      return done("Password changed. Review your other sessions below.");
    }
    if (intent === "end-session") {
      const sessionId = str("sessionId");
      if (!sessionId || sessionId === "current") return fail("Use Sign out to end this session.");
      const { sessions } = await account.listSessions();
      const selected = sessions.find(
        (s) => s.$id === sessionId && s.userId === identity.id && s.current === false,
      );
      if (!selected) return fail("This session is no longer available. Refresh the session list.", 409);
      await account.deleteSession({ sessionId: selected.$id });
      return done("The other session has been signed out.");
    }
    return fail("Choose a supported personal account action.", 400);
  } catch (e) {
    if (e instanceof Response) {
      if (e.status === 429) return fail("Please wait a minute before trying again.", 429);
      if (e.status >= 300 && e.status < 400)
        return fail("Your session ended. Sign in again to continue.", 401, true);
      if (e.status === 413) return fail("Choose a smaller photo or shorten the input.", 413);
      throw e;
    }
    const { code, type } = e as { code?: number; type?: string };
    if (code === 429) return fail("Please wait before trying again.", 429);
    if (code === 409 && intent === "email")
      return fail("This sign-in email cannot be used. Try another address.", 409);
    if (type === "user_session_not_found" || type === "general_unauthorized_scope")
      return fail("Sign in again to continue.", 401, true);
    if (intent === "verify-email")
      return fail("We couldn’t verify this code. Check the code or request a new one.");
    if (intent === "request-code")
      return fail(
        "We couldn’t send a verification code. Contact your administrator if this continues.",
        503,
      );
    if ((intent === "password" || intent === "email") && [400, 401, 403].includes(code ?? 0))
      return fail("Check your current password and the new details, then try again.");
    return fail("We couldn’t confirm this change. Check your account before trying again.", 503);
  }
}
