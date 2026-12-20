export function hasChatDrafts(drafts: Record<string, string>) {
  return Object.values(drafts).some(draft => draft.trim().length > 0);
}
