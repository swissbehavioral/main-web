import { verificationPage as base } from "../../data/utility-pages";
import { CoverageScope } from "../care-experience";
import { LeadForm } from "../lead-form";
import { T, LocaleLink as Link, useTranslate } from "../locale";
import { usePageData, usePageDocument } from "../page-copy";
import { Container } from "../ui/container";

export default function VerifyInsurance({ preview = false }: { preview?: boolean }) {
  const doc = usePageDocument()!;
  const copy = usePageData(base);
  const t = useTranslate();

  return (
    <main id="main-content" className="review-benefits">
      <Container>
        <Link to="/insurance" className="read-link">
          ← <T>{copy.back}</T>
        </Link>
        <div className="review-benefits-body">
          <header>
            <p className="read-label">
              <T>{doc.eyebrow}</T>
            </p>
            <h1>
              <T>{doc.title}</T>
            </h1>
            <p className="read-lead">
              <T>{doc.summary}</T>
            </p>
            <CoverageScope />
          </header>
          <section className="entry-form verification-form" aria-label={t(copy.formLabel)}>
            {preview ? (
              <p>Insurance verification form · available on the public page</p>
            ) : (
              <LeadForm variant="insurance" source="/verify-insurance" />
            )}
          </section>
        </div>
      </Container>
    </main>
  );
}
