import { AdmissionsSteps } from "../admissions-steps";
import { ApproachSection } from "../approach-section";
import { T } from "../locale";
import { Container } from "../ui/container";

export default function Admissions() {
  return (
    <main id="main-content">
      <AdmissionsSteps standalone />
      <Container className="supporting-care-details">
        <details>
          <summary><T>Our clinical approach</T></summary>
          <ApproachSection />
        </details>
      </Container>
    </main>
  );
}
