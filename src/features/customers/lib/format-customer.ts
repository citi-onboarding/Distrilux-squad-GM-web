import { parseAbsolute, parseWallClock } from "@/shared/lib/datetime";

import type { Receivable, ReceivableStatus } from "../types/customer";

const brlFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "BRL",
});

const dueDateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "2-digit",
  timeZone: "UTC",
});

const syncTimestampFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "2-digit",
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

export function formatBrl(amount: number): string {
  return brlFormatter.format(amount);
}

export function formatDueDate(wallClockIso: string): string {
  return dueDateFormatter.format(parseWallClock(wallClockIso));
}

export function formatSyncTimestamp(absoluteIso: string): string {
  return syncTimestampFormatter.format(parseAbsolute(absoluteIso));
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
