import { data } from "react-router";
import { requireAdmin } from "../lib/auth.server";
import { privateHeaders } from "../lib/security.server";
import { listLeads } from "../lib/leads.server";
import { listConversations, type ChatMessage } from "../lib/chat.server";
import {
  appwriteConfig,
  getDatabases,
  isAppwriteConfigured,
  Query,
} from "../lib/appwrite.server";
import { leadEvents, type AlertKind, type WorkspaceEvent } from "../lib/admin-alerts";
async function chatEvents(identity: Awaited<ReturnType<typeof requireAdmin>>) {
  if (!isAppwriteConfigured()) return [];
  const conversations = await listConversations(identity);
  const events: WorkspaceEvent[] = [];
  const open = conversations.filter((c) => c.status === "open");
  // Bounded parallel reads, restricted to conversations this staff member may read.
  for (let i = 0; i < open.length; i += 8)
    await Promise.all(
      open.slice(i, i + 8).map(async (c) => {
        const latest = await getDatabases().listDocuments<ChatMessage>({
          databaseId: appwriteConfig.databaseId,
          collectionId: "messages",
          queries: [
            Query.equal("conversationId", [c.$id]),
            Query.orderDesc("$createdAt"),
            Query.limit(1),
          ],
        });
        const message = latest.documents[0];
        if (message && message.senderRole !== "visitor") return;
        events.push({
          id: message ? `message:${message.$id}` : `chat:${c.$id}`,
          kind: "chat",
          at: message?.$createdAt || c.$createdAt,
          to: `/admin/chat?id=${encodeURIComponent(c.$id)}`,
        });
      }),
    );
  return events;
}

export async function loader({ request }: { request: Request }) {
  let identity: Awaited<ReturnType<typeof requireAdmin>>;
  try { identity = await requireAdmin(request); }
  catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data({ error: "Session expired" }, { status: 401, headers: privateHeaders });
    throw error;
  }
  const [leads, chat] = await Promise.allSettled([listLeads(), chatEvents(identity)]);
  const events: WorkspaceEvent[] = [];
  const delayed: AlertKind[] = [];
  if (leads.status === "fulfilled") events.push(...leadEvents(leads.value, identity));
  else delayed.push("inquiry", "insurance");
  if (chat.status === "fulfilled") events.push(...chat.value);
  else delayed.push("chat");
  return data({ events, delayed, userId: identity.id }, { headers: privateHeaders });
}
