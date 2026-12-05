import { useId, useState, type FormEvent } from "react";

import { formatBrl } from "@/shared/lib/format-money";
import { Button } from "@/shared/ui/button";

import type { AddItemBody } from "../api/orders-api";
import type { Product } from "../api/orders-schemas";
import { parseWholeQuantity } from "../lib/order-format";

const INPUT_CLASSES =
  "ds-input text-ink border-border-strong bg-surface-input min-h-10 w-24 rounded-md border px-3 text-sm tabular-nums";
const INVALID_QUANTITY = "Use número inteiro maior que zero.";
const MAX_METERS = 999_999;

type Mode = "rolls" | "meters";

function ProductResult({
  product,
  disabled,
  onAdd,
}: {
  product: Product;
  disabled: boolean;
  onAdd: (body: AddItemBody) => void;
}) {
  const [text, setText] = useState("1");
  const [mode, setMode] = useState<Mode>("rolls");
  const [invalid, setInvalid] = useState(false);
  const fieldId = useId();
  const errorId = useId();
  const soldInRolls = product.metersPerRoll !== null;
  const inMeters = soldInRolls && mode === "meters";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
                  onChange={() => setMode(option)}
                />
                {option === "rolls" ? "Rolos" : "Metros"}
              </label>
            ))}
          </fieldset>
        ) : null}
        <label htmlFor={fieldId} className="sr-only">
          {inMeters ? "Metros de " : "Quantidade de "}
          {product.description}
        </label>
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          className={INPUT_CLASSES}
        />
        <Button type="submit" variant="primary" size="sm" disabled={disabled}>
          Adicionar
        </Button>
        {invalid ? (
          <p
            id={errorId}
            className="text-danger w-full text-[13px] font-medium"
          >
            {INVALID_QUANTITY}
          </p>
        ) : null}
      </form>
    </li>
  );
}

export type ProductResultsProps = {
  products: readonly Product[];
  total: number;
  disabled: boolean;
  onAdd: (body: AddItemBody) => void;
};

export function ProductResults({
  products,
  total,
  disabled,
  onAdd,
}: ProductResultsProps) {
  if (products.length === 0) {
    return <p className="text-ink-muted text-sm">Nenhum produto encontrado.</p>;
  }
  return (
    <div>
      <ul aria-label="Produtos encontrados" className="m-0 list-none p-0">
        {products.map((product) => (
          <ProductResult
            key={product.code}
            product={product}
            disabled={disabled}
            onAdd={onAdd}
          />
        ))}
      </ul>
      {total > products.length ? (
        <p className="text-ink-muted mt-2 text-[13px]">
          Mostrando {products.length} de {total} produtos. Refine a busca.
        </p>
      ) : null}
    </div>
  );
}
