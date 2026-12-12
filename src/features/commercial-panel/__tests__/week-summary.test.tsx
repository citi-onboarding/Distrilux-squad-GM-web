import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WeekSummary } from "../components/week-summary";

const WEEK = {
  currentWeek: { from: "2026-12-07", to: "2026-12-11", invoicedCents: 1234500 },
  previousWeek: {
    from: "2026-11-30",
    to: "2026-12-04",
    invoicedCents: 1000000,
  },
  bySeller: [],
  byState: [],
  overdueCustomers: 4,
  dataAsOf: null,
};

describe("WeekSummary", () => {
  it("counts its figures up, with only the final values for screen readers", () => {
    render(<WeekSummary week={WEEK} onShowOverdue={() => undefined} />);

    for (const final of ["R$ 12.345,00", "R$ 10.000,00", "4"]) {
      const spoken = screen.getByText(
        (_, element) =>
          element?.classList.contains("sr-only") === true &&
          element.textContent?.replace(/\s/g, " ") === final,
      );
      expect(spoken.previousElementSibling).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
  });
});
