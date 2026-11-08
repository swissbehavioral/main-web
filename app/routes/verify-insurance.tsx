import { data } from "react-router";
import { PageCopyProvider } from "../components/page-copy";
import VerifyInsurance from "../components/original-pages/verify-insurance";
import { contentMeta } from "../lib/content-meta";
import { getPublishedContent } from "../lib/content.server";
import { localizedMeta } from "../lib/locale";
import type { Route } from "./+types/verify-insurance";

export async function loader() {
  const doc = await getPublishedContent("/verify-insurance");
  if (!doc || doc.kind !== "page") throw data("Verification page not found", { status: 404 });
  return { doc };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  return localizedMeta(contentMeta(loaderData?.doc), matches);
}

export default function Page({ loaderData }: Route.ComponentProps) {
  return <PageCopyProvider doc={loaderData.doc}><VerifyInsurance /></PageCopyProvider>;
}
