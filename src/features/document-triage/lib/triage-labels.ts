import { formatCalendarDay, recifeDayAndTime } from "@/shared/lib/datetime";

import type { DocumentKind } from "../api/document-triage-schemas";

const KIND_LABELS: Record<DocumentKind, string> = {
  order: "Pedido",
  contract: "Contrato",
  other: "Outro documento",
  illegible: "Não lido",
};

const STEP_LABELS: Record<string, string> = {
  classify_document: "Ler e classificar o documento",
  find_customer_by_cnpj: "Buscar cliente pelo CNPJ",
  search_customers_by_name: "Buscar cliente pelo nome",
  find_products_by_code: "Buscar produto pelo código",
  search_products_by_description: "Buscar produto pela descrição",
};

export function kindLabel(kind: DocumentKind): string {
  return KIND_LABELS[kind];
}

/** A step the screen does not know yet is shown by its tool name. */
export function stepLabel(tool: string): string {
  return STEP_LABELS[tool] ?? tool;
}

/**
 * What a step found, in Portuguese: the kind read, "Nada encontrado" for the
 * API's "none", or the codes and counts as they are.
 */
export function stepResult(summary: string): string {
  if (summary === "none") return "Nada encontrado";
  return Object.hasOwn(KIND_LABELS, summary)
    ? KIND_LABELS[summary as DocumentKind]
    : summary;
}

/** "DD/MM/AAAA às HH:MM" in America/Recife. */
export function formatSentAt(iso: string): string {
  const { day, time } = recifeDayAndTime(iso);
  return `${day} às ${time}`;
}

/** "DD/MM/AAAA" of a calendar day `YYYY-MM-DD`, or "—". */
export function formatDay(day: string | null): string {
  return day ? formatCalendarDay(day) : "—";
}

export const FORWARD_FAILED = "Não foi possível encaminhar. Tente novamente.";

export const DISCARD_FAILED = "Não foi possível descartar. Tente novamente.";

/** "Descartado por <nome> em DD/MM/AAAA às HH:MM." in America/Recife. */
export function discardedNote(
  discardedAt: string,
  discardedBy: string | null,
): string {
  const by = discardedBy === null ? "" : ` por ${discardedBy}`;
  return `Descartado${by} em ${formatSentAt(discardedAt)}.`;
}
