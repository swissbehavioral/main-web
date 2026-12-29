import type { ShouldRevalidateFunctionArgs } from "react-router";

/** Preserve language and campaign parameters on the directory. Only pass
 * directory choices to a biography's return link. */
export function directoryParams(group: string | null, view: string | null, existing?: URLSearchParams) {
  const params = new URLSearchParams(existing);
  if (group === "clinical" || group === "organization") params.set("group", group);
  else params.delete("group");
  if (view === "list") params.set("view", view);
  else params.delete("view");
  return params;
}

export function directorySearch(params: URLSearchParams) {
  const choices = directoryParams(params.get("group"), params.get("view"));
  return choices.size ? "?" + choices : "";
}

/** Changing how the profiles are displayed is entirely local.
 * Every other navigation, language switch and form keeps the router default. */
export function revalidateTeamDirectory({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (
    !formMethod &&
    currentUrl.pathname === nextUrl.pathname &&
    /^\/team\/?$/.test(currentUrl.pathname) &&
    currentUrl.search !== nextUrl.search
  ) {
    const unchanged = (url: URL) => directoryParams("all", "portraits", url.searchParams).toString();
    if (unchanged(currentUrl) === unchanged(nextUrl)) return false;
  }
  return defaultShouldRevalidate;
}
