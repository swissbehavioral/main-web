import { DetoxCoordinationPage } from "../detox-coordination";
import { Gallery } from "./gallery";
import SpeakWithAdmissions from "./speak-with-admissions";
import VerifyInsurance from "./verify-insurance";
import { CarePage } from "../care-page";
import { CareTopicPage } from "../care-topic-page";
import { topicForPage } from "../../data/care-topics";
import { SupportPage } from "../support-page";
import About from "./about";
import Team from "./team";
import Licensing from "./licensing";
import Treatment from "./treatment";
import TreatmentExperience from "./treatment-experience";
import Admissions from "./admissions";
import Insurance from "./insurance";
import Contact from "./contact";
import Faq from "./faq";
import Privacy from "./privacy";
import Terms from "./terms";
import { getProgram } from "../../data/programs";
import { ProgramDetailPage } from "../program-detail-page";
const pages = {
  "page-detox-coordination": DetoxCoordinationPage,
  "page-speak-with-admissions": SpeakWithAdmissions,
  "page-verify-insurance": VerifyInsurance,
  "page-about": About,
  "page-team": Team,
  "page-licensing": Licensing,
  "page-treatment": Treatment,
  "page-treatment-experience": TreatmentExperience,
  "page-admissions": Admissions,
  "page-insurance": Insurance,
  "page-contact": Contact,
  "page-faq": Faq,
  "page-privacy": Privacy,
  "page-terms": Terms,
};
export function hasOriginalPage(id: string) {
  if (topicForPage(id)) return true;
  return ["page-gallery-office", "page-gallery-lodging"].includes(id) || id === "page-what-we-treat" || id === "page-support-beyond-treatment" || id.startsWith("page-area-") || id in pages || ["page-php", "page-iop", "page-op"].includes(id);
}
export function OriginalPage({ id, preview }: { id: string; preview?: boolean }) {
  const topic = topicForPage(id);
  if (topic) return <CareTopicPage topic={topic} />;
  if (id === "page-gallery-office" || id === "page-gallery-lodging")
    return <Gallery location={id === "page-gallery-office" ? "office" : "lodging"} />;
  if(id === "page-what-we-treat")return <CarePage/>;
  if(id === "page-support-beyond-treatment")return <SupportPage/>;
  if(id.startsWith("page-area-"))return <CarePage slug={id.replace("page-area-","")}/>;
  const Page = pages[id as keyof typeof pages];
  if (Page) return <Page preview={preview} />;
  const program = getProgram(id.replace("page-", ""));
  return program ? <ProgramDetailPage program={program} /> : null;
}
