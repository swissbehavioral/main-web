import { StaffProfile } from "../components/staff-profile";
import { getStaffProfile, teamEdits } from "../lib/staff-profile";
import { ResourcesExperience } from "../components/resources-experience";
import { toResourcePost } from "../lib/resource-adapter";
import { data, Link, useLocation } from "react-router";
import { Icon } from "../components/workspace/icon";
import { adminBackLink } from "../lib/admin-navigation";
import { useEffect } from "react";
import { savedPreviewAnchor } from "../lib/page-editor-sections";
import { requirePermission } from "../lib/auth.server";
import { getContentRecord, getPublishedContent, listPublishedPosts } from "../lib/content.server";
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
      staff: record.id === "page-home" ? teamEdits(await getPublishedContent("/team")) : undefined,
      previewAnchor: savedPreviewAnchor(record.id, search.get("section")),
      live: !!record.published && !record.archived,
      doc: { ...record.draft, customized: true },
      posts: record.path === "/resources" ? (await listPublishedPosts()).map(toResourcePost) : [],
    },
    { headers: privateHeaders },
  );
}
export function meta() {
  return [{ title: "Private draft preview | SBH" }, { name: "robots", content: "noindex, nofollow" }];
}
export default function Preview({
  loaderData: { doc, posts, member, live, previewAnchor, staff },
}: Route.ComponentProps) {
  const location = useLocation();
  const parent = adminBackLink(location.pathname, location.search);
  useEffect(() => {
    if (previewAnchor && !window.location.hash && window.scrollY === 0)
      document.getElementById(previewAnchor)?.scrollIntoView({ behavior: "instant" });
  }, [previewAnchor]);
  return (
    <div
      className="cms-private-preview public-body"
      onSubmitCapture={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <header className="desk-preview-header">
        <span>
          <Icon name="LockKey" />
          Private saved draft
        </span>
        <p>{live ? "Visitors see the published version." : "This content is currently unpublished."}</p>
        {parent && (
          <Link to={parent.to}>
            <Icon name="ArrowLeft" />
            {parent.label}
          </Link>
        )}
      </header>
      {member ? (
        <StaffProfile member={member} />
      ) : doc.kind === "post" ? (
        <main id="main-content" tabIndex={-1}>
          <article className="management-card article-reading">
            <p>{doc.category}</p>
            <h1 className="cms-preview-title">{doc.title}</h1>
            <p>{doc.summary}</p>
            <ContentBlocks blocks={doc.body} />
          </article>
        </main>
      ) : doc.path === "/resources" ? (
        <ResourcesExperience doc={doc} posts={posts} />
      ) : doc.path === "/" ? (
        <HomeExperience doc={doc} staff={staff} />
      ) : (
        <ContractPage doc={doc} preview />
      )}
    </div>
  );
}

export function headers() {
  return privateHeaders;
}
