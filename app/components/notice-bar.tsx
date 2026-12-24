import { ChatsCircleIcon } from "@phosphor-icons/react/ssr";
import { dcfLicense } from "../data/licensing";
import { notice, site } from "../data/site";
import { openLiveChat } from "./live-chat";
import { T, LocaleLink as Link, useTranslate } from "./locale";
import { Container } from "./ui/container";

export function NoticeBar() {
  const t = useTranslate();
  return (
    <div className="site-notice">
      <Container>
        <p>
          <Link to="/licensing" className="notice-status-link">
            <span className="notice-status-full">
              <T>{notice.text}</T> · {dcfLicense}
            </span>
            <span className="notice-status-short">
              <T>DCF license</T>
            </span>
          </Link>
          <a href={site.phone.href}>{site.phone.display}</a>
        </p>
        <button
          className="notice-chat"
          type="button"
          onClick={openLiveChat}
          aria-label={t("Chat with admissions")}
        >
          <ChatsCircleIcon size={20} aria-hidden />
          Chat
        </button>
      </Container>
    </div>
  );
}
