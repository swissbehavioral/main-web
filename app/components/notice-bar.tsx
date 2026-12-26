import { ChatsCircleIcon, PhoneCallIcon } from "@phosphor-icons/react/ssr";
import { site } from "../data/site";
import { openLiveChat } from "./live-chat";
import { T, useTranslate } from "./locale";
import { Container } from "./ui/container";

export function NoticeBar() {
  const t = useTranslate();
  return (
    <div className="site-notice">
      <Container>
        <a className="notice-phone" href={site.phone.href}>
          <PhoneCallIcon size={17} aria-hidden />
          <T>Admissions</T> <strong>{site.phone.display}</strong>
        </a>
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
