export function messageIdForConversation(ids: Record<string, string>, conversation: string) {
  return ids[conversation] ||= crypto.randomUUID();
}
