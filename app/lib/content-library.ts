export function sortLibraryEntries<T extends { title: string; updatedAt: string }>(entries: T[], order: string): T[] {
  const title = (a: T, b: T) => a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  if (order === "title") return [...entries].sort(title);
  return [...entries].sort((a, b) => {
    const aTime = Date.parse(a.updatedAt), bTime = Date.parse(b.updatedAt);
    const aValid = Number.isFinite(aTime), bValid = Number.isFinite(bTime);
    if (aValid && bValid && aTime !== bTime) return bTime - aTime;
    if (aValid !== bValid) return aValid ? -1 : 1;
    return title(a, b);
  });
}
