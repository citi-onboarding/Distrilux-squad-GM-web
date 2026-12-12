import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { useModalKeyboard } from "./use-modal-keyboard";

export type SheetProps = {
  label: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * A modal panel on the right side (the full screen on phones). The panel and
 * its backdrop are opaque, with no blur, and the panel slides in by
 * `transform`, within the motion budget of ADR-0002. A click on the backdrop
 * closes it.
 */
export function Sheet({ label, closeLabel, onClose, children }: SheetProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useModalKeyboard(panelRef, true, onClose);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  // On the body, above the sticky top bar and outside the page's stacking.
  return createPortal(
    <div
      data-sheet-backdrop
      className="ds-sheet-backdrop fixed inset-0 z-50"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-sheet
        onClick={(event) => event.stopPropagation()}
        className="ds-sheet bg-background border-border-elevated absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto border-l outline-none sm:w-[min(760px,92vw)]"
      >
        <div className="bg-background/95 sticky top-0 z-10 flex justify-end px-4 pt-3">
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="text-ink-muted hover:bg-surface-hover hover:text-ink-strong flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent transition-colors"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="px-4 pb-8 sm:px-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
