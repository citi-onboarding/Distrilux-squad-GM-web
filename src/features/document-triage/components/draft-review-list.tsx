import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";

import type {
  ChosenProduct,
  DraftReview,
  ReviewLine,
  UnmatchedLine,
} from "../lib/draft-review";

/** The portal's product search (active catalog). */
export type RenderProductSearch = (
  onChoose: (product: ChosenProduct) => void,
) => ReactNode;

function QuantityAndCheck({
  description,
  quantity,
  checked,
  onQuantity,
  onCheck,
}: {
  description: string;
  quantity: string;
  checked: boolean;
  onQuantity: (value: string) => void;
  onCheck: (value: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2">
        <span className="sr-only">Quantidade de {description}</span>
        <input
          type="text"
          inputMode="numeric"
          value={quantity}
          onChange={(event) => onQuantity(event.target.value)}
          className="border-border w-24 rounded-md border px-2 py-1"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onCheck(event.target.checked)}
          aria-label={`Conferido: ${description}`}
        />
        <span aria-hidden="true">Conferido</span>
      </label>
    </div>
  );
}

export type DraftReviewListProps = {
  review: DraftReview;
  searchingFor: string | null;
  onLine: (key: string, change: Partial<ReviewLine>) => void;
  onUnmatched: (key: string, change: Partial<UnmatchedLine>) => void;
  onSearch: (key: string | null) => void;
  renderProductSearch: RenderProductSearch;
};

/** The proposed draft: lines to review and lines without a product. */
export function DraftReviewList({
  review,
  searchingFor,
  onLine,
  onUnmatched,
  onSearch,
  renderProductSearch,
}: DraftReviewListProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-ink m-0 text-base font-semibold">
        Rascunho proposto
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {review.lines.map((line) => (
          <li key={line.key} className="flex flex-col gap-1 text-sm">
            <span className="text-ink font-medium">
              {line.productCode} · {line.description}
            </span>
            {line.needsReview ? (
              <QuantityAndCheck
                description={line.description}
                quantity={line.quantity}
                checked={line.checked}
                onQuantity={(quantity) => onLine(line.key, { quantity })}
                onCheck={(checked) => onLine(line.key, { checked })}
              />
            ) : (
              <span className="text-ink-muted">
                {line.quantity} {line.unit}
              </span>
            )}
          </li>
        ))}
        {review.unmatched
          .filter((line) => !line.removed)
          .map((line) => (
            <li key={line.key} className="flex flex-col gap-2 text-sm">
              <span className="text-ink font-medium">
                {line.product
                  ? `${line.product.code} · ${line.product.description}`
                  : line.description}
              </span>
              {line.product ? (
                <QuantityAndCheck
                  description={line.description}
                  quantity={line.quantity}
                  checked={line.checked}
                  onQuantity={(quantity) => onUnmatched(line.key, { quantity })}
                  onCheck={(checked) => onUnmatched(line.key, { checked })}
                />
              ) : (
                <span className="text-ink-muted">Sem produto do catálogo</span>
              )}
              <div className="flex flex-wrap gap-2">
                {line.product ? null : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onSearch(line.key)}
                    aria-label={`Escolher produto para ${line.description}`}
                  >
                    Escolher produto
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onUnmatched(line.key, { removed: true })}
                  aria-label={`Remover ${line.description}`}
                >
                  Remover
                </Button>
              </div>
              {searchingFor === line.key
                ? renderProductSearch((product) => {
                    onUnmatched(line.key, { product });
                    onSearch(null);
                  })
                : null}
            </li>
          ))}
      </ul>
    </section>
  );
}
