const MONTH_NAMES = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

/** The three letters of a `YYYY-MM` month, as the chart shows them ("mar"). */
export function shortMonthLabel(month: string): string {
  return MONTH_NAMES[Number(month.slice(5, 7)) - 1] ?? month;
}

/** A `YYYY-MM` month as "mar/2025", or "dez/2026 (parcial)" for the current one. */
export function formatMonthLabel(month: string, partial: boolean): string {
  const label = `${shortMonthLabel(month)}/${month.slice(0, 4)}`;
  return partial ? `${label} (parcial)` : label;
}
