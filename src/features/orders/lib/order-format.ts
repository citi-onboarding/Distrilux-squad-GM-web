import { parseAbsolute } from "@/shared/lib/datetime";

const recifeTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Recife",
});

/** `2026-12-05T13:15:00Z` → `10:15`, in Recife time (ADR-002 of pta-api). */
export function formatSavedTime(absoluteIso: string): string {
  return recifeTimeFormatter.format(parseAbsolute(absoluteIso));
}

/** A whole number from 1 to `max`, or null for anything else typed. */
export function parseWholeQuantity(text: string, max = 9_999): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text.trim());
  return value >= 1 && value <= max ? value : null;
}

const countFormatter = new Intl.NumberFormat("pt-BR");

/** The unit written inside a quantity field: rolls for roll products, the ERP unit otherwise. */
export function quantityUnitLabel(
  unit: string,
  metersPerRoll: number | null,
): string {
  return metersPerRoll === null ? unit.toLowerCase() : "rolos";
}

/**
 * What typed meters become, shown before anything is sent: `= 4 rolos (400 m)`.
 * Only a preview; the API converts with the same rounding up.
 */
export function previewRolls(meters: number, metersPerRoll: number): string {
  const rolls = Math.ceil(meters / metersPerRoll);
  const label = rolls === 1 ? "rolo" : "rolos";
  return `= ${countFormatter.format(rolls)} ${label} (${countFormatter.format(rolls * metersPerRoll)} m)`;
}
