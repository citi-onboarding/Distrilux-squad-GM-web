import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CreditMeter } from "../components/credit-meter";

function meter() {
  return screen.getByRole("meter", { name: "Limite usado" });
}

describe("CreditMeter", () => {
  it.each([
    [2500000, 0, "50% usado", "ok"],
    [4000000, 250000, "85% usado", "hot"],
    [5000000, 1000000, "120% usado", "critical"],
    [5000000, 0, "100% usado", "critical"],
  ])(
    "open %i and overdue %i of a 5,000,000 limit read %s",
    (open, overdue, text, tone) => {
      render(
        <CreditMeter
          limitCents={5000000}
          openCents={open}
          overdueCents={overdue}
        />,
      );

      expect(screen.getByText(text)).toBeInTheDocument();
      expect(meter()).toHaveAttribute("data-tone", tone);
    },
  );

  it("grows by transform, capped at the full bar", () => {
    render(
      <CreditMeter limitCents={5000000} openCents={6000000} overdueCents={0} />,
    );

    const fill = meter().firstElementChild as HTMLElement;
    expect(fill.style.transform).toBe("scaleX(1)");
    expect(fill.style.width).toBe("");
  });

  it("reads Sem limite in red when the limit is zero", () => {
    render(<CreditMeter limitCents={0} openCents={0} overdueCents={0} />);

    expect(screen.getByText("Sem limite")).toBeInTheDocument();
    expect(meter()).toHaveAttribute("data-tone", "critical");
  });
});
