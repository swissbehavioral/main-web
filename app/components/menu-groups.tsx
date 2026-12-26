import { navigationPanels, type NavigationPanelId } from "../data/navigation";
import { LocaleNavLink as NavLink, T, useTranslate } from "./locale";

export function MenuGroups({ panel }: { panel: NavigationPanelId }) {
  const t = useTranslate();
  const groups = navigationPanels[panel].groups;
  return (
    <>
      {groups.map(({ title, links }) => (
        <li key={title} className="menu-column">
          {groups.length > 1 && (
            <span className="menu-heading">
              <T>{title}</T>
            </span>
          )}
          <div className="menu-options">
            <ul role="list" aria-label={t(title)}>
              {links.map((link) => (
                <li key={link.to}>
                  <NavLink end to={link.to}>
                    <T>{link.label}</T>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </>
  );
}
