import type {
  TriageDraftLine,
  TriageOrderItem,
} from "../api/document-triage-schemas";

/** A product of the catalog the person chose for a line without one. */
export type ChosenProduct = { code: string; description: string; unit: string };

/** A proposed draft line; one to review needs a quantity and a check. */
export type ReviewLine = {
  key: string;
  productCode: string;
  description: string;
  unit: string;
  quantity: string;
  needsReview: boolean;
  checked: boolean;
};

/** A line read without a catalog product: it gets one or is removed. */
export type UnmatchedLine = {
  key: string;
  description: string;
  quantity: string;
  product: ChosenProduct | null;
  checked: boolean;
  removed: boolean;
};

export type DraftReview = {
  lines: ReviewLine[];
  unmatched: UnmatchedLine[];
};

export function startReview(order: {
  items: readonly TriageOrderItem[];
  draft: readonly TriageDraftLine[];
}): DraftReview {
  return {
    lines: order.draft.map((line) => ({
      key: line.productCode,
      productCode: line.productCode,
      description: line.description,
      unit: line.unit,
      quantity: line.quantity === null ? "" : String(line.quantity),
      needsReview: line.needsReview,
      checked: false,
    })),
    unmatched: order.items.flatMap((item, index) =>
      item.match.status === "no_match"
        ? [
            {
              key: `item-${String(index + 1)}`,
              description: item.description,
              quantity:
                item.quantity !== null &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0
                  ? String(item.quantity)
                  : "",
              product: null,
              checked: false,
              removed: false,
            },
          ]
        : [],
    ),
  };
}

/** A whole quantity of at least 1, or null. */
export function wholeQuantity(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const quantity = Number(value);
  return quantity >= 1 ? quantity : null;
}

function lineReady(line: ReviewLine): boolean {
  return (
    wholeQuantity(line.quantity) !== null && (!line.needsReview || line.checked)
  );
}

function unmatchedReady(line: UnmatchedLine): boolean {
  return (
    line.removed ||
    (line.product !== null &&
      line.checked &&
      wholeQuantity(line.quantity) !== null)
  );
}

/** What still keeps "Criar rascunho" disabled, in the order to fix it. */
export function missingForDraft(
  review: DraftReview,
  customerCode: string | null,
): string[] {
  const missing: string[] = [];
  if (!customerCode) missing.push("Escolha o cliente.");
  if (!review.lines.every(lineReady)) {
    missing.push("Confira as linhas marcadas para revisão.");
  }
  const pending = review.unmatched.filter((line) => !line.removed);
  if (pending.some((line) => line.product === null)) {
    missing.push("Escolha um produto ou remova as linhas sem produto.");
  } else if (!pending.every(unmatchedReady)) {
    missing.push("Confira as linhas marcadas para revisão.");
  }
  if (review.lines.length === 0 && pending.length === 0) {
    missing.push("Deixe pelo menos uma linha.");
  }
  return [...new Set(missing)];
}

/** The lines the API receives: product and quantity, never a price (RN-05). */
export function draftLines(
  review: DraftReview,
): { productCode: string; quantity: number }[] {
  const lines = review.lines.map((line) => ({
    productCode: line.productCode,
    quantity: wholeQuantity(line.quantity) ?? 0,
  }));
  const chosen = review.unmatched.flatMap((line) =>
    !line.removed && line.product
      ? [
          {
            productCode: line.product.code,
            quantity: wholeQuantity(line.quantity) ?? 0,
          },
        ]
      : [],
  );
  return [...lines, ...chosen];
}

export function changeLine(
  review: DraftReview,
  key: string,
  change: Partial<ReviewLine>,
): DraftReview {
  return {
    ...review,
    lines: review.lines.map((line) =>
      line.key === key ? { ...line, ...change } : line,
    ),
  };
}

export function changeUnmatched(
  review: DraftReview,
  key: string,
  change: Partial<UnmatchedLine>,
): DraftReview {
  return {
    ...review,
    unmatched: review.unmatched.map((line) =>
      line.key === key ? { ...line, ...change } : line,
    ),
  };
}
