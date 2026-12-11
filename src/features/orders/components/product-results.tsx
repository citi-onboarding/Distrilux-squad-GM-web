import { useId, useState, type FormEvent } from "react";

import { formatBrl } from "@/shared/lib/format-money";
import { Button } from "@/shared/ui/button";

import type { AddItemBody } from "../api/orders-api";
import type { Product } from "../api/orders-schemas";
import {
  parseWholeQuantity,
  previewRolls,
  quantityUnitLabel,
} from "../lib/order-format";
import { QuantityField } from "./quantity-field";

const MAX_METERS = 999_999;
const BUSY_BUTTON_CLASSES =
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

type Mode = "rolls" | "meters";

function ProductResult({
  product,
  busy,
  onAdd,
}: {
  product: Product;
  /** A change is being saved: Adicionar keeps the focus but sends nothing. */
  busy: boolean;
  onAdd: (body: AddItemBody) => void;
}) {
  const [text, setText] = useState("1");
  const [mode, setMode] = useState<Mode>("rolls");
  const [invalid, setInvalid] = useState(false);
  const fieldId = useId();
  const soldInRolls = product.metersPerRoll !== null;
  const inMeters = soldInRolls && mode === "meters";
  const typedMeters = inMeters ? parseWholeQuantity(text, MAX_METERS) : null;
  const preview =
    typedMeters !== null && product.metersPerRoll !== null
      ? previewRolls(typedMeters, product.metersPerRoll)
      : null;

  // Meters start at one roll of this product; rolls start at 1.
  function chooseMode(next: Mode) {
    setMode(next);
    setInvalid(false);
    setText(next === "meters" ? String(product.metersPerRoll ?? 1) : "1");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const value = parseWholeQuantity(text, inMeters ? MAX_METERS : undefined);
    if (value === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onAdd(
      inMeters
        ? { productCode: product.code, meters: value }
        : { productCode: product.code, quantity: value },
    );
  }

  return (
    <li className="border-border-subtle flex flex-col gap-3 border-t py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-ink-strong text-sm font-semibold">
          {product.description}
        </p>
        <p className="text-ink-muted mt-0.5 flex flex-wrap gap-x-3 text-[13px]">
          <span className="font-mono">{product.code}</span>
          <span>{product.unit}</span>
          <span className="tabular-nums">
            {formatBrl(product.listPriceCents)}
          </span>
          {soldInRolls ? <span>{product.metersPerRoll} m por rolo</span> : null}
        </p>
      </div>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center gap-2"
      >
        {soldInRolls ? (
          <fieldset className="flex items-center gap-2 text-[13px]">
            <legend className="sr-only">
              Unidade de {product.description}
            </legend>
            {(["rolls", "meters"] as const).map((option) => (
              <label key={option} className="text-ink flex items-center gap-1">
                <input
                  type="radio"
                  name={`${fieldId}-mode`}
                  checked={mode === option}
                  onChange={() => chooseMode(option)}
                />
                {option === "rolls" ? "Rolos" : "Metros"}
              </label>
            ))}
          </fieldset>
        ) : null}
        <QuantityField
          label={`${inMeters ? "Metros de" : "Quantidade de"} ${product.description}`}
          value={text}
          onChange={setText}
          invalid={invalid}
          unit={
            inMeters
              ? "m"
              : quantityUnitLabel(product.unit, product.metersPerRoll)
          }
          highlighted={inMeters}
          hint={preview}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          aria-disabled={busy || undefined}
          className={BUSY_BUTTON_CLASSES}
        >
          Adicionar
        </Button>
      </form>
    </li>
  );
}

export type ProductResultsProps = {
  products: readonly Product[];
  total: number;
  busy: boolean;
  onAdd: (body: AddItemBody) => void;
  /** The list's name; the catalog names its own (S3-19). */
  label?: string;
  /** Paged lists (the catalog) have no "Refine a busca" note. */
  paged?: boolean;
};

export function ProductResults({
  products,
  total,
  busy,
  onAdd,
  label = "Produtos encontrados",
  paged = false,
}: ProductResultsProps) {
  if (products.length === 0) {
    return <p className="text-ink-muted text-sm">Nenhum produto encontrado.</p>;
  }
  return (
    <div>
      <ul aria-label={label} className="m-0 list-none p-0">
        {products.map((product) => (
          <ProductResult
            key={product.code}
            product={product}
            busy={busy}
            onAdd={onAdd}
          />
        ))}
      </ul>
      {!paged && total > products.length ? (
        <p className="text-ink-muted mt-2 text-[13px]">
          Mostrando {products.length} de {total} produtos. Refine a busca.
        </p>
      ) : null}
    </div>
  );
}
