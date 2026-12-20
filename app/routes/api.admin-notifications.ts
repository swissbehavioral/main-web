import { data } from "react-router";
import { requireAdmin } from "../lib/auth.server";
import { privateHeaders } from "../lib/security.server";
import { listLeadSignals } from "../lib/leads.server";
import { listConversationSignals, type ChatMessage } from "../lib/chat.server";
import { appwriteConfig, getDatabases, isAppwriteConfigured, Query } from "../lib/appwrite.server";
import { leadEvents, type AlertKind, type WorkspaceEvent } from "../lib/admin-alerts";
async function chatEvents(identity: Awaited<ReturnType<typeof requireAdmin>>) {
  if (!isAppwriteConfigured()) return [];
  const open = await listConversationSignals(identity);
  const events: WorkspaceEvent[] = [];

  // Read only the latest sender for each authorized conversation. A busy
  // conversation can fill a page, so query the remaining IDs again separately.
  for (let start = 0; start < open.length; start += 24) {
    const group = open.slice(start, start + 24);
    const latest = new Map<string, ChatMessage>();
    const remaining = new Set(group.map((c) => c.$id));
    while (remaining.size) {
      const size = remaining.size;
      const messages = await getDatabases().listDocuments<ChatMessage>({
        databaseId: appwriteConfig.databaseId,
        collectionId: "messages",
        queries: [
          Query.equal("conversationId", [...remaining]),
          Query.select(["$id", "$createdAt", "conversationId", "senderRole"]),
          Query.orderDesc("$createdAt"),
          Query.limit(100),
        ],
      });
      for (const message of messages.documents) {
        if (remaining.delete(message.conversationId)) latest.set(message.conversationId, message);
      }
      if (messages.documents.length < 100) break;
      if (size === remaining.size) throw new Error("Chat update incomplete");
    }
    for (const c of group) {
      const message = latest.get(c.$id);
      if (message && message.senderRole !== "visitor") continue;
      events.push({
        id: message ? `message:${message.$id}` : `chat:${c.$id}`,
        kind: "chat",
        at: message?.$createdAt || c.$createdAt,
        to: `/admin/chat?id=${encodeURIComponent(c.$id)}`,
      });
    }
  }

  return events;
}

export async function loader({ request }: { request: Request }) {
  let identity: Awaited<ReturnType<typeof requireAdmin>>;
  try {
    identity = await requireAdmin(request);
  } catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data({ error: "Session expired" }, { status: 401, headers: privateHeaders });
    throw error;
  }
  const [leads, chat] = await Promise.allSettled([listLeadSignals(), chatEvents(identity)]);
  const events: WorkspaceEvent[] = [];
  const delayed: AlertKind[] = [];
  if (leads.status === "fulfilled") events.push(...leadEvents(leads.value, identity));
  else delayed.push("inquiry", "insurance");
  if (chat.status === "fulfilled") events.push(...chat.value);
  else delayed.push("chat");
  return data({ events, delayed, userId: identity.id }, { headers: privateHeaders });
}
