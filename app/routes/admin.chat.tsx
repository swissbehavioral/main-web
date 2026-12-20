import { readFormData } from "../lib/security.server";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  Form,
  Link,
  data,
  redirect,
  useFetcher,
  useRevalidator,
  useNavigation,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router";
import { adminBackLink, chatAfterOrganize, withChatContext } from "../lib/admin-navigation";
import { hasUnseenChatMessage, isNearChatBottom } from "../lib/chat-scroll";
import { messageIdForConversation } from "../lib/chat-message-id";
import { hasChatDrafts } from "../lib/chat-drafts";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { formatFacilityTimestamp, facilityDay, facilityToday } from "../lib/calendar";
import { requireAdmin, requirePermission } from "../lib/auth.server";
import {
  listConversations,
  getConversation,
  listMessages,
  canReadConversation,
  canReplyConversation,
  sendMessage,
  updateConversation,
} from "../lib/chat.server";
import { listStaff, validateAssignee } from "../lib/staff.server";
import { can, canWork } from "../lib/permissions";
import { updateLead } from "../lib/leads.server";
import { sameOrigin, privateHeaders, rateLimit } from "../lib/security.server";
import { isAppwriteConfigured } from "../lib/appwrite.server";
import { useChatUpdates } from "../lib/use-chat-updates";
import { Icon } from "../components/workspace/icon";
import { Sheet, Blank, Notice, Portrait, IconButton } from "../components/workspace/ui";
import type { WorkspaceEvent } from "../lib/admin-alerts";
import type { Route } from "./+types/admin.chat";
export function headers() {
  return privateHeaders;
}
export function meta() {
  return [{ title: "Live chat | SBH Admin" }];
}
export async function loader({ request }: Route.LoaderArgs) {
  const identity = await requireAdmin(request),
    params = new URL(request.url).searchParams;
  const enabled = isAppwriteConfigured();
  const [loaded, staff] = await Promise.all([
    enabled ? listConversations(identity).catch(() => null) : [],
    listStaff().catch(() => null),
  ]);
  const all = loaded ?? [];
  const status = ["open", "closed", "all", "deleted"].includes(params.get("status") || "")
      ? params.get("status")!
      : "open",
    q = (params.get("q") || "").trim().slice(0, 256);
  const requestedQueue = params.get("queue") || "all";
  const queue =
    ["all", "mine", "unassigned"].includes(requestedQueue) ||
    (can(identity.role, "assign") && /^staff:[a-zA-Z0-9_-]{1,36}$/.test(requestedQueue))
      ? requestedQueue
      : "all";
  const matching = all.filter(
    (c) =>
      (queue === "mine"
        ? c.assignedTo === identity.id
        : queue === "unassigned"
          ? !c.assignedTo
          : queue.startsWith("staff:")
            ? c.assignedTo === queue.slice(6)
            : true) &&
      (!q || `${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase())),
  );
  const conversations = matching.filter((c) =>
    status === "all" ? c.status !== "deleted" : c.status === status,
  );
  const selected = all.find((c) => c.$id === params.get("id")) || null;
  const loadedMessages = selected ? await listMessages(selected.$id).catch(() => null) : [];
  return data(
    {
      identity,
      enabled,
      conversationsUnavailable: loaded === null,
      messagesUnavailable: loadedMessages === null,
      staff: (staff ?? []).map(({ id, name, active, role }) => ({ id, name, active, role })),
      staffUnavailable: staff === null,
      conversations,
      selected,
      messages: loadedMessages ?? [],
      status,
      q,
      queue,
      today: facilityToday(),
      counts: {
        all: matching.filter((c) => c.status !== "deleted").length,
        open: matching.filter((c) => c.status === "open").length,
        closed: matching.filter((c) => c.status === "closed").length,
        deleted: matching.filter((c) => c.status === "deleted").length,
      },
    },
    { headers: privateHeaders },
  );
}
export async function action({ request }: Route.ActionArgs) {
  sameOrigin(request);
  let identity: Awaited<ReturnType<typeof requirePermission>>;
  try {
    identity = await requirePermission(request, "reply");
  } catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data(
        {
          error:
            "Your session has expired. Your reply was not sent; copy any unsent messages before signing in again.",
          sessionExpired: true,
        },
        { status: 401, headers: privateHeaders },
      );
    throw error;
  }
  try {
    rateLimit(`staff-chat:${identity.id}`, 60);
    const form = await readFormData(request),
      id = String(form.get("id")),
      intent = String(form.get("intent"));
    if (form.get("staffId") !== identity.id)
      return data(
        {
          error:
            intent === "send"
              ? "The signed-in account changed. Your reply was not sent; copy it before signing in again."
              : "The signed-in account changed. Your action was not completed; copy any unsent replies before signing in again.",
          sessionExpired: true,
        },
        { status: 409, headers: privateHeaders },
      );
    const c = await getConversation(id);
    if (!c || !canReadConversation(identity, c))
      throw new Response("Conversation not found", { status: 404 });
    if (intent === "trash" || intent === "restore") {
      await requirePermission(request, "delete");
      if (intent === "restore" && c.status !== "deleted")
        return data(
          {
            error: "This conversation is no longer in Trash. Refresh the inbox to see its current status.",
            refresh: true,
          },
          { status: 409 },
        );
      if (intent === "trash" && c.status === "deleted")
        return data(
          {
            error: "This conversation is already in Trash. Refresh the inbox to see its current status.",
            refresh: true,
          },
          { status: 409 },
        );
      await updateConversation(c, { status: intent === "trash" ? "deleted" : "closed" });
      return redirect(chatAfterOrganize(new URL(request.url).search, intent, id));
    }
    if (c.status === "deleted")
      return data({ error: "Restore this conversation before making changes." }, { status: 409 });
    if (intent === "assign" || intent === "claim") {
      if (form.has("previousOwner") && form.get("previousOwner") !== (c.assignedTo || ""))
        return data(
          {
            error: "Another person changed this assignment. Refresh the conversation before trying again.",
            refresh: true,
          },
          { status: 409 },
        );
      let assignedTo = String(form.get("assignedTo") || "");
      if (intent === "claim") {
        if (c.assignedTo && c.assignedTo !== identity.id)
          return data(
            { error: "This chat has already been assigned. Refresh the inbox.", refresh: true },
            { status: 409 },
          );
        assignedTo = identity.id;
      } else await requirePermission(request, "assign");
      await validateAssignee(assignedTo);
      await updateConversation(c, { assignedTo });
      if (c.leadId) {
        try {
          if (!(await updateLead(c.leadId, { assignedTo }))) throw new Error("Linked lead unavailable");
        } catch {
          return data(
            {
              error: `The conversation assignment was saved, but its linked inquiry could not be updated. Open the related lead to check its assignment. Conversation: ${c.name}.`,
              partial: true,
              conversationId: id,
              leadId: c.leadId,
            },
            { status: 503 },
          );
        }
      }
      return data({
        ok: true,
        conversationId: id,
        notice: assignedTo ? "Conversation assignment updated." : "Conversation unassigned.",
      });
    }
    if (!canReplyConversation(identity, c))
      throw new Response("Assign this conversation to yourself before replying.", { status: 403 });
    if (intent === "close" || intent === "reopen") {
      if ((intent === "close" && c.status !== "open") || (intent === "reopen" && c.status !== "closed"))
        return data(
          {
            error: "This conversation’s status has changed. Refresh the inbox before trying again.",
            refresh: true,
          },
          { status: 409 },
        );
      await updateConversation(c, { status: intent === "close" ? "closed" : "open" });
      return data({
        ok: true,
        conversationId: id,
        notice: intent === "close" ? "Conversation closed." : "Conversation reopened.",
      });
    }
    if (intent !== "send") return data({ error: "Unknown action." }, { status: 400 });
    await sendMessage(
      c,
      { id: identity.id, name: identity.name || "Admissions team", role: "staff" },
      String(form.get("body") || ""),
      String(form.get("messageId") || ""),
    );
    return data({ ok: true });
  } catch (e) {
    if (e instanceof Response)
      return data(
        { error: await e.text(), ...(e.status === 409 || e.status === 403 ? { refresh: true } : {}) },
        { status: e.status },
      );
    return data(
      { error: "Could not complete this action. Please retry; your draft has been kept." },
      { status: 503 },
    );
  }
}
export default function Inbox({ loaderData: d, actionData }: Route.ComponentProps) {
  const revalidator = useRevalidator(),
    reply = useFetcher<typeof action>(),
    messages = useRef<HTMLDivElement>(null),
    following = useRef(true),
    lastConversation = useRef<string | undefined>(undefined),
    messageIds = useRef<Record<string, string>>({}),
    sendingFor = useRef(""),
    navigation = useNavigation();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [replyEdited, setReplyEdited] = useState("");
  const [partialNotices, setPartialNotices] = useState<
    { id: string; text: string; leadId: string; context: string }[]
  >([]);
  const [successNotice, setSuccessNotice] = useState<{ id: string; text: string } | null>(null);
  const [drawer, setDrawer] = useState<"info" | "trash" | "close" | null>(null);
  const [newMessages, setNewMessages] = useState(false);
  const lastMessage = useRef<string | undefined>(undefined);
  const pendingChatRefresh = useRef(false);
  const checkingSession = useRef(false),
    mounted = useRef(true);
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false);
  const workspace = useOutletContext<
    | {
        sessionExpired: boolean;
        alertsReady?: boolean;
        alertEvents?: (WorkspaceEvent & { unread: boolean })[];
      }
    | undefined
  >();
  useUnsavedChanges(hasChatDrafts(drafts));
  const location = useLocation(),
    navigate = useNavigate();
  const [query, setQuery] = useState(d.q);
  const dirtySearch = useRef(false);
  const replyField = useRef<HTMLTextAreaElement>(null);
  const roomName = useRef<HTMLHeadingElement>(null);
  const pendingFocus = useRef("");
  useEffect(() => {
    if (!dirtySearch.current) setQuery(d.q);
  }, [d.q]);
  useEffect(() => {
    if (!dirtySearch.current || d.q === query.trim()) return;
    const timer = window.setTimeout(() => {
      dirtySearch.current = false;
      void navigate(chatURL({ q: query.trim() }), { replace: true, preventScrollReset: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query, d.status, d.queue, d.q]);
  const replySessionExpired =
    !!reply.data && "sessionExpired" in reply.data && reply.data.sessionExpired === true;
  const current = useRef({ drafts, expired: false, busy: false, userId: d.identity.id });
  current.current = {
    drafts,
    expired: !!workspace?.sessionExpired || replySessionExpired,
    busy: revalidator.state !== "idle" || reply.state !== "idle" || navigation.state !== "idle",
    userId: d.identity.id,
  };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function refreshChat() {
    if (current.current.expired) return;
    if (current.current.busy || checkingSession.current) {
      pendingChatRefresh.current = true;
      return;
    }
    if (!hasChatDrafts(current.current.drafts)) {
      void revalidator.revalidate();
      return;
    }
    checkingSession.current = true;
    void fetch("/api/admin/session", { cache: "no-store", redirect: "error" })
      .then(async (response) => {
        if (!mounted.current) return;
        if (response.status === 401) {
          pendingChatRefresh.current = false;
          window.dispatchEvent(new Event("sbh-session-expired"));
          return;
        }
        if (!response.ok) {
          setSessionCheckFailed(true);
          return;
        }
        const session = await response.json();
        if (!mounted.current) return;
        if (session.userId !== current.current.userId) {
          pendingChatRefresh.current = false;
          window.dispatchEvent(new Event("sbh-session-expired"));
          return;
        }
        setSessionCheckFailed(false);
        if (current.current.expired) return;
        if (current.current.busy) {
          pendingChatRefresh.current = true;
          return;
        }
        pendingChatRefresh.current = false;
        void revalidator.revalidate();
      })
      .catch(() => {
        if (mounted.current) setSessionCheckFailed(true);
      })
      .finally(() => {
        checkingSession.current = false;
      });
  }
  useChatUpdates(d.enabled && !workspace?.sessionExpired && !replySessionExpired, "staff", refreshChat);
  useEffect(() => {
    if (
      pendingChatRefresh.current &&
      !workspace?.sessionExpired &&
      !replySessionExpired &&
      revalidator.state === "idle" &&
      reply.state === "idle" &&
      navigation.state === "idle"
    ) {
      pendingChatRefresh.current = false;
      refreshChat();
    }
  }, [revalidator.state, reply.state, navigation.state, workspace?.sessionExpired, replySessionExpired]);
  useEffect(() => {
    if (
      actionData &&
      "partial" in actionData &&
      "error" in actionData &&
      "conversationId" in actionData &&
      "leadId" in actionData &&
      typeof actionData.conversationId === "string" &&
      typeof actionData.leadId === "string"
    ) {
      const id = actionData.conversationId,
        context = new URLSearchParams(location.search);
      context.set("id", id);
      const notice = { id, text: actionData.error, leadId: actionData.leadId, context: context.toString() };
      setPartialNotices((current) => [...current.filter((item) => item.id !== id), notice]);
      void revalidator.revalidate();
    }
  }, [actionData]);
  useEffect(() => {
    if (
      actionData &&
      "notice" in actionData &&
      typeof actionData.notice === "string" &&
      "conversationId" in actionData &&
      typeof actionData.conversationId === "string"
    )
      setSuccessNotice({ id: actionData.conversationId, text: actionData.notice });
  }, [actionData]);
  useEffect(() => {
    if (navigation.formMethod === "POST") setSuccessNotice(null);
  }, [navigation.formMethod]);
  useEffect(() => {
    const conversation = d.selected?.$id;
    if (conversation !== lastConversation.current) {
      setDrawer(null);
      setSuccessNotice(null);
      if (lastConversation.current !== undefined || conversation)
        roomName.current?.focus({ preventScroll: true });
      following.current = true;
      lastMessage.current = undefined;
      setNewMessages(false);
    }
    lastConversation.current = conversation;
    if (d.messagesUnavailable) return;
    const latest = d.messages.at(-1)?.$id;
    if (hasUnseenChatMessage(lastMessage.current, latest, following.current)) setNewMessages(true);
    lastMessage.current = latest;
    if (following.current && messages.current) messages.current.scrollTop = messages.current.scrollHeight;
  }, [d.messages, d.messagesUnavailable, d.selected?.$id]);
  useEffect(() => {
    if (reply.state === "idle" && reply.data && "ok" in reply.data) {
      const sentTo = sendingFor.current;
      delete messageIds.current[sentTo];
      if (pendingFocus.current === sentTo && lastConversation.current === sentTo) {
        following.current = true;
        setNewMessages(false);
        if (messages.current) messages.current.scrollTop = messages.current.scrollHeight;
        replyField.current?.focus({ preventScroll: true });
      }
      pendingFocus.current = "";
      sendingFor.current = "";
      setDrafts((current) => {
        const next = { ...current };
        delete next[sentTo];
        return next;
      });
    }
  }, [reply.state, reply.data]);
  const busy = navigation.state !== "idle" || reply.state !== "idle";
  const selected = d.selected,
    editable =
      selected &&
      selected.status !== "deleted" &&
      canWork(d.identity.role, d.identity.id, selected.assignedTo);
  const assignable = d.staff.filter((s) => s.active && s.role !== "viewer");

  function chatURL(changes: { id?: string; q?: string; queue?: string; status?: string }) {
    const { q, status, queue, id } = { q: d.q, status: d.status, queue: d.queue, ...changes };
    const p = new URLSearchParams();
    if (id) p.set("id", id);
    if (status !== "open") p.set("status", status);
    if (q) p.set("q", q);
    if (queue !== "all") p.set("queue", queue);
    return "/admin/chat" + (p.size ? "?" + p : "");
  }
  function filter(changes: { queue?: string; status?: string; q?: string }) {
    dirtySearch.current = false;
    void navigate(chatURL({ q: query.trim(), ...changes }), { preventScrollReset: true });
  }
  const unread = new Map<string, number>();
  if (workspace?.alertsReady)
    for (const event of workspace.alertEvents ?? []) {
      if (event.kind === "chat" && event.unread) unread.set(event.to, (unread.get(event.to) || 0) + 1);
    }
  const unreadFor = (id: string) => unread.get("/admin/chat?id=" + encodeURIComponent(id)) || 0;
  const who = (id: string) =>
    !id
      ? "Unassigned"
      : id === d.identity.id
        ? "You"
        : d.staff.find((s) => s.id === id)?.name || "Assigned staff";
  const own = selected?.assignedTo === d.identity.id;
  const agent = d.identity.role === "agent",
    canAssign = can(d.identity.role, "assign");
  const canClaim =
    selected && !selected.assignedTo && selected.status !== "deleted" && can(d.identity.role, "reply");
  const canRemove = can(d.identity.role, "delete");
  const next =
    d.conversations.find((c) => unreadFor(c.$id)) ||
    d.conversations.find((c) => c.assignedTo === d.identity.id) ||
    d.conversations[0];
  const unsent = selected && drafts[selected.$id]?.trim();
  const statusLabels = { open: "Open", all: "All active", closed: "Closed", deleted: "Trash" };
  const banner = (
    <button
      type="button"
      className="desk-link"
      disabled={busy || revalidator.state !== "idle"}
      onClick={() => void revalidator.revalidate()}
    >
      <Icon name="ArrowClockwise" />
      {revalidator.state === "idle" ? "Refresh inbox" : "Refreshing…"}
    </button>
  );
  const hidden = selected && (
    <>
      <input type="hidden" name="id" value={selected.$id} />
      <input type="hidden" name="staffId" value={d.identity.id} />
    </>
  );
  const claim = canClaim && (
    <Form method="post" onSubmit={() => setDrawer(null)}>
      {hidden}
      <button className="desk-btn accent" name="intent" value="claim" disabled={busy || d.staffUnavailable}>
        Assign to me
      </button>
    </Form>
  );
  const statusControl =
    selected &&
    editable &&
    (selected.status === "open" ? (
      <button
        className="desk-btn secondary"
        type="button"
        onClick={() => setDrawer("close")}
        disabled={busy}
      >
        <Icon name="CheckCircle" />
        Close chat
      </button>
    ) : (
      <Form method="post" onSubmit={() => setDrawer(null)}>
        {hidden}
        <button className="desk-btn" name="intent" value="reopen" disabled={busy}>
          <Icon name="ArrowBendUpLeft" />
          Reopen chat
        </button>
      </Form>
    ));
  const details = selected && drawer && (
    <Sheet
      title={
        drawer === "info"
          ? "Conversation details"
          : drawer === "close"
            ? "Close this conversation?"
            : selected.status === "deleted"
              ? "Restore this conversation?"
              : "Move to Trash?"
      }
      variant={drawer === "info" ? "drawer" : "dialog"}
      onClose={() => setDrawer(null)}
    >
      {drawer === "info" ? (
        <div className="desk-stack">
          <div className="desk-staff-card">
            <Portrait name={selected.name} />
            <div>
              <h3>{selected.name}</h3>
              <p>{selected.email}</p>
            </div>
          </div>
          <dl className="desk-facts">
            <div>
              <dt>Started</dt>
              <dd>{formatFacilityTimestamp(selected.$createdAt)}</dd>
            </div>
            <div>
              <dt>Assigned to</dt>
              <dd>{who(selected.assignedTo)}</dd>
            </div>
          </dl>
          {selected.leadId && (!agent || own) && (
            <Link
              className="desk-btn secondary"
              to={withChatContext("/admin/leads/" + encodeURIComponent(selected.leadId), location.search)}
            >
              <Icon name="ClipboardText" />
              View linked inquiry <Icon name="ArrowRight" />
            </Link>
          )}
          {selected.status !== "deleted" && canAssign && (
            <Form
              method="post"
              className="desk-stack desk-chat-assign"
              key={selected.assignedTo}
              onSubmit={() => setDrawer(null)}
            >
              {hidden}
              <input type="hidden" name="previousOwner" value={selected.assignedTo || ""} />
              <label className="desk-field">
                Assign conversation
                <select
                  name="assignedTo"
                  defaultValue={selected.assignedTo || ""}
                  disabled={busy || d.staffUnavailable}
                >
                  <option value="">Unassigned</option>
                  {selected.assignedTo && !assignable.some((s) => s.id === selected.assignedTo) && (
                    <option value={selected.assignedTo} disabled>
                      {who(selected.assignedTo)} (unavailable)
                    </option>
                  )}
                  {assignable.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name || "Staff member"}
                      {s.id === d.identity.id ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              {d.staffUnavailable ? (
                <p>Assignments are unavailable. Refresh the staff list and try again.</p>
              ) : (
                selected.leadId && <p>Saving also assigns the linked inquiry to this person.</p>
              )}
              <button
                className="desk-btn"
                name="intent"
                value="assign"
                disabled={busy || d.staffUnavailable}
              >
                Save assignment
              </button>
            </Form>
          )}
          <div className="desk-actions">
            {claim}
            {statusControl}
            {canRemove && (
              <button
                type="button"
                className="desk-btn secondary"
                onClick={() => setDrawer("trash")}
                disabled={busy}
              >
                <Icon name={selected.status === "deleted" ? "ArrowBendUpLeft" : "Trash"} />
                {selected.status === "deleted" ? "Restore chat" : "Move to Trash"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <Form method="post" className="desk-stack" onSubmit={() => setDrawer(null)}>
          {hidden}
          <p>
            {drawer === "close"
              ? `This ends the live chat with ${selected.name}. You can reopen it from Closed.`
              : selected.status === "deleted"
                ? "This conversation will return to Closed. Reopen it to send a reply."
                : `This moves ${selected.name}’s messages to Trash. The linked inquiry is kept separately.`}
          </p>
          {unsent && <p>Your unsent reply stays in this tab. It won’t be sent.</p>}
          <div className="desk-actions">
            <button
              type="button"
              data-initial-focus
              className="desk-btn secondary"
              onClick={() => setDrawer(null)}
            >
              Cancel
            </button>
            <button
              name="intent"
              value={drawer === "close" ? "close" : selected.status === "deleted" ? "restore" : "trash"}
              className="desk-btn"
              disabled={busy}
            >
              {drawer === "close"
                ? "Close chat"
                : selected.status === "deleted"
                  ? "Restore chat"
                  : "Move to Trash"}
            </button>
          </div>
        </Form>
      )}
    </Sheet>
  );
  return (
    <div className="desk-chat">
      {!d.enabled && <Notice error>Live chat is temporarily unavailable. Please try again shortly.</Notice>}
      {sessionCheckFailed && !workspace?.sessionExpired && (
        <Notice error>
          We couldn’t check your session. Your draft is still here. Updates will retry automatically.
        </Notice>
      )}
      {d.staffUnavailable && (
        <Notice error>
          Staff names and assignments are temporarily unavailable. {!d.conversationsUnavailable && banner}
        </Notice>
      )}
      {d.conversationsUnavailable && (
        <Notice error>Conversations couldn’t be loaded. Your drafts are still here. {banner}</Notice>
      )}
      {actionData && "error" in actionData && !("partial" in actionData) && (
        <Notice error>
          {actionData.error}
          {"refresh" in actionData && banner}
          {"sessionExpired" in actionData && !workspace?.sessionExpired && (
            <Link
              className="desk-link"
              to={`/admin/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`}
            >
              Sign in again
            </Link>
          )}
        </Notice>
      )}
      {partialNotices.map((n) => (
        <Notice key={n.id} error>
          {n.text}
          <div className="desk-actions">
            <Link
              className="desk-link"
              to={withChatContext(`/admin/leads/${encodeURIComponent(n.leadId)}`, n.context)}
            >
              Open related lead
            </Link>
            <button
              type="button"
              className="desk-link"
              onClick={() => setPartialNotices((list) => list.filter((item) => item.id !== n.id))}
            >
              Dismiss
            </button>
          </div>
        </Notice>
      ))}
      <div className={"desk-chat-window" + (selected ? " has-chat" : "")}>
        <aside className="desk-threads" aria-label="Conversation list">
          <div className="desk-thread-top">
            <div className="desk-row-title">
              <h2>Conversations</h2>
              <IconButton
                label="Refresh conversations"
                icon="ArrowClockwise"
                disabled={busy || revalidator.state !== "idle"}
                onClick={() => void revalidator.revalidate()}
              />
            </div>
            <Form
              method="get"
              className="desk-thread-tools"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                filter({});
              }}
            >
              <label className="desk-search">
                <Icon name="MagnifyingGlass" />
                <input
                  type="search"
                  name="q"
                  maxLength={256}
                  value={query}
                  aria-label="Find a visitor"
                  placeholder="Name or email"
                  autoComplete="off"
                  onChange={(e) => {
                    dirtySearch.current = e.target.value.trim() !== d.q;
                    setQuery(e.target.value);
                  }}
                />
              </label>
              <select
                className="desk-compact-select"
                aria-label="Conversation status"
                name="status"
                value={d.status}
                onChange={(e) => filter({ status: e.target.value })}
              >
                {(["open", "all", "closed", "deleted"] as const).map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]} ({d.counts[status]})
                  </option>
                ))}
              </select>
              <select
                className="desk-compact-select"
                aria-label="Assigned to"
                name="queue"
                value={d.queue}
                onChange={(e) => filter({ queue: e.target.value })}
              >
                <option value="all">Everyone</option>
                <option value="mine">Assigned to me</option>
                <option value="unassigned">Unassigned</option>
                {canAssign &&
                  d.staff.map((s) => (
                    <option key={s.id} value={"staff:" + s.id}>
                      {s.name || "Staff member"}
                      {!s.active && " (disabled)"}
                    </option>
                  ))}
                {d.queue.startsWith("staff:") && !d.staff.some((s) => "staff:" + s.id === d.queue) && (
                  <option value={d.queue}>Selected staff</option>
                )}
              </select>
            </Form>
          </div>
          <div className="desk-thread-list">
            {d.conversations.map((c) => {
              const count = unreadFor(c.$id),
                draft = !!drafts[c.$id]?.trim();
              return (
                <Link
                  to={chatURL({ id: c.$id })}
                  key={c.$id}
                  preventScrollReset
                  aria-current={c.$id === selected?.$id ? "page" : undefined}
                >
                  <Portrait name={c.name} />
                  <span>
                    <strong>{c.name}</strong>
                    <small>{draft ? "Unsent draft" : who(c.assignedTo)}</small>
                  </span>
                  <span>
                    <time dateTime={c.$updatedAt} title={formatFacilityTimestamp(c.$updatedAt)}>
                      {shortTime(c.$updatedAt, d.today)}
                    </time>
                    {count ? (
                      <b aria-label={`${count} unread`}>{count}</b>
                    ) : (
                      <small>
                        {c.status === "deleted" ? "Trash" : c.status === "closed" ? "Closed" : "Open"}
                      </small>
                    )}
                  </span>
                </Link>
              );
            })}
            {d.enabled && !d.conversationsUnavailable && !d.conversations.length && (
              <Blank
                icon="ChatsCircle"
                title={
                  d.q || d.queue !== "all"
                    ? "No conversations match these filters"
                    : "No conversations here"
                }
              >
                {d.q || d.queue !== "all" ? (
                  <Link
                    className="desk-link"
                    to="/admin/chat"
                    onClick={() => {
                      dirtySearch.current = false;
                      setQuery("");
                    }}
                  >
                    Clear filters
                  </Link>
                ) : (
                  "New messages will appear in Open."
                )}
              </Blank>
            )}
          </div>
        </aside>

        <section
          className="desk-room"
          aria-label={selected ? `Conversation with ${selected.name}` : "Conversation details"}
        >
          {selected ? (
            <>
              <header className="desk-room-top">
                <Link
                  className="desk-room-back desk-icon-button"
                  to={adminBackLink(location.pathname, location.search)?.to || "/admin/chat"}
                  aria-label="Back to inbox"
                >
                  <Icon name="ArrowLeft" />
                </Link>
                <Portrait name={selected.name} />
                <div>
                  <h2 ref={roomName} tabIndex={-1}>
                    {selected.name}
                  </h2>
                  <span>
                    {selected.status === "open"
                      ? "Open"
                      : selected.status === "closed"
                        ? "Closed"
                        : "Trash"}{" "}
                    · {own ? "Assigned to you" : who(selected.assignedTo)}
                  </span>
                </div>
                <div className="desk-actions">{claim || statusControl}</div>
                <button
                  type="button"
                  className="desk-btn secondary"
                  onClick={() => setDrawer("info")}
                  aria-haspopup="dialog"
                  aria-label="Conversation details and actions"
                >
                  <Icon name="Info" />
                  <span>Details</span>
                </button>
              </header>
              {successNotice && successNotice.id === selected.$id && (
                <div className="desk-chat-feedback" role="status">
                  {successNotice.text}
                  <IconButton label="Dismiss" icon="X" onClick={() => setSuccessNotice(null)} />
                </div>
              )}
              <div className="desk-paper">
                <div
                  role="log"
                  aria-label="Message history"
                  aria-relevant="additions"
                  tabIndex={0}
                  className="desk-chat-history"
                  ref={messages}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    following.current = isNearChatBottom(el.scrollTop, el.clientHeight, el.scrollHeight);
                    if (following.current) setNewMessages(false);
                  }}
                >
                  {d.messagesUnavailable ? (
                    <Notice error>Messages couldn’t be loaded. Your draft is still here. {banner}</Notice>
                  ) : d.messages.length ? (
                    d.messages.map((m, i) => {
                      const staff = m.senderRole === "staff",
                        byMe = m.senderId === d.identity.id;
                      const day = facilityDay(m.$createdAt),
                        prev = d.messages[i - 1];
                      const newDay = !prev || facilityDay(prev.$createdAt) !== day;
                      const grouped =
                        !newDay &&
                        m.senderId === prev.senderId &&
                        Date.parse(m.$createdAt) - Date.parse(prev.$createdAt) < 180000;
                      const sender = byMe ? "You" : m.senderName || (staff ? "Admissions" : selected.name);
                      return (
                        <Fragment key={m.$id}>
                          {newDay && (
                            <div className="desk-chat-date">
                              <time dateTime={day}>
                                {day === d.today ? "Today" : calendarDate(m.$createdAt)}
                              </time>
                            </div>
                          )}
                          <div
                            className={
                              "desk-message" + (staff ? " outbound" : "") + (grouped ? " grouped" : "")
                            }
                          >
                            <strong className={grouped ? "desk-visually-hidden" : ""}>
                              {sender}
                              {staff && !byMe && " · Staff"}
                            </strong>
                            <div>
                              <p>{m.body}</p>
                              <time dateTime={m.$createdAt} title={formatFacilityTimestamp(m.$createdAt)}>
                                {shortTime(m.$createdAt, day)}
                              </time>
                            </div>
                          </div>
                        </Fragment>
                      );
                    })
                  ) : (
                    <Blank icon="ChatsCircle" title="Conversation started">
                      There are no messages in this conversation yet.
                    </Blank>
                  )}
                </div>
                {newMessages && !d.messagesUnavailable && (
                  <button
                    type="button"
                    className="desk-btn desk-jump"
                    onClick={() => {
                      if (messages.current) messages.current.scrollTop = messages.current.scrollHeight;
                      following.current = true;
                      setNewMessages(false);
                    }}
                  >
                    <Icon name="ArrowDown" />
                    New messages
                  </button>
                )}
              </div>
              {reply.data &&
                "error" in reply.data &&
                sendingFor.current === selected.$id &&
                replyEdited !== selected.$id && (
                  <Notice error>
                    {reply.data.error}
                    {replySessionExpired && !workspace?.sessionExpired && (
                      <Link
                        to={
                          "/admin/login?redirectTo=" +
                          encodeURIComponent(location.pathname + location.search)
                        }
                        className="desk-link"
                      >
                        Sign in again
                      </Link>
                    )}
                    {"refresh" in reply.data && banner}
                  </Notice>
                )}
              {editable && selected.status === "open" ? (
                <reply.Form
                  key={selected.$id}
                  method="post"
                  className="desk-compose"
                  aria-busy={reply.state !== "idle"}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (
                      d.messagesUnavailable ||
                      busy ||
                      !unsent ||
                      workspace?.sessionExpired ||
                      replySessionExpired
                    )
                      return;
                    pendingFocus.current = selected.$id;
                    sendingFor.current = selected.$id;
                    setReplyEdited("");
                    const data = new FormData(event.currentTarget);
                    data.set("messageId", messageIdForConversation(messageIds.current, selected.$id));
                    void reply.submit(data, { method: "post" });
                  }}
                >
                  {hidden}
                  <input type="hidden" name="intent" value="send" />
                  <label htmlFor="desk-reply" className="desk-visually-hidden">
                    Reply to {selected.name}
                  </label>
                  <textarea
                    name="body"
                    id="desk-reply"
                    ref={replyField}
                    rows={2}
                    placeholder="Write a reply…"
                    autoComplete="off"
                    value={drafts[selected.$id] || ""}
                    maxLength={4000}
                    required
                    readOnly={
                      d.messagesUnavailable ||
                      !!workspace?.sessionExpired ||
                      replySessionExpired ||
                      reply.state !== "idle"
                    }
                    aria-describedby="reply-hint"
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing &&
                        window.matchMedia("(pointer:fine)").matches
                      ) {
                        e.preventDefault();
                        if (!busy && unsent) e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    onChange={(e) => {
                      const value = e.target.value;
                      setReplyEdited(selected.$id);
                      delete messageIds.current[selected.$id];
                      setDrafts((old) => ({ ...old, [selected.$id]: value }));
                    }}
                  />
                  <button
                    className="desk-btn"
                    aria-label="Send reply"
                    disabled={
                      busy ||
                      d.messagesUnavailable ||
                      !unsent ||
                      workspace?.sessionExpired ||
                      replySessionExpired
                    }
                  >
                    <Icon name="PaperPlaneTilt" />
                    <span>{reply.state === "idle" ? "Send" : "Sending…"}</span>
                  </button>
                  <small id="reply-hint">
                    <span>Enter to send · Shift + Enter for a new line</span>
                    {(drafts[selected.$id]?.length || 0) >= 3500 && (
                      <b>{drafts[selected.$id].length} / 4,000</b>
                    )}
                  </small>
                </reply.Form>
              ) : (
                <div className="desk-no-compose">
                  <p>
                    {d.identity.role === "viewer"
                      ? "You have read-only access."
                      : selected.status === "deleted"
                        ? "This conversation is in Trash."
                        : selected.status === "closed"
                          ? "This conversation is closed."
                          : "Assign this conversation to yourself to reply."}
                  </p>
                  {selected.status === "deleted" && canRemove ? (
                    <button className="desk-btn secondary" type="button" onClick={() => setDrawer("trash")}>
                      Restore chat
                    </button>
                  ) : (
                    claim || statusControl
                  )}
                  {unsent && <p>You have an unsent draft in this conversation.</p>}
                </div>
              )}
              {details}
            </>
          ) : (
            <div className="desk-chat-welcome">
              <Blank
                icon="ChatsCircle"
                title={
                  new URLSearchParams(location.search).has("id")
                    ? "Conversation unavailable"
                    : "Admissions inbox"
                }
              >
                {d.conversationsUnavailable
                  ? "We’ll retry loading the inbox."
                  : new URLSearchParams(location.search).has("id")
                    ? "This conversation may have been reassigned."
                    : next
                      ? "Choose a conversation to review the exchange, reply or open the linked inquiry."
                      : "Conversations will appear here when visitors contact Admissions."}
              </Blank>
              {next && (
                <Link to={chatURL({ id: next.$id })} className="desk-btn secondary">
                  {unreadFor(next.$id) ? "Open next unread" : "Open latest conversation"}
                  <Icon name="ArrowRight" />
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const zone = "America/New_York";
const clock = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
const monthDay = new Intl.DateTimeFormat("en-US", { timeZone: zone, month: "short", day: "numeric" });
const dateText = new Intl.DateTimeFormat("en-US", {
  timeZone: zone,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
function shortTime(value: string, today?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return (facilityDay(value) === today ? clock : monthDay).format(new Date(value));
}
function calendarDate(value: string) {
  return value && Number.isFinite(Date.parse(value))
    ? dateText.format(new Date(value))
    : "Date unavailable";
}
