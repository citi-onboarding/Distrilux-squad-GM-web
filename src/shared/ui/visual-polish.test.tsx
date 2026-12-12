import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CountUpNumber } from "./count-up-number";
import { EmptyState } from "./empty-state";
import { ProgressBar } from "./progress-bar";
import { Timeline } from "./timeline";
import { Toast } from "./toast";

const brl = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(Math.round(value))
    .replace(/\s/g, " ");

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduce && query.includes("reduce"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("CountUpNumber", () => {
  it("counts up to the value within 800 ms, reading only the final value", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "performance"] });
    mockReducedMotion(false);
    const { container } = render(<CountUpNumber value={12345} format={brl} />);
    const visible = container.querySelector("[aria-hidden='true']");

    expect(
      screen.getByText("R$ 12.345,00", { selector: ".sr-only" }),
    ).toBeInTheDocument();
    expect(visible?.textContent).toBe("R$ 0,00");

    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(visible?.textContent).not.toBe("R$ 0,00");
    expect(visible?.textContent).not.toBe("R$ 12.345,00");

    await act(() => vi.advanceTimersByTimeAsync(420));
    expect(visible?.textContent).toBe("R$ 12.345,00");
  });

  it("shows the final value at once with reduced motion, also when it changes", () => {
    mockReducedMotion(true);
    const { container, rerender } = render(
      <CountUpNumber value={7} format={String} />,
    );
    const visible = () =>
      container.querySelector("[aria-hidden='true']")?.textContent;

    expect(visible()).toBe("7");
    rerender(<CountUpNumber value={9} format={String} />);
    expect(visible()).toBe("9");
  });
});

describe("ProgressBar", () => {
  it("fills by scaleX, never by width, and grows once", () => {
    render(<ProgressBar value={40} label="Carga" />);

    const fill = screen.getByRole("progressbar", { name: "Carga" })
      .firstElementChild as HTMLElement;
    expect(fill.style.transform).toBe("scaleX(0.4)");
    expect(fill.style.width).toBe("");
    expect(fill).toHaveClass("ds-bar-grow");
  });
});

describe("Timeline", () => {
  it("reveals its entries one after another", () => {
    render(
      <Timeline
        label="Histórico do pedido"
        items={["a", "b", "c"].map((id) => ({
          id,
          title: id,
          timestamp: "11/12/2026 10:00",
        }))}
      />,
    );

    const entries = screen.getAllByRole("listitem");
    expect(entries.map((entry) => entry.style.getPropertyValue("--i"))).toEqual(
      ["0", "1", "2"],
    );
    entries.forEach((entry) => expect(entry).toHaveClass("ds-trail-in"));
  });
});

describe("bolt touches", () => {
  it("shows a decorative bolt in an empty state without an icon", () => {
    const { container } = render(
      <EmptyState description="Nenhum pedido no portal ainda." />,
    );

    expect(container.querySelector("[data-bolt]")).not.toBeNull();
    expect(
      container.querySelector("[data-bolt]")?.closest("[aria-hidden='true']"),
    ).not.toBeNull();
  });

  it("shows the bolt tile beside the toast message", () => {
    render(<Toast message="Ligação registrada." />);

    const toast = screen.getByRole("status");
    expect(toast).toHaveTextContent("Ligação registrada.");
    expect(toast.querySelector("[data-bolt]")).not.toBeNull();
    expect(toast).toHaveClass("ds-toast-in");
  });
});
