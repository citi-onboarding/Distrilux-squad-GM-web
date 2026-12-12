import { useEffect, type RefObject } from "react";

/**
 * Visual v2 performance rule: an animated scene stops while nobody can see it.
 * Sets `data-motion="paused"` on the element while the tab is hidden or the
 * element is off screen, and `data-motion="running"` otherwise; a global rule
 * pauses every animation inside a paused element.
 */
export function usePauseWhenHidden(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let onScreen = true;
    const sync = () => {
      element.dataset.motion =
        document.hidden || !onScreen ? "paused" : "running";
    };

    sync();
    document.addEventListener("visibilitychange", sync);

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        onScreen = entry.isIntersecting;
        sync();
      });
      observer.observe(element);
    }

    return () => {
      document.removeEventListener("visibilitychange", sync);
      observer?.disconnect();
    };
  }, [ref]);
}
