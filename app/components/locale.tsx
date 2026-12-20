import { TranslateIcon } from "@phosphor-icons/react/ssr";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
  type ComponentProps,
} from "react";
import { useLocation, Link as RouterLink, NavLink as RouterNavLink } from "react-router";
import {
  translateText,
  localizedHref,
  languageSwitchHref,
  type Dictionary,
  type Locale,
} from "../lib/locale";
const LocaleContext = createContext<{ locale: Locale; dictionary: Dictionary }>({
  locale: "en",
  dictionary: {},
});
export function LocaleProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  return <LocaleContext.Provider value={{ locale, dictionary }}>{children}</LocaleContext.Provider>;
}
export const useLocale = () => useContext(LocaleContext);
export function useTranslate() {
  const { dictionary } = useLocale();
  return <V,>(text: V): V => (typeof text === "string" ? (translateText(text, dictionary) as V) : text);
}
/** Translates authored interface copy; keeps elements, numbers and user values intact. */
export function T({ children }: { children: ReactNode }) {
  const t = useTranslate();
  return <>{typeof children === "string" ? t(children) : children}</>;
}
/** A real destination in the initial document. A language change reloads the
 * translated route and saves its preference using the server's language cookie.
 * Fragments aren't sent to the server, so add them once the browser is ready. */
export function LanguageSwitch() {
  const { locale } = useLocale();
  const location = useLocation();
  const target = locale === "es" ? "en" : "es";
  const [fragment, setFragment] = useState("");
  useEffect(() => {
    const sync = () => setFragment(window.location.hash);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [location.key]);
  return (
    <a
      className="switch-language"
      href={languageSwitchHref({ ...location, hash: fragment }, target)}
      hrefLang={target}
      lang={target}
      aria-label={target === "es" ? "Cambiar a Español" : "Switch to English"}
      title={target === "es" ? "Switch to Spanish" : "Cambiar a inglés"}
    >
      <TranslateIcon size={21} weight="duotone" aria-hidden />
      <span>{target === "es" ? "Español" : "English"}</span>
    </a>
  );
}

export function LocaleLink(props: ComponentProps<typeof RouterLink>) {
  const { locale } = useLocale();
  return (
    <RouterLink
      {...props}
      to={typeof props.to === "string" ? localizedHref(props.to, locale) : props.to}
    />
  );
}
export function LocaleNavLink(props: ComponentProps<typeof RouterNavLink>) {
  const { locale } = useLocale();
  return (
    <RouterNavLink
      {...props}
      to={typeof props.to === "string" ? localizedHref(props.to, locale) : props.to}
    />
  );
}
