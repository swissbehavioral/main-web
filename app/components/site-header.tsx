import { LocaleLink as Link, LocaleNavLink as NavLink } from "./locale";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate, useLocale, LanguageSwitch } from "./locale";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { navigationPanels, type NavigationPanelId } from "../data/navigation";
import { navItems, site } from "../data/site";
import { IconArrowRight, IconArrowUpRight, IconMenu, IconPhone, IconX } from "./icons";
import { ChatsCircleIcon } from "@phosphor-icons/react/ssr";
import { openLiveChat } from "./live-chat";
import { Logo } from "./logo";
function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" width="10" height="10">
      <path
        d="m3 4.5 3 3 3-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function SiteHeader() {
  const { locale } = useLocale();
  const translate = useTranslate();
  const [openPanel, setOpenPanel] = useState<NavigationPanelId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggers = useRef<Partial<Record<NavigationPanelId, HTMLButtonElement | null>>>({});
  const mobileTrigger = useRef<HTMLElement>(null);
  const mobileMenu = useRef<HTMLDetailsElement>(null);
  function closeMenu() {
    if (mobileMenu.current) mobileMenu.current.open = false;
    setMobileOpen(false);
  }
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHoverClose = () => {
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = null;
  };
  useEffect(
    () => () => {
      if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current);
    },
    [],
  );
  const location = useLocation();
  const expanded = openPanel !== null || mobileOpen;
  const previousPage = useRef(location.key);
  useEffect(() => {
    setMobileOpen(Boolean(mobileMenu.current?.open));
  }, []);
  useEffect(() => {
    if (previousPage.current === location.key) return;
    previousPage.current = location.key;
    setOpenPanel(null);
    closeMenu();
  }, [location.key]);
  useEffect(() => {
    if (!expanded) return;
    function dismiss(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) {
        setOpenPanel(null);
        closeMenu();
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenPanel(null);
      closeMenu();
      if (openPanel) triggers.current[openPanel]?.focus();
      else mobileTrigger.current?.focus();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded, openPanel]);
  // A resize closes hidden menus so their backdrop never obscures another layout.
  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1100px)");
    const reset = () => {
      setOpenPanel(null);
      closeMenu();
    };
    breakpoint.addEventListener("change", reset);
    return () => breakpoint.removeEventListener("change", reset);
  }, []);
  const panelRef = useRef<HTMLUListElement>(null);
  const [panelLeft, setPanelLeft] = useState(0);
  useLayoutEffect(() => {
    if (!openPanel) return;
    const panel = panelRef.current;
    const bar = headerRef.current?.querySelector<HTMLElement>(".floating-navbar");
    const trigger = triggers.current[openPanel];
    if (!panel || !bar || !trigger) return;

    const measure = () => {
      const barLeft = bar.getBoundingClientRect().left + bar.clientLeft;
      const triggerLeft = trigger.getBoundingClientRect().left;
      const maxLeft = bar.clientWidth - panel.offsetWidth;
      setPanelLeft(Math.max(0, Math.min(triggerLeft - barLeft - 12, maxLeft)));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    observer.observe(trigger);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [openPanel, locale]);
  return (
    <>
      <T>{mobileOpen && <div className="navigation-backdrop" aria-hidden="true" />}</T>
      <header
        ref={headerRef}
        className="floating-header"
        onPointerEnter={cancelHoverClose}
        onPointerLeave={(event) => {
          if (event.pointerType !== "mouse") return;
          cancelHoverClose();
          hoverCloseTimer.current = setTimeout(() => {
            const focused = document.activeElement;
            if (focused instanceof Element && focused.closest(".mega-panel")) return;
            setOpenPanel(null);
          }, 220);
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) {
            setOpenPanel(null);
            closeMenu();
          }
        }}
      >
        <div className="floating-navbar">
          <nav aria-label={translate("Primary")} className="floating-nav-links">
            {(Object.keys(navigationPanels) as NavigationPanelId[]).map((id) => {
              const panel = navigationPanels[id];
              const isOpen = openPanel === id;
              const parentPath = { care: "/what-we-treat", treatment: "/treatment", about: "/about" }[id];
              const isCurrent =
                location.pathname === parentPath ||
                panel.cards.some(
                  (card) => location.pathname === card.to || location.pathname.startsWith(card.to + "/"),
                );

              return (
                <div
                  className="nav-disclosure-group"
                  key={id}
                  onBlur={(event) => {
                    if (
                      isOpen &&
                      event.relatedTarget &&
                      !event.currentTarget.contains(event.relatedTarget)
                    ) {
                      setOpenPanel(null);
                    }
                  }}
                >
                  <button
                    type="button"
                    ref={(node) => {
                      triggers.current[id] = node;
                    }}
                    id={`nav-trigger-${id}`}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `navigation-panel-${id}` : undefined}
                    className={`nav-disclosure${isOpen ? " is-open" : ""}${isCurrent ? " is-current" : ""}`}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "mouse") return;
                      cancelHoverClose();
                      setOpenPanel(id);
                    }}
                    onClick={(event) => {
                      cancelHoverClose();
                      const mouseClick = event.detail > 0 && window.matchMedia("(hover: hover)").matches;
                      setOpenPanel((current) => (mouseClick || current !== id ? id : null));
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowDown") return;
                      event.preventDefault();
                      setOpenPanel(id);
                      requestAnimationFrame(() => panelRef.current?.querySelector("a")?.focus());
                    }}
                  >
                    <T>{panel.label}</T>
                    <Chevron />
                  </button>
                  {isOpen && (
                    <ul
                      ref={panelRef}
                      id={`navigation-panel-${id}`}
                      aria-labelledby={`nav-trigger-${id}`}
                      className="mega-panel navigation-dropdown"
                      role="list"
                      style={{ left: panelLeft }}
                    >
                      {panel.cards.map((card) => (
                        <li key={card.to}>
                          <NavLink end to={card.to}>
                            <T>{card.title}</T>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            <NavLink to="/faq" className="nav-direct-link" aria-label={translate("FAQs")}>
              <T>{locale === "es" ? "Preguntas" : "FAQs"}</T>
            </NavLink>
            <NavLink to="/contact" className="nav-direct-link">
              <T>{"Contact"}</T>
            </NavLink>
          </nav>
          <Link to="/" aria-label={translate(`${site.name} — home`)} className="floating-brand">
            <Logo variant="header" />
          </Link>
          <div className="floating-nav-actions">
            <LanguageSwitch />
            <Link to="/verify-insurance" className="nav-primary-action">
              <T>{"Verify insurance "}</T>
              <IconArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="nav-language-mobile">
            <Link
              to="/verify-insurance"
              className="nav-mobile-verify"
              aria-label={translate("Verify insurance")}
            >
              <span className="mobile-verify-full">
                <T>{"Verify insurance"}</T>
              </span>
              <span className="mobile-verify-short">
                <T>{"Verify"}</T>
              </span>
            </Link>
          </div>
          <a
            href={site.phone.href}
            aria-label={translate(`Call ${site.phone.display}`)}
            className="nav-mobile-phone"
          >
            <IconPhone className="h-4 w-4" />
          </a>
          <details
            className="phone-menu"
            ref={mobileMenu}
            suppressHydrationWarning
            onToggle={(event) => setMobileOpen(event.currentTarget.open)}
          >
            <summary ref={mobileTrigger} className="nav-mobile-toggle" aria-controls="mobile-navigation">
              <span className="menu-show">
                <span className="sr-only">{translate("Open menu")}</span>
                <IconMenu className="h-5 w-5" />
              </span>
              <span className="menu-hide">
                <span className="sr-only">{translate("Close menu")}</span>
                <IconX className="h-5 w-5" />
              </span>
            </summary>
            <nav id="mobile-navigation" aria-label={translate("Mobile")} className="mobile-mega-panel">
              <div className="mobile-menu-language">
                <LanguageSwitch />
                <button
                  type="button"
                  className="menu-chat"
                  onClick={() => {
                    closeMenu();
                    mobileTrigger.current?.focus();
                    openLiveChat();
                  }}
                >
                  <ChatsCircleIcon size={20} weight="duotone" aria-hidden />
                  Chat
                </button>
              </div>
              <p className="mobile-nav-eyebrow">
                <T>{"Explore Swiss Behavioral Health"}</T>
              </p>
              <div className="mobile-nav-list">
                <T>
                  {navItems.map((item) =>
                    item.children ? (
                      <details key={item.to} name="mobile-navigation-group">
                        <summary>
                          <T>{item.label}</T>
                          <Chevron />
                        </summary>
                        <div>
                          <T>
                            {item.children.map((child) => (
                              <NavLink end key={child.to} to={child.to}>
                                <T>{child.label}</T>
                              </NavLink>
                            ))}
                          </T>
                        </div>
                      </details>
                    ) : (
                      <NavLink key={item.to} to={item.to}>
                        <T>{item.label}</T>
                        <IconArrowRight className="h-4 w-4" />
                      </NavLink>
                    ),
                  )}
                </T>
              </div>
              <div className="mobile-menu-actions">
                <Link to="/speak-with-admissions">
                  <T>Speak With Admissions</T>
                  <IconArrowUpRight className="h-4 w-4" />
                </Link>
                <Link to="/verify-insurance">
                  <T>Verify Insurance</T>
                  <IconArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mobile-nav-footer">
                <a href={site.phone.href}>
                  <IconPhone className="h-4 w-4" />
                  <T>{site.phone.display}</T>
                </a>
              </div>
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
