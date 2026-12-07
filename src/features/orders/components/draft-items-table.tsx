import { useState, type KeyboardEvent } from "react";

import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";

import type { ChangeOutcome } from "../api/orders-queries";
import type { DraftItem } from "../api/orders-schemas";
import { parseWholeQuantity, quantityUnitLabel } from "../lib/order-format";
import { QuantityField } from "./quantity-field";

function QuantityCell({
  item,
  busy,
  onChange,
}: {
  item: DraftItem;
  busy: boolean;
  onChange: (quantity: number) => Promise<ChangeOutcome>;
}) {
  const [text, setText] = useState(String(item.quantity));
  const [invalid, setInvalid] = useState(false);
  // The field follows the saved quantity without being recreated, so it keeps the focus.
  const [shownQuantity, setShownQuantity] = useState(item.quantity);
  if (shownQuantity !== item.quantity) {
    setShownQuantity(item.quantity);
    setText(String(item.quantity));
    setInvalid(false);
  }

  async function commit() {
    const value = parseWholeQuantity(text);
    if (value === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // Enter and then leaving the field: the saved quantity already matches.
    if (value === item.quantity) return;
    const outcome = await onChange(value);
    // A refused or failed save leaves the saved quantity, which the field shows again.
    if (outcome === "failed") setText(String(item.quantity));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void commit();
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <QuantityField
        label={`Quantidade de ${item.description} no pedido`}
        value={text}
        onChange={setText}
        invalid={invalid}
        unit={quantityUnitLabel(item.unit, item.metersPerRoll)}
        readOnly={busy}
        compact
        onBlur={() => void commit()}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}

export type DraftItemsTableProps = {
  items: readonly DraftItem[];
  /** A change is being saved: fields and buttons keep the focus but send nothing. */
  busy: boolean;
  onChangeQuantity: (
    productCode: string,
    quantity: number,
  ) => Promise<ChangeOutcome>;
  onRemove: (productCode: string) => void;
};

export function DraftItemsTable({
  items,
  busy,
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
          render: (item) => (
            <QuantityCell
              item={item}
              busy={busy}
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
              aria-disabled={busy || undefined}
              className="aria-disabled:cursor-not-allowed aria-disabled:opacity-45"
              aria-label={`Remover ${item.description}`}
              onClick={() => {
                if (!busy) onRemove(item.productCode);
              }}
            >
              Remover
            </Button>
          ),
        },
      ]}
    />
  );
}
