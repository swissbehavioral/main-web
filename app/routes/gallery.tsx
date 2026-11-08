import { data } from "react-router";
import { PageCopyProvider } from "../components/page-copy";
import { Gallery } from "../components/original-pages/gallery";
import { contentMeta } from "../lib/content-meta";
import { getPublishedContent } from "../lib/content.server";
import { localizedMeta } from "../lib/locale";
import type { Route } from "./+types/gallery";

export async function loader({ params }: Route.LoaderArgs) {
  if (params.location !== "office" && params.location !== "lodging")
    throw data("Gallery not found", { status: 404 });
  const doc = await getPublishedContent(`/gallery/${params.location}`);
  if (!doc || doc.kind !== "page") throw data("Gallery not found", { status: 404 });
  return { doc, location: params.location } as const;
}

export function meta({ loaderData, matches }: Route.MetaArgs) {
  return localizedMeta(contentMeta(loaderData?.doc), matches);
}

export default function Page({ loaderData }: Route.ComponentProps) {
  return <PageCopyProvider doc={loaderData.doc}><Gallery location={loaderData.location} /></PageCopyProvider>;
}
