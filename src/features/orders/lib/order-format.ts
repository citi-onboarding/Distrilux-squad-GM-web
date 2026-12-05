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
