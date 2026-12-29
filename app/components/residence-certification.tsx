import { ArrowUpRightIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { LocaleLink, T } from "./locale";

export function ResidenceCertification() {
  return (
    <LocaleLink to="/licensing#farr" className="residence-certification">
      <SealCheckIcon size={24} weight="duotone" aria-hidden />
      <span><T>FARR Level IV certified lodging in Safety Harbor</T></span>
      <ArrowUpRightIcon size={17} aria-hidden />
    </LocaleLink>
  );
}
