import { StaffProfile } from "../components/staff-profile";
import { getStaffProfile } from "../lib/staff-profile";
import { ResourcesExperience } from "../components/resources-experience";
import { toResourcePost } from "../lib/resource-adapter";
import { data } from "react-router";
import { useEffect } from "react";
import { savedPreviewAnchor } from "../lib/page-editor-sections";
import { requirePermission } from "../lib/auth.server";
import { getContentRecord, listPublishedPosts } from "../lib/content.server";
import { privateHeaders } from "../lib/security.server";
import { ContentBlocks } from "../components/content-blocks";
import { ContractPage } from "../components/contract-page";
import { HomeExperience } from "../components/home-experience";
import type { Route } from "./+types/admin.content-preview";
export async function loader({ request, params }: Route.LoaderArgs) {
  await requirePermission(request, "content");
  const record = await getContentRecord(params.id);
  if (!record) throw data("Content not found", { status: 404 });
  const search = new URL(request.url).searchParams;
  const memberId = search.get("member");
  const member = record.id === "page-team" && memberId ? getStaffProfile(record.draft, memberId) : undefined;
  if (memberId && !member) throw data("Profile not found", { status: 404 });
  return data(
    {
      member,
      previewAnchor: savedPreviewAnchor(record.id, search.get("section")),
      live: !!record.published && !record.archived,
      doc: { ...record.draft, customized: true },
      posts:
        record.path === "/resources"
          ? (await listPublishedPosts()).map(toResourcePost)
          : [],
    },
    { headers: privateHeaders },
  );
}
export function meta() {
  return [
    { title: "Private draft preview | SBH" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}
export default function Preview({
  loaderData: { doc, posts, member, live, previewAnchor },
}: Route.ComponentProps) {
  useEffect(() => {
    if (previewAnchor && !window.location.hash && window.scrollY === 0)
      document.getElementById(previewAnchor)?.scrollIntoView({ behavior: "instant" });
  }, [previewAnchor]);
  return (
    <div className="cms-private-preview">
      <div className="draft-preview-banner">
        {live ? "Private saved draft. Visitors see the published version." : "Private saved draft. This content is not currently published."}
      </div>
      <div className="public-body">
        {member ? <StaffProfile member={member} /> : doc.kind === "post" ? (
          <article className="management-card article-reading">
            <p>{doc.category}</p>
            <h1 className="cms-preview-title">{doc.title}</h1>
            <p>{doc.summary}</p>
            <ContentBlocks blocks={doc.body} />
          </article>
        ) : doc.path === "/resources" ? (
          <ResourcesExperience doc={doc} posts={posts} />
        ) : doc.path === "/" ? (
          <HomeExperience doc={doc} />
        ) : (
          <ContractPage doc={doc} preview />
        )}
      </div>
    </div>
  );
}

export function headers() {
  return privateHeaders;
}
