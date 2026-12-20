import { Container } from "./ui/container";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { ChatsCircleIcon } from "@phosphor-icons/react/ssr";
import { openLiveChat } from "./live-chat";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { notice, site } from "../data/site";
/** Licensing status stays visible across visits and links to the full notice. */
export function NoticeBar() {
    const t=useTranslate();
    return (<div className="site-notice bg-navy-950 text-cream">
      <Container className="flex min-h-10 items-center justify-center gap-3 py-1.5 text-center">
        <span aria-hidden className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full  rounded-full bg-teal-400 opacity-70"/>
          <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-400"/>
        </span>
        <p className="text-xs font-medium tracking-wide sm:text-[0.875rem]">
          <span className="mr-2 font-semibold uppercase tracking-[0.18em] text-teal-300">
            <T>{notice.label}</T>
          </span>
          <Link to="/licensing" className="notice-status-link"><span className="notice-status-full"><T>{notice.text}</T></span><span className="notice-status-short"><T>{"Licensing in progress"}</T></span></Link>
          <span className="mx-2 text-cream/30"><T>{"\u00B7"}</T></span>
          <a href={`tel:${site.phone.href.replace("tel:", "")}`} className="font-semibold text-cream/90 underline-offset-4 hover:text-teal-300 hover:underline">
            <T>{site.phone.display}</T>
          </a>
        </p>
        <button className="notice-chat" type="button" onClick={openLiveChat} aria-label={t("Chat with admissions")}>
          <ChatsCircleIcon size={21} weight="duotone" aria-hidden/>Chat
        </button>
      </Container>
    </div>);
}
