import { LocaleLink as Link, LocaleNavLink as NavLink } from "./locale";
// i18n: authored text uses the shared locale dictionary; values and destinations stay unchanged.
import { T, useTranslate, useLocale, LanguageSwitch } from "./locale";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useLocation } from "react-router";
import { navigationPanels, type NavigationPanelId } from "../data/navigation";
import { site } from "../data/site";
import { IconArrowUpRight } from "./icons";
import { MobileNavigation } from "./mobile-navigation";
import { MenuGroups } from "./menu-groups";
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
  const headerRef = useRef<HTMLElement>(null);
  const triggers = useRef<Partial<Record<NavigationPanelId, HTMLButtonElement | null>>>({});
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
  useEffect(() => {
    cancelHover();
    setOpenPanel(null);
  }, [location.key, cancelHover]);
  useEffect(() => {
    if (!openPanel) return;
    function dismiss(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) {
        setOpenPanel(null);
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenPanel(null);
      if (openPanel) triggers.current[openPanel]?.focus();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [openPanel]);
  // Reset any open panel on a switch to the mobile layout.
  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1100px)");
    const reset = () => setOpenPanel(null);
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
              location.pathname.startsWith(parentPath + "/") ||
              panel.groups.some((group) =>
                group.links.some(
                  (link) => location.pathname === link.to || location.pathname.startsWith(link.to + "/"),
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
                  {locale === "es" && id === "about" ? "Nosotros" : <T>{panel.label}</T>}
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
          <NavLink
            to="/treatment-experience"
            onPointerEnter={hoverPanel(null)}
            className="nav-direct-link"
            aria-label={translate("Treatment Experience")}
          >
            <span className="nav-experience-title">
              <T>Treatment Experience</T>
            </span>
            {locale === "es" && <span className="nav-experience-short">Experiencia</span>}
          </NavLink>
          <NavLink
            to="/faq"
            onPointerEnter={hoverPanel(null)}
            className="nav-direct-link"
            aria-label={translate("FAQs")}
          >
            <T>{locale === "es" ? "Preguntas" : "FAQs"}</T>
          </NavLink>
          <NavLink to="/contact" onPointerEnter={hoverPanel(null)} className="nav-direct-link">
            <T>{"Contact"}</T>
          </NavLink>
        </nav>
        <Link
          to="/"
          aria-label={translate(`${site.name} — home`)}
          className="floating-brand"
          onPointerEnter={hoverPanel(null)}
        >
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
        <MobileNavigation />
      </div>
    </header>
  );
}
