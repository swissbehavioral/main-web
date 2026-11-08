import { data } from "react-router";
import { PageCopyProvider } from "../components/page-copy";
import SpeakWithAdmissions from "../components/original-pages/speak-with-admissions";
import { contentMeta } from "../lib/content-meta";
import { getPublishedContent } from "../lib/content.server";
import { localizedMeta } from "../lib/locale";
import type { Route } from "./+types/speak-with-admissions";

export async function loader() {
  const doc = await getPublishedContent("/speak-with-admissions");
  if (!doc || doc.kind !== "page") throw data("Admissions contact page not found", { status: 404 });
  return { doc };
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  return localizedMeta(contentMeta(loaderData?.doc), matches);
}

export default function Page({ loaderData }: Route.ComponentProps) {
  return <PageCopyProvider doc={loaderData.doc}><SpeakWithAdmissions /></PageCopyProvider>;
}
