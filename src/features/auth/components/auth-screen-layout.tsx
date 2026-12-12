import { useRef, type ReactNode } from "react";

import { usePauseWhenHidden } from "@/shared/lib/motion/use-pause-when-hidden";
import { PowerGridScene } from "@/shared/ui/power-grid-scene";

import { EnergizedBrandMark } from "./energized-brand-mark";

/**
 * The sign-in screens' frame (visual v2): the power grid scene with one card in
 * the center. A cable comes down to the card, the mark lights up when the
 * pulse arrives, and the step renders inside the card. The page `h1` stays for
 * screen readers only; the scene pauses while nobody can see it.
 */
export function AuthScreenLayout({ children }: { children: ReactNode }) {
  const sceneRef = useRef<HTMLElement>(null);
  usePauseWhenHidden(sceneRef);

  return (
    <main
      ref={sceneRef}
      className="bg-background-deep relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-12 sm:py-16"
    >
      <h1 className="sr-only">
        Portal DistriLux: pedidos, crédito e carteira no mesmo lugar.
      </h1>
      <PowerGridScene />

      <div
        data-sign-in-card=""
        className="ds-sign-in-card w-full max-w-[420px]"
      >
        <span aria-hidden="true" className="ds-feed">
          <span className="ds-feed-run" />
        </span>
        <span aria-hidden="true" className="ds-sign-in-border" />
        <div className="ds-sign-in-panel px-6 pt-7 pb-6 sm:px-8 sm:pt-8 sm:pb-7">
          <div className="mb-6 flex flex-col items-center gap-3">
            <EnergizedBrandMark />
            <span className="ds-sign-in-word font-display text-ink-strong text-[24px] font-bold tracking-[0.08em]">
              DistriLux
            </span>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
