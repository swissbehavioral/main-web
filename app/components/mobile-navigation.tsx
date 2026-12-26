import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";
import {
  ArrowLeftIcon,
  CaretRightIcon,
  ChatsCircleIcon,
  PhoneCallIcon,
} from "@phosphor-icons/react/ssr";
import { navItems, site } from "../data/site";
import { IconArrowRight, IconMenu, IconX } from "./icons";
import { LanguageSwitch, LocaleLink as Link, LocaleNavLink as NavLink, T, useTranslate } from "./locale";
import { Logo } from "./logo";
import { openLiveChat } from "./live-chat";
import { MenuGroups } from "./menu-groups";

export function MobileNavigation() {
  const t = useTranslate();
  const location = useLocation();
  const menu = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // Keep first-tap access to the links before hydration. Once ready, a native
  // modal supplies focus containment, a top layer and an inert background.
  const syncMenu = useCallback(() => {
    const sheet = drawer.current;
    if (!sheet) return;
    if (!menu.current?.open) {
      if (sheet.open) sheet.close();
      return;
    }
    if (sheet.open || !sheet.showModal) return;
    // Leave the current view intact during the exit transition. Start the
    // next visit at the main list without disturbing a tap before hydration.
    if (menu.current.hasAttribute("data-ready")) {
      sheet.querySelectorAll("details[open]").forEach((group) => group.removeAttribute("open"));
    }
    sheet.showModal();
    // A newly opened disclosure is scrollable and focusable on its first frame.
    // Reset after layout so landscape phones don't retain the last submenu offset.
    requestAnimationFrame(() => {
      if (!sheet.open || sheet.querySelector("details[open]")) return;
      if (navigation.current) navigation.current.scrollTop = 0;
      closeButton.current?.focus({ preventScroll: true });
    });
  }, []);

  const closeMenu = useCallback(() => {
    if (!menu.current?.open) return;
    menu.current.open = false;
    syncMenu();
    trigger.current?.focus({ preventScroll: true });
  }, [syncMenu]);

  const lastPage = useRef(location.key);
  useLayoutEffect(() => {
    if (lastPage.current !== location.key) closeMenu();
    lastPage.current = location.key;
  }, [location.key, closeMenu]);

  useLayoutEffect(() => {
    syncMenu();
    if (drawer.current?.showModal) menu.current?.setAttribute("data-ready", "");
  }, [syncMenu]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1100px)");
    desktop.addEventListener("change", closeMenu);
    window.addEventListener("pagehide", closeMenu);
    return () => {
      desktop.removeEventListener("change", closeMenu);
      window.removeEventListener("pagehide", closeMenu);
    };
  }, [closeMenu]);

  return (
    <details
      ref={menu}
      className="phone-menu"
      suppressHydrationWarning
      onToggle={syncMenu}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closeMenu();
        }
      }}
    >
      <summary ref={trigger} className="nav-mobile-toggle" aria-controls="mobile-navigation">
        <span className="menu-show">
          <span className="sr-only">{t("Open menu")}</span>
          <IconMenu className="h-5 w-5" />
        </span>
        <span className="menu-hide">
          <span className="sr-only">{t("Close menu")}</span>
          <IconX className="h-5 w-5" />
        </span>
      </summary>
      <dialog
        ref={drawer}
        className="mobile-drawer"
        aria-label={t("Menu")}
        onCancel={(event) => {
          event.preventDefault();
          closeMenu();
        }}
      >
        <nav
          id="mobile-navigation"
          ref={navigation}
          aria-label={t("Mobile")}
          onClick={(event) => {
            // Close on activation, even when the destination is already current
            // or the next page is still loading data.
            if (event.target instanceof Element && event.target.closest("a[href]")) closeMenu();
          }}
        >
          <div className="mobile-drawer-header">
            <Link to="/" aria-label={t(`${site.name} — home`)} className="drawer-brand">
              <Logo variant="header" />
            </Link>
            <LanguageSwitch />
            <button
              type="button"
              ref={closeButton}
              className="drawer-close"
              aria-label={t("Close menu")}
              onClick={closeMenu}
            >
              <IconX className="h-6 w-6" />
            </button>
          </div>
          <div className="mobile-nav-list">
            {navItems.map((item) =>
              item.panel ? (
                <details
                  key={item.to}
                  name="mobile-navigation-group"
                  data-panel={item.panel}
                  onToggle={(event) => {
                    const group = event.currentTarget;
                    if (!group.open || !drawer.current?.open) return;
                    if (navigation.current) navigation.current.scrollTop = 0;
                    group.querySelector("button")?.focus({ preventScroll: true });
                  }}
                >
                  <summary>
                    <T>{item.label}</T>
                    <CaretRightIcon size={20} aria-hidden />
                  </summary>
                  <div className="mobile-submenu">
                    <button
                      type="button"
                      className="drawer-back"
                      onClick={(event) => {
                        const group = event.currentTarget.closest("details");
                        if (!group) return;
                        group.open = false;
                        if (navigation.current) navigation.current.scrollTop = 0;
                        group.querySelector("summary")?.focus({ preventScroll: true });
                      }}
                    >
                      <ArrowLeftIcon size={19} aria-hidden />
                      <T>Back to menu</T>
                    </button>
                    <h2>
                      <T>{item.label}</T>
                    </h2>
                    <ul className="menu-columns" role="list">
                      <MenuGroups panel={item.panel} />
                    </ul>
                  </div>
                </details>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={item.to === "/treatment-experience" ? "drawer-feature" : undefined}
                >
                  <T>{item.label}</T>
                </NavLink>
              ),
            )}
          </div>
          <div className="mobile-menu-actions">
            <Link to="/speak-with-admissions">
              <T>Speak With Admissions</T>
              <IconArrowRight className="h-5 w-5" />
            </Link>
            <Link to="/verify-insurance">
              <T>Verify Insurance</T>
            </Link>
            <a href={site.phone.href}>
              <PhoneCallIcon size={19} aria-hidden />
              {site.phone.display}
            </a>
            <button
              type="button"
              className="menu-chat"
              onClick={() => {
                closeMenu();
                openLiveChat();
              }}
            >
              <ChatsCircleIcon size={21} aria-hidden />
              <T>Chat</T>
            </button>
          </div>
        </nav>
      </dialog>
    </details>
  );
}
