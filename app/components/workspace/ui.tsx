import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon, type WorkspaceIcon } from "./icon";

export function Portrait({ name, photo, small }: { name: string; photo?: string; small?: boolean }) {
  const text = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
  return (
    <span className={small ? "desk-avatar small" : "desk-avatar"} aria-hidden="true">
      {photo ? <img src={photo} alt="" /> : text || "SB"}
    </span>
  );
}
export function IconButton({
  icon,
  label,
  onClick,
  className = "",
  ...rest
}: { icon: WorkspaceIcon; label: string } & Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={"desk-icon-button " + className}
      onClick={onClick}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}
export function Sheet({
  title,
  onClose,
  variant = "dialog",
  children,
}: {
  title: string;
  onClose: () => void;
  variant?: "dialog" | "drawer" | "navigation" | "search";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    labelId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opener = document.activeElement;
    el.showModal();
    (el.querySelector<HTMLElement>("[data-initial-focus]") ?? el.querySelector("button"))?.focus({
      preventScroll: true,
    });
    return () => {
      el.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelId}
      className={"desk-sheet " + variant}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="desk-sheet-inner">
        <div className="desk-sheet-head">
          <h2 id={labelId}>{title}</h2>
          <IconButton icon="X" label="Close" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Notice({ error = false, children }: { error?: boolean; children: ReactNode }) {
  return (
    <div role={error ? "alert" : "status"} className={"desk-notice" + (error ? " issue" : "")}>
      <Icon name={error ? "WarningCircle" : "CheckCircle"} />
      <div>{children}</div>
    </div>
  );
}
export function Blank({
  icon = "Tray",
  title,
  children,
}: {
  icon?: WorkspaceIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="desk-blank">
      <Icon name={icon} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
