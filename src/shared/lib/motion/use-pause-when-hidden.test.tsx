import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { usePauseWhenHidden } from "./use-pause-when-hidden";

function Scene() {
  const ref = useRef<HTMLDivElement>(null);
  usePauseWhenHidden(ref);
  return <div ref={ref} data-testid="scene" />;
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hidden,
  });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

type ObserverCallback = (entries: Array<{ isIntersecting: boolean }>) => void;

describe("usePauseWhenHidden", () => {
  afterEach(() => {
    setHidden(false);
    vi.unstubAllGlobals();
  });

  it("runs while visible and pauses while the tab is hidden", () => {
    render(<Scene />);
    const scene = screen.getByTestId("scene");

    expect(scene).toHaveAttribute("data-motion", "running");
    setHidden(true);
    expect(scene).toHaveAttribute("data-motion", "paused");
    setHidden(false);
    expect(scene).toHaveAttribute("data-motion", "running");
  });

  it("pauses while the scene is off screen", () => {
    let report: ObserverCallback = () => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: ObserverCallback) {
          report = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );

    const { unmount } = render(<Scene />);
    const scene = screen.getByTestId("scene");

    act(() => report([{ isIntersecting: false }]));
    expect(scene).toHaveAttribute("data-motion", "paused");
    act(() => report([{ isIntersecting: true }]));
    expect(scene).toHaveAttribute("data-motion", "running");

    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
