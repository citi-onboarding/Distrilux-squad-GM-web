import { describe, expect, it } from "vitest";

import { formatMonthLabel, shortMonthLabel } from "./panel-month";

describe("panel month labels", () => {
  it("names a month as three letters and the year", () => {
    expect(formatMonthLabel("2025-03", false)).toBe("mar/2025");
    expect(formatMonthLabel("2026-01", false)).toBe("jan/2026");
    expect(formatMonthLabel("2026-10", false)).toBe("out/2026");
  });

  it("marks the current month as partial", () => {
    expect(formatMonthLabel("2026-12", true)).toBe("dez/2026 (parcial)");
  });

  it("gives the three letters alone for the chart", () => {
    expect(shortMonthLabel("2025-02")).toBe("fev");
    expect(shortMonthLabel("2026-09")).toBe("set");
  });
});
