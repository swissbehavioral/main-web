import { useEffect, useRef, useState } from "react";
import {
  Link,
  Outlet,
  data,
  useLocation,
  useMatches,
  useNavigation,
  useRevalidator,
  type ShouldRevalidateFunctionArgs,
} from "react-router";
import { useAdminAlerts } from "../lib/use-admin-alerts";
import { adminBackLink } from "../lib/admin-navigation";
import { alertLabels } from "../lib/admin-alerts";
import { Icon } from "../components/workspace/icon";
import { IconButton, Notice } from "../components/workspace/ui";
import { WorkspaceNav, workspaceLocation, type WorkspacePanel } from "../components/workspace/navigation";
import { privateHeaders } from "../lib/security.server";
import { checkAppwriteHealth, workspaceSample } from "../lib/appwrite.server";
import { requireAdmin } from "../lib/auth.server";
import { leadsProvider } from "../lib/leads.server";
import type { Route } from "./+types/admin";
import "../styles/workspace.css";

export function meta() {
  return [
    { title: "Admissions workspace | Swiss Behavioral Health" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
  formMethod,
}: ShouldRevalidateFunctionArgs) {
  if (
    !formMethod &&
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.pathname === "/admin/content" &&
    currentUrl.search !== nextUrl.search
  )
    return false;
  return defaultShouldRevalidate;
}
export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requireAdmin(request);
  const healthy = leadsProvider === "file" || (await checkAppwriteHealth()).reachable;
  return data(
    { identity, healthy, provider: leadsProvider, sample: workspaceSample },
    { headers: privateHeaders },
  );
}
export function headers() {
  return privateHeaders;
}

export default function AdminLayout({
  loaderData: { identity, healthy, provider, sample },
}: Route.ComponentProps) {
  const [panel, setPanel] = useState<WorkspacePanel>(null);
  const location = useLocation(),
    path = location.pathname,
    matches = useMatches();
  const main = useRef<HTMLElement>(null);
  const alerts = useAdminAlerts(identity.id);
  const revalidator = useRevalidator(),
    navigation = useNavigation();
  const data = matches.at(-1)?.data as
    { record?: { kind?: string }; lead?: { kind?: string }; doc?: { kind?: string } } | undefined;
  const kind = data?.record?.kind || data?.lead?.kind || data?.doc?.kind;
  const section = workspaceLocation(path, location.search, kind);
  const back = adminBackLink(path, location.search, kind);
  const previous = useRef(path);
  useEffect(() => {
    if (previous.current !== path)
      (main.current?.querySelector("h1") ?? main.current)?.focus({ preventScroll: true });
    previous.current = path;
  }, [path]);
  useEffect(() => {
    const update = () => {
      if (
        !document.hidden &&
        !alerts.sessionExpired &&
        revalidator.state === "idle" &&
        navigation.state === "idle" &&
        ["/admin", "/admin/leads", "/admin/insurance"].includes(path)
      )
        void revalidator.revalidate();
    };
    window.addEventListener("sbh-workspace-update", update);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.removeEventListener("sbh-workspace-update", update);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [revalidator, navigation.state, path, alerts.sessionExpired]);
  const showBack = !!back && section.child && path !== "/admin/staff" && path !== "/admin/chat";
  const chat = path === "/admin/chat";
  const preview = /^\/admin\/content\/[^/]+\/preview\/?$/.test(path);
  const openNotifications = () => {
    alerts.dismiss();
    setPanel("notifications");
  };
  // Give private drafts the same viewport and typography as a public page.
  if (preview) return <Outlet />;
  return (
    <div className="desk">
      <WorkspaceNav
        identity={identity}
        alerts={alerts}
        service={
          sample
            ? "Local sample data"
            : provider === "file"
              ? "Local workspace"
              : healthy
                ? "Connected"
                : "Connection issue"
        }
        section={section}
        panel={panel}
        setPanel={setPanel}
      />
      <main
        id="main-content"
        ref={main}
        tabIndex={-1}
        className={"desk-content" + (chat ? " desk-content-chat" : "")}
      >
        {showBack && (
          <Link className="desk-back" to={back.to}>
            <Icon name="ArrowLeft" />
            {back.label}
          </Link>
        )}
        {!path.startsWith("/admin/content/") &&
          ![
            "/admin",
            "/admin/",
            "/admin/leads",
            "/admin/insurance",
            "/admin/staff",
            "/admin/content",
          ].includes(path) && (
            <div className={"desk-head" + (chat ? " desk-visually-hidden" : "")}>
              <h1 tabIndex={-1}>{section.title}</h1>
            </div>
          )}
        {!healthy && (
          <Notice error>The service is temporarily unavailable. Please try again shortly.</Notice>
        )}
        {alerts.sessionExpired ? (
          <Notice error>
            Your session has ended or changed. Copy unsaved changes, then{" "}
            <Link to={"/admin/login?redirectTo=" + encodeURIComponent(path + location.search)}>
              sign in again
            </Link>
            .
          </Notice>
        ) : (
          alerts.problem && (
            <Notice error>
              Notification updates are delayed.{" "}
              <button className="desk-link" onClick={alerts.retry}>
                Retry
              </button>
            </Notice>
          )
        )}
        <Outlet
          context={{
            sessionExpired: alerts.sessionExpired,
            openNotifications,
            alertEvents: alerts.events,
            alertsReady: alerts.loaded && !alerts.problem,
          }}
        />
      </main>
      {alerts.notice && panel !== "notifications" && panel !== "delivery" && (
        <div role="status" className="desk-pop">
          <button type="button" onClick={openNotifications}>
            <Icon name="Bell" />
            {alertLabels[alerts.notice.kind]}
            <Icon name="CaretRight" />
          </button>
          <IconButton label="Dismiss notification" icon="X" onClick={alerts.dismiss} />
        </div>
      )}
    </div>
  );
}
