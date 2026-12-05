const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Formats an integer amount of cents (ADR-0002) as BRL; divides by 100 only for display. */
export function formatBrl(amountCents: number): string {
  return brlFormatter.format(amountCents / 100).replace(/\u00a0/g, " ");
}
