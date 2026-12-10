import type { PanelWeek } from "../api/commercial-panel-schemas";
import type { InvoicingRow } from "../components/invoicing-table";

/** The week's breakdowns as rows of the invoicing tables, in the order of the API. */
export function invoicingRows(week: PanelWeek): {
  bySeller: InvoicingRow[];
  byState: InvoicingRow[];
} {
  return {
    bySeller: week.bySeller.map(
      ({ sellerName, currentCents, previousCents }) => ({
        name: sellerName,
        currentCents,
        previousCents,
      }),
    ),
    byState: week.byState.map(({ state, currentCents, previousCents }) => ({
      name: state,
      currentCents,
      previousCents,
    })),
  };
}
