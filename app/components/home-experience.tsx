import type { ContentDocument } from "../lib/content.types";
import type { TeamEdits } from "../lib/staff-profile";
import OriginalHome from "./original-pages/home";
import { PageCopyProvider } from "./page-copy";
export function HomeExperience({
  doc,
  staff,
}: {
  doc: ContentDocument;
  staff?: TeamEdits;
  posts?: ContentDocument[];
}) {
  return (
    <PageCopyProvider doc={doc}>
      <OriginalHome staff={staff} />
    </PageCopyProvider>
  );
}
