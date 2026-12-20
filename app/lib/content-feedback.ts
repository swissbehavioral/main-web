export function contentSaveMessage(intent: string | null, published: boolean) {
  switch (intent) {
    case "publish": return "Changes published to the public website.";
    case "unpublish": return "Article unpublished. Its draft is still available here.";
    case "archive": return "Article archived and hidden from the public website.";
    case "restore": return "Article restored. Check its publishing status before sharing.";
    default: return published
      ? "Draft saved. The public site still shows the last published version."
      : "Draft saved. It is not publicly visible yet.";
  }
}
export function isContentEditField(name: string) {
  return !!name && name !== "confirmPublish" && name !== "confirmVisibility";
}
export function contentPendingMessage(intent: FormDataEntryValue | null | undefined) {
  switch (intent) {
    case "save": return "Saving draft…";
    case "publish": return "Publishing changes…";
    case "unpublish": return "Unpublishing article…";
    case "archive": return "Archiving article…";
    case "restore": return "Restoring article…";
    default: return "Updating content…";
  }
}
