import { describe, expect, it } from "vitest";

import {
  currentMonday,
  formatShortRange,
  formatWeekChange,
  formatWeekLabel,
  isMonday,
  readRequestedWeek,
  shiftWeek,
} from "./panel-week";

// Wednesday 2026-12-09, 12:00 in Recife (UTC−3).
const WEDNESDAY = new Date("2026-12-09T15:00:00.000Z");

describe("week helpers of the commercial panel", () => {
  it.each([
    ["2026-12-07", true],
    ["2025-12-29", true],
    ["2026-12-09", false],
    ["2026-02-30", false],
    ["2026-13-07", false],
    ["semana", false],
    ["", false],
  ])("tells whether %s is a Monday: %s", (day, expected) => {
    expect(isMonday(day)).toBe(expected);
  });

  it("moves a Monday by whole weeks, across months and years", () => {
    expect(shiftWeek("2026-12-07", -1)).toBe("2026-11-30");
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
    expect(shiftWeek("2026-01-05", -1)).toBe("2025-12-29");
  });

  it("finds the current week's Monday in Recife, not in UTC", () => {
    expect(currentMonday(WEDNESDAY)).toBe("2026-12-07");
    // Sunday 2026-12-06 at 23:30 in Recife is already Monday in UTC.
    expect(currentMonday(new Date("2026-12-07T02:30:00.000Z"))).toBe(
      "2026-11-30",
    );
    // Monday 2026-12-07 at 00:30 in Recife.
    expect(currentMonday(new Date("2026-12-07T03:30:00.000Z"))).toBe(
      "2026-12-07",
    );
  });

  it("asks for a past Monday typed in the address", () => {
    expect(readRequestedWeek("2026-11-30", WEDNESDAY)).toBe("2026-11-30");
  });

  it.each([
    ["no week", null],
    ["the current Monday", "2026-12-07"],
    ["a Wednesday", "2026-12-02"],
    ["a future Monday", "2026-12-14"],
    ["something that is not a day", "abc"],
  ])("asks for the current week when the address has %s", (_case, value) => {
    expect(readRequestedWeek(value, WEDNESDAY)).toBeNull();
  });

  it("names the week with its days", () => {
    expect(formatWeekLabel("2026-12-07", "2026-12-09")).toBe(
      "Semana de 07/12 a 09/12/2026",
    );
    expect(formatWeekLabel("2025-12-29", "2026-01-04")).toBe(
      "Semana de 29/12 a 04/01/2026",
    );
    expect(formatShortRange("2026-11-30", "2026-12-02")).toBe("30/11 a 02/12");
  });

  it.each([
    [112_500, 100_000, "▲ 12,5% · R$ 125,00"],
    [80_000, 100_000, "▼ 20,0% · R$ 200,00"],
    [100_000, 100_000, "▲ 0,0% · R$ 0,00"],
    [50_000, 0, "Sem faturamento na semana anterior"],
    [0, 0, "Sem faturamento na semana anterior"],
  ])(
    "describes %i cents against %i as %s",
    (currentCents, previousCents, expected) => {
      expect(formatWeekChange(currentCents, previousCents)).toBe(expected);
    },
  );
});
