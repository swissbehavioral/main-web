import { AdmissionsSteps } from "../admissions-steps";
import { ApproachSection } from "../approach-section";

export default function Admissions() {
  return (
    <main id="main-content">
      <AdmissionsSteps standalone />
      <ApproachSection />
    </main>
  );
}
