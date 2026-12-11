import { Link } from "react-router-dom";

import { formatBrl } from "@/shared/lib/format-money";
import { DataTable } from "@/shared/ui/data-table";
import { SelectField } from "@/shared/ui/select-field";

import type {
  OverdueCustomer,
  OverdueList as OverdueListData,
} from "../api/commercial-panel-schemas";

export type OverdueListProps = {
  list: OverdueListData;
  carteira: string | null;
  onCarteiraChange: (carteira: string | null) => void;
  /** The customer's profile; given by the page, since features do not import each other. */
  profilePath: (code: string) => string;
};

function countLabel(count: number): string {
  return count === 1
    ? "1 cliente com títulos vencidos"
    : `${String(count)} clientes com títulos vencidos`;
}

function daysLabel(days: number): string {
  return days === 1 ? "1 dia" : `${String(days)} dias`;
}

export function OverdueList({
  list,
  carteira,
  onCarteiraChange,
  profilePath,
}: OverdueListProps) {
  const sellers = [
    ...new Set([...list.sellers, ...(carteira === null ? [] : [carteira])]),
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-ink-strong m-0 text-[15px] font-bold">
            {countLabel(list.customers.length)}
          </p>
          <p className="text-ink-muted m-0 text-sm">
            <span>Total vencido</span>{" "}
            <span className="text-ink-strong font-bold tabular-nums">
              {formatBrl(list.totalOverdueCents)}
            </span>
          </p>
        </div>
        <div className="w-full sm:max-w-[260px]">
          <SelectField
            label="Carteira"
            value={carteira ?? ""}
            onChange={(value) => onCarteiraChange(value === "" ? null : value)}
            options={[
              { value: "", label: "Todas as carteiras" },
              ...sellers.map((seller) => ({ value: seller, label: seller })),
            ]}
          />
        </div>
      </div>
      <DataTable<OverdueCustomer>
        caption="Clientes em atraso"
        rows={list.customers}
        getRowKey={(customer) => customer.code}
        emptyDescription="Nenhum cliente com títulos vencidos."
        columns={[
          {
            id: "customer",
            header: "Cliente",
            render: (customer) => (
              <span className="flex flex-col">
                {customer.legalName === null ? (
                  <span>Cliente sem cadastro sincronizado</span>
                ) : (
                  <Link
                    to={profilePath(customer.code)}
                    className="text-brand hover:text-brand-light font-semibold"
                  >
                    {customer.legalName}
                  </Link>
                )}
                <span className="text-ink-muted font-mono text-xs">
                  {customer.code}
                </span>
              </span>
            ),
          },
          {
            id: "seller",
            header: "Vendedor",
            render: (customer) =>
              customer.sellerName ?? "Sem cadastro sincronizado",
          },
          {
            id: "overdue",
            header: "Valor vencido",
            align: "right",
            cellClassName: "whitespace-nowrap",
            render: (customer) => formatBrl(customer.overdueCents),
          },
          {
            id: "days",
            header: "Maior atraso",
            align: "right",
            cellClassName: "whitespace-nowrap font-semibold",
            render: (customer) => daysLabel(customer.daysOverdue),
          },
        ]}
      />
    </div>
  );
}
