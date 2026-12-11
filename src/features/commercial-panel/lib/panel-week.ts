import { parseAbsolute, RECIFE_TIME_ZONE } from "@/shared/lib/datetime";
import { formatBrl } from "@/shared/lib/format-money";

const DAY_MS = 24 * 60 * 60 * 1000;
/** America/Recife is UTC−3 all year (pta-api ADR-002). */
const RECIFE_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function dayNumber(day: string): number | null {
  if (!DAY_PATTERN.test(day)) return null;
  const time = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(time)) return null;
  const number = time / DAY_MS;
  // A day that does not exist, such as 2026-02-30, rolls into the next month.
  return calendarDay(number) === day ? number : null;
}

function calendarDay(number: number): string {
  return new Date(number * DAY_MS).toISOString().slice(0, 10);
}

/** 1970-01-01 (day 0) was a Thursday: Mondays are the days where this is 0. */
function weekday(number: number): number {
  return (((number + 3) % 7) + 7) % 7;
}

export function isMonday(day: string): boolean {
  const number = dayNumber(day);
  return number !== null && weekday(number) === 0;
}

/** The Monday `weeks` weeks after (or before, when negative) the given one. */
export function shiftWeek(monday: string, weeks: number): string {
  const number = dayNumber(monday);
  if (number === null) throw new RangeError("Not a calendar day.");
  return calendarDay(number + weeks * 7);
}

/** The Monday of the current week in America/Recife. */
export function currentMonday(now: Date): string {
  const today = Math.floor((now.getTime() - RECIFE_OFFSET_MS) / DAY_MS);
  return calendarDay(today - weekday(today));
}

/**
 * The week the address asks for: a past Monday, or null for the current week
 * (no week, the current Monday, a day that is not a Monday, or a future week).
 */
export function readRequestedWeek(
  value: string | null,
  now: Date,
): string | null {
  if (value === null || !isMonday(value)) return null;
  return value < currentMonday(now) ? value : null;
}

function dayAndMonth(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

/** "30/11 a 02/12". */
export function formatShortRange(from: string, to: string): string {
  return `${dayAndMonth(from)} a ${dayAndMonth(to)}`;
}

/** "Semana de 07/12 a 09/12/2026": the year of the last day. */
export function formatWeekLabel(from: string, to: string): string {
  return `Semana de ${formatShortRange(from, to)}/${to.slice(0, 4)}`;
}

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** "▲ 12,5% · R$ 125,00"; no percent when the previous week had no invoicing. */
export function formatWeekChange(
  currentCents: number,
  previousCents: number,
): string {
  if (previousCents === 0) return "Sem faturamento na semana anterior";
  const difference = currentCents - previousCents;
  const arrow = difference < 0 ? "▼" : "▲";
  const percent = percentFormatter.format(
    (Math.abs(difference) / previousCents) * 100,
  );
  return `${arrow} ${percent}% · ${formatBrl(Math.abs(difference))}`;
}

const dataTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: RECIFE_TIME_ZONE,
});

/** "Atualizado com a sincronização de 09/12/2026 às 10:00" (America/Recife). */
export function formatDataTime(dataAsOf: string | null): string {
  if (dataAsOf === null) return "Ainda sem sincronização com o ERP";
  const parts = Object.fromEntries(
    dataTimeFormatter
      .formatToParts(new Date(parseAbsolute(dataAsOf)))
      .map((part) => [part.type, part.value]),
  );
  return `Atualizado com a sincronização de ${parts.day}/${parts.month}/${parts.year} às ${parts.hour}:${parts.minute}`;
}
