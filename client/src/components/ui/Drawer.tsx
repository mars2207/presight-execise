import { useEffect } from "react";
import type { ReactNode } from "react";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Mobile slide-over. `.drawer` is hidden by media query from 768px up, where the sidebar renders inline instead. */
export function Drawer({ open, onClose, title, children }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="drawer">
      <div className="drawer__backdrop" onClick={onClose} aria-hidden="true" />
      <div className="drawer__panel" role="dialog" aria-modal="true" aria-label={title}>
        <div className="drawer__header">
          <h2 className="drawer__title">{title}</h2>
          <button type="button" onClick={onClose} className="drawer__close" aria-label="Close filters">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
