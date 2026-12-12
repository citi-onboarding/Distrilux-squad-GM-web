import { useEffect } from "react";
import { Link } from "react-router-dom";

import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";

import type { CustomerSummary } from "../api/customers-schemas";
import { customerProfilePath } from "../lib/customer-paths";
import {
  formatBrl,
  formatCityState,
  formatCnpj,
  formatCustomerCount,
} from "../lib/format-customer";
import {
  rememberOpenedCustomer,
  takeOpenedCustomer,
} from "../lib/opened-customer";
import { CustomerStatusBadge } from "./customer-status-badge";

export type CustomerCardsProps = {
  customers: readonly CustomerSummary[];
  total: number;
  showSeller: boolean;
  searching: boolean;
  loading: boolean;
  /** The list's query string, so the sheet can keep the list behind it. */
  listSearch: string;
  /** False for the copy of the list behind the sheet. */
  restoreFocus: boolean;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export function CustomerCards({
  customers,
  total,
  showSeller,
  searching,
  loading,
  listSearch,
  restoreFocus,
}: CustomerCardsProps) {
  // Back from the sheet: focus the card that opened it.
  useEffect(() => {
    if (!restoreFocus || loading || customers.length === 0) return;
    const code = takeOpenedCustomer();
    if (code === null) return;
    document
      .querySelector<HTMLElement>(`[data-customer-code="${CSS.escape(code)}"]`)
      ?.focus();
  }, [restoreFocus, loading, customers]);

  if (loading) {
    return <LoadingState variant="section" message="Carregando clientes..." />;
  }

  return (
    <div>
      <p role="status" className="text-ink-muted mb-3 text-[13px] font-medium">
        {formatCustomerCount(total)}
      </p>
      {customers.length === 0 ? (
        <EmptyState
          variant="inline"
          description={
            searching
              ? "Nenhum cliente encontrado na sua busca."
              : "Nenhum cliente encontrado."
          }
        />
      ) : (
        <ul
          aria-label="Clientes encontrados"
          className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2 xl:grid-cols-3"
        >
          {customers.map((customer) => (
            <li key={customer.code}>
              <Link
                to={customerProfilePath(customer.code)}
                state={{ customerListSearch: listSearch }}
                onClick={(event) => {
                  // A new tab or window opens no sheet in this tab.
                  const newTab =
                    event.button !== 0 ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey;
                  if (!newTab) rememberOpenedCustomer(customer.code);
                }}
                data-customer-code={customer.code}
                className="ds-customer-card border-border bg-surface hover:border-brand/60 focus-visible:outline-brand flex h-full flex-col gap-4 rounded-lg border p-4 text-inherit no-underline transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="bg-surface-muted text-brand font-display flex h-10 w-10 flex-none items-center justify-center rounded-md text-sm font-bold"
                  >
                    {initials(customer.legalName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-ink-strong m-0 truncate text-[15px] font-bold">
                      {customer.legalName}
                    </h3>
                    <p className="text-ink-muted m-0 flex flex-wrap gap-x-2 text-xs">
                      <span className="font-mono">{customer.code}</span>
                      <span>
                        {formatCityState(customer.city, customer.state)}
                      </span>
                    </p>
                  </div>
                  <CustomerStatusBadge status={customer.status} />
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-ink-muted text-xs font-semibold">
                    Limite disponível
                  </span>
                  <span
                    className={`font-display text-lg font-bold tabular-nums ${
                      customer.availableCents !== null &&
                      customer.availableCents < 0
                        ? "text-danger"
                        : "text-ink-strong"
                    }`}
                  >
                    {customer.availableCents === null
                      ? "—"
                      : formatBrl(customer.availableCents)}
                  </span>
                </div>
                <div className="text-ink-muted border-border flex items-center justify-between gap-3 border-t pt-3 text-xs">
                  <span className="truncate">
                    {showSeller ? (
                      customer.sellerName
                    ) : (
                      <>
                        CNPJ{" "}
                        <span className="font-mono">
                          {formatCnpj(customer.cnpj)}
                        </span>
                      </>
                    )}
                  </span>
                  <span className="text-brand font-semibold">Abrir</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
