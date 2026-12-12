import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandMark } from "./brand-mark";

describe("brand identity (visual v2)", () => {
  it("draws the plug-and-bolt mark as decoration beside the name", () => {
    const { container } = render(<BrandMark subtitle="Portal de Pedidos" />);

    expect(screen.getByText("DistriLux")).toBeInTheDocument();
    expect(screen.getByText("Portal de Pedidos")).toBeInTheDocument();
    const mark = container.querySelector("svg");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    // The approved 2.2 mark keeps the prototype's optical-centering box.
    expect(mark).toHaveAttribute("viewBox", "0.5 -2 64 64");
  });
});
