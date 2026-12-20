import { readFormData } from "../lib/security.server";
import { pageSeeds } from "../data/content-seeds";
import { validatePageStructure } from "../lib/page-copy";
import { randomUUID } from "node:crypto";
import { data, redirect, useSearchParams } from "react-router";
import type { ShouldRevalidateFunctionArgs } from "react-router";
import { ContentEditor } from "../components/content-editor";
import { requirePermission } from "../lib/auth.server";
import { getContentRecord, saveContent } from "../lib/content.server";
import {
  validateContent,
  type ContentDocument,
  type ContentBlock,
  type ContentRecord,
} from "../lib/content.types";
import { sameOrigin, privateHeaders } from "../lib/security.server";
import { sanitizeLibrarySearch } from "../lib/admin-navigation";
import type { Route } from "./+types/admin.content-edit";
const blank = (): ContentRecord => {
  const id = randomUUID();
  return {
    id,
    kind: "post",
    path: "/resources/new-article",
    draft: {
      id,
      kind: "post",
      path: "/resources/new-article",
      title: "",
      eyebrow: "SBH JOURNAL",
      summary: "",
      metaDescription: "",
      body: [{ type: "paragraph", text: "" }],
      reviewRequired: false,
      reviewNotes: "",
      author: "",
      reviewer: "",
      sources: "",
      category: "",
      publishedAt: "",
    },
    published: null,
    archived: false,
    updatedAt: "new",
  };
};
// A failed save must not replace the form with a newer server revision.
export function shouldRevalidate({ actionResult, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return actionResult && typeof actionResult === "object" && "errors" in actionResult
    ? false : defaultShouldRevalidate;
}
export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requirePermission(request, "content");
  const record =
    params.id === "new" ? blank() : await getContentRecord(params.id);
  if (!record) throw data("Content not found", { status: 404 });
  return data({ record, staffId: user.id }, { headers: privateHeaders });
}
export async function action({ request, params }: Route.ActionArgs) {
  sameOrigin(request);
  let user: Awaited<ReturnType<typeof requirePermission>>;
  try { user = await requirePermission(request, "content"); }
  catch (error) {
    if (error instanceof Response && error.status >= 300 && error.status < 400)
      return data({ errors: ["Your session has expired. Your edits are still here. Copy them before signing in again."], sessionExpired: true }, { status: 401, headers: privateHeaders });
    throw error;
  }
  const form = await readFormData(request);
  if (form.get("staffId") !== user.id)
    return data({ errors: ["The signed-in account changed. Your edits were not saved; copy them before signing in again."], sessionExpired: true }, { status: 409, headers: privateHeaders });
  let existing: ContentRecord | undefined;
  try {
    existing = params.id === "new" ? blank() : await getContentRecord(params.id);
  } catch {
    return data({ errors: ["The current content could not be checked. Your edits are still here; copy them before reloading and try again."] }, { status: 503 });
  }
  if (!existing) return data({ errors: ["This content is no longer available. Copy your edits before leaving this page."] }, { status: 404 });
  const intent = String(form.get("intent"));
  if (!["save", "publish", "unpublish", "archive", "restore"].includes(intent))
    return data({ errors: ["Choose a valid action."] }, { status: 400 });
  let body: ContentBlock[];
  try {
    body = JSON.parse(String(form.get("body") || "[]"));
  } catch {
    return data(
      { errors: ["The block data could not be read."] },
      { status: 400 },
    );
  }
  const text = (name: string) => String(form.get(name) || "").trim();
  const doc: ContentDocument = {
    ...existing.draft,
    id: existing.id,
    path:
      existing.kind === "post" ? `/resources/${text("slug")}` : existing.path,
    title: text("title"),
    eyebrow: text("eyebrow"),
    summary: text("summary"),
    metaDescription: text("metaDescription"),
    seoTitle: form.has("seoTitle") ? text("seoTitle") : existing.draft.seoTitle,
    body,
    reviewRequired: existing.kind === "post" && form.get("reviewRequired") === "on",
    reviewNotes: existing.kind === "post" ? text("reviewNotes") : "",
    ...(existing.kind === "post"
      ? {
          author: text("author"),
          reviewer: text("reviewer"),
          sources: text("sources"),
          category: text("category"),
        }
      : {}),
  };
  const errors = validateContent(doc, intent === "publish");
  const seed = pageSeeds.find((seed) => seed.id === doc.id);
  if (seed && !errors.length) errors.push(...validatePageStructure(seed, doc, existing.draft));
  if (intent === "publish" && form.get("confirmPublish") !== "on")
    errors.push("Confirm that you have reviewed this content for publication.");
  if (
    ["archive", "restore", "unpublish"].includes(intent) &&
    form.get("confirmVisibility") !== "on"
  )
    errors.push("Confirm this visibility change.");
  if (errors.length) return data({ errors }, { status: 400 });
  try {
    await saveContent(
      doc,
      intent as "save" | "publish" | "unpublish" | "archive" | "restore",
      text("revision"),
      user.email,
    );
    const search = new URLSearchParams({ saved: "1", action: intent });
    const pane=text("editorPane");if(pane==="details"||pane==="seo")search.set("pane",pane);
    const section = text("editorSection");
    if (/^[a-z0-9-]{1,80}$/.test(section)) search.set("section", section);
    const library = sanitizeLibrarySearch(text("library"));
    if (library) search.set("library", library);
    return redirect(`/admin/content/${doc.id}?${search}`);
  } catch (e) {
    if (e instanceof Response)
      return data({ errors: [await e.text()], conflict: e.status === 409 }, { status: e.status });
    console.error("[content] Save failed", (e as { code?: number }).code);
    return data(
      {
        errors: [
          "The content could not be saved. Check the connection and try again; copy your changes before reloading.",
        ],
      },
      { status: 503 },
    );
  }
}
export function meta() {
  return [{ title: "Content editor | SBH Admin" }];
}
export default function Editor({
  loaderData: { record, staffId },
  actionData,
}: Route.ComponentProps) {
  const [params] = useSearchParams();
  return (
    <ContentEditor
      key={`${record.id}:${record.updatedAt}`}
      record={record}
      staffId={staffId}
      errors={actionData?.errors}
      sessionExpired={!!actionData && "sessionExpired" in actionData && actionData.sessionExpired === true}
      conflict={!!actionData && "conflict" in actionData && actionData.conflict === true}
      saved={params.get("saved") === "1" && !actionData?.errors?.length}
      savedAction={params.get("action")}
    />
  );
}
