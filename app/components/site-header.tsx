import { LocaleLink as Link, LocaleNavLink as NavLink } from "./locale";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate, useLocale, LanguageSwitch } from "./locale";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
function MenuGroups({ panel, mobile = false }: { panel: NavigationPanelId; mobile?: boolean }) {
  const t = useTranslate();
  return (
    <>
      {navigationPanels[panel].groups.map(({ title, to, links }) => {
        const guides = links.filter(link => link.guide);
        const guideLinks = (
          <ul role="list" aria-label={t("Substance use guides")} className="menu-substances">
            {guides.map(link => (
              <li key={link.to}>
                <NavLink end to={link.to}><T>{link.label}</T></NavLink>
              </li>
            ))}
          </ul>
        );
        return (
          <li key={title} className="menu-column">
            {to ? (
              <NavLink end to={to} className="menu-heading">
                <T>{title}</T>
                <IconArrowUpRight className="h-4 w-4" />
              </NavLink>
            ) : (
              <span className="menu-heading"><T>{title}</T></span>
            )}
            <div className="menu-options">
              <ul role="list" aria-label={t(title)}>
                {links.filter(link => !link.guide).map(link => (
                  <li key={link.to}>
                    <NavLink end to={link.to}><T>{link.label}</T></NavLink>
                  </li>
                ))}
              </ul>
              {guides.length > 0 && (mobile ? (
                <details className="guide-disclosure">
                  <summary><T>Browse by substance</T><Chevron /></summary>
                  {guideLinks}
                </details>
              ) : (
                <>
                  <p className="menu-guide-label"><T>Browse by substance</T></p>
                  {guideLinks}
                </>
              ))}
            </div>
          </li>
        );
      })}
    </>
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
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHover = useCallback(() => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }, []);
  // A diagonal path to the far column can cross the next trigger. Only
  // switch an open panel if the pointer stays on that trigger.
  const hoverPanel = (id: NavigationPanelId | null) => (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancelHover();
    if (id === openPanel) return;
    if (!openPanel) setOpenPanel(id);
    else hoverTimer.current = setTimeout(() => setOpenPanel(id), 165);
  };
  useEffect(() => cancelHover, [cancelHover, openPanel]);
  const location = useLocation();
  const expanded = openPanel !== null || mobileOpen;
  const previousPage = useRef(location.key);
  useEffect(() => {
    setMobileOpen(Boolean(mobileMenu.current?.open));
  }, []);
  useEffect(() => {
    if (previousPage.current === location.key) return;
    previousPage.current = location.key;
    cancelHover();
    setOpenPanel(null);
    closeMenu();
  }, [location.key, cancelHover]);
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
        onPointerEnter={cancelHover}
        onPointerLeave={(event) => {
          if (event.pointerType !== "mouse") return;
          cancelHover();
          hoverTimer.current = setTimeout(() => {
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
                panel.groups.some(
                  group => location.pathname === group.to || group.links.some(
                    link => location.pathname === link.to || location.pathname.startsWith(link.to + "/"),
                  ),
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
                    onPointerEnter={hoverPanel(id)}
                    onClick={(event) => {
                      cancelHover();
                      const mouseClick = event.detail > 0 && window.matchMedia("(hover: hover)").matches;
                      setOpenPanel((current) => (mouseClick || current !== id ? id : null));
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowDown") return;
                      event.preventDefault();
                      cancelHover();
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
                      onPointerEnter={cancelHover}
                      id={`navigation-panel-${id}`}
                      aria-labelledby={`nav-trigger-${id}`}
                      className="mega-panel navigation-dropdown menu-columns"
                      role="list"
                      style={{ left: panelLeft }}
                    >
                      <MenuGroups panel={id} />
                    </ul>
                  )}
                </div>
              );
            })}
            <NavLink to="/faq" onPointerEnter={hoverPanel(null)} className="nav-direct-link" aria-label={translate("FAQs")}>
              <T>{locale === "es" ? "Preguntas" : "FAQs"}</T>
            </NavLink>
            <NavLink to="/contact" onPointerEnter={hoverPanel(null)} className="nav-direct-link">
              <T>{"Contact"}</T>
            </NavLink>
          </nav>
          <Link to="/" aria-label={translate(`${site.name} — home`)} className="floating-brand" onPointerEnter={hoverPanel(null)}>
            <Logo variant="header" />
          </Link>
          <div className="floating-nav-actions" onPointerEnter={hoverPanel(null)}>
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
                    item.panel ? (
                      <details key={item.to} name="mobile-navigation-group">
                        <summary>
                          <T>{item.label}</T>
                          <Chevron />
                        </summary>
                        <ul className="menu-columns" role="list">
                          <MenuGroups panel={item.panel} mobile />
                        </ul>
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
