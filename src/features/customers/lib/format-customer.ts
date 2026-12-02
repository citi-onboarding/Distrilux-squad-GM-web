import { parseAbsolute, parseWallClock } from "@/shared/lib/datetime";

import type { Receivable, ReceivableStatus } from "../types/customer";

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dueDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const syncTimestampFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Sao_Paulo",
});

export function formatCnpj(raw: string): string {
  const digits = raw.replace(/\D/g, "");

  if (digits.length !== 14) {
    return raw;
  }

  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

/** Formats an integer amount of cents (ADR-0002) as BRL; divides by 100 only for display. */
export function formatBrl(amountCents: number): string {
  return brlFormatter.format(amountCents / 100).replace(/\u00a0/g, " ");
}

export function formatDueDate(wallClockIso: string): string {
  return dueDateFormatter.format(parseWallClock(wallClockIso));
}

export function formatSyncTimestamp(absoluteIso: string): string {
  return syncTimestampFormatter
    .format(parseAbsolute(absoluteIso))
    .replace(", ", " ");
}

export type ReceivableFilter = {
  status: "ALL" | ReceivableStatus;
  documentQuery: string;
};

export function filterReceivables(
  receivables: readonly Receivable[],
  filter: ReceivableFilter,
): Receivable[] {
  const normalizedQuery = filter.documentQuery.trim().toLowerCase();

  return receivables.filter((item) => {
    if (filter.status !== "ALL" && item.status !== filter.status) {
      return false;
    }

    if (
      normalizedQuery.length > 0 &&
      !item.documentNumber.toLowerCase().includes(normalizedQuery)
    ) {
      return false;
    }

    return true;
  });
}
