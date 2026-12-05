import { useId, useRef, useState, type KeyboardEvent } from "react";

import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";

import type { DraftItem } from "../api/orders-schemas";
import { parseWholeQuantity } from "../lib/order-format";

function QuantityCell({
  item,
  disabled,
  onChange,
}: {
  item: DraftItem;
  disabled: boolean;
  onChange: (quantity: number) => void;
}) {
  const [text, setText] = useState(String(item.quantity));
  const [invalid, setInvalid] = useState(false);
  const fieldId = useId();
  const errorId = useId();
  // Enter and then leaving the field must not send the same value twice.
  const committed = useRef(item.quantity);

  function commit() {
    const value = parseWholeQuantity(text);
    if (value === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (value !== committed.current) {
      committed.current = value;
      onChange(value);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <label htmlFor={fieldId} className="sr-only">
        Quantidade de {item.description} no pedido
      </label>
      <input
        id={fieldId}
        type="text"
        inputMode="numeric"
        value={text}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="ds-input text-ink border-border-strong bg-surface-input min-h-9 w-20 rounded-md border px-2 text-right text-sm tabular-nums"
      />
      {invalid ? (
        <p id={errorId} className="text-danger text-xs font-medium">
          Use número inteiro maior que zero.
        </p>
      ) : null}
    </div>
  );
}

export type DraftItemsTableProps = {
  items: readonly DraftItem[];
  disabled: boolean;
  onChangeQuantity: (productCode: string, quantity: number) => void;
  onRemove: (productCode: string) => void;
};

export function DraftItemsTable({
  items,
  disabled,
  onChangeQuantity,
  onRemove,
}: DraftItemsTableProps) {
  return (
    <DataTable
      caption="Itens do pedido"
      rows={items}
      getRowKey={(item) => item.productCode}
      emptyDescription="Nenhum item ainda. Busque um produto acima."
      minWidthClassName="min-w-[680px]"
      columns={[
        {
          id: "code",
          header: "Código",
          tone: "mono",
          render: (item) => item.productCode,
        },
        {
          id: "product",
          header: "Produto",
          render: (item) => (
            <span className="flex flex-wrap items-center gap-2">
              {item.description}
              {item.active ? null : (
                <Badge tone="warning">Inativo no ERP</Badge>
              )}
            </span>
          ),
        },
        { id: "unit", header: "Un", render: (item) => item.unit },
        {
          id: "price",
          header: "Preço de tabela",
          align: "right",
          cellClassName: "whitespace-nowrap tabular-nums",
          render: (item) => formatBrl(item.unitPriceCents),
        },
        {
          id: "quantity",
          header: "Qtd",
          align: "right",
          // A new server quantity resets the field.
          render: (item) => (
            <QuantityCell
              key={item.quantity}
              item={item}
              disabled={disabled}
              onChange={(quantity) =>
                onChangeQuantity(item.productCode, quantity)
              }
            />
          ),
        },
        {
          id: "subtotal",
          header: "Subtotal",
          align: "right",
          cellClassName: "whitespace-nowrap tabular-nums",
          render: (item) => formatBrl(item.subtotalCents),
        },
        {
          id: "remove",
          header: "Ações",
          align: "right",
          render: (item) => (
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled}
              aria-label={`Remover ${item.description}`}
              onClick={() => onRemove(item.productCode)}
            >
              Remover
            </Button>
          ),
        },
      ]}
    />
  );
}
