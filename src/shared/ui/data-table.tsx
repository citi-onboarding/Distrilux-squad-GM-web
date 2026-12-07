import type { KeyboardEvent, ReactNode } from "react";

import { EmptyState } from "./empty-state";
import { LoadingState } from "./loading-state";

export type DataTableColumnAlign = "left" | "right";
export type DataTableColumnTone = "default" | "numeric" | "mono";

export type DataTableColumn<TRow> = {
  id: string;
  header: string;
  render: (row: TRow) => ReactNode;
  align?: DataTableColumnAlign;
  tone?: DataTableColumnTone;
  headerClassName?: string;
  cellClassName?: string;
};

export type DataTableProps<TRow> = {
  caption: string;
  columns: readonly DataTableColumn<TRow>[];
  rows: readonly TRow[];
  getRowKey: (row: TRow) => string;
  onRowClick?: (row: TRow) => void;
  getRowAriaLabel?: (row: TRow) => string;
  countLabel?: string;
  loading?: boolean;
  loadingMessage?: string;
  loadingRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  minWidthClassName?: string;
  className?: string;
};

function getCellToneClass(tone: DataTableColumnTone = "default"): string {
  if (tone === "numeric") {
    return "font-display text-ink-strong text-base font-bold tabular-nums";
  }

  if (tone === "mono") {
    return "font-mono text-[13px] font-semibold text-ink";
  }

  return "text-sm text-ink";
}

export function DataTable<TRow>({
  caption,
  columns,
  rows,
  getRowKey,
  onRowClick,
  getRowAriaLabel,
  countLabel,
  loading = false,
  loadingMessage = "Carregando registros...",
  loadingRows = 4,
  emptyTitle,
  emptyDescription = "Nenhum registro encontrado.",
  emptyAction,
  minWidthClassName = "",
  className = "",
}: DataTableProps<TRow>) {
  if (loading) {
    return (
      <LoadingState
        variant="section"
        message={loadingMessage}
        rows={loadingRows}
        className={className}
      />
    );
  }

  function handleRowKeyDown(
    event: KeyboardEvent<HTMLTableRowElement>,
    row: TRow,
  ) {
    if (!onRowClick) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRowClick(row);
    }
  }

  return (
    <div className={className}>
      {countLabel ? (
        <p
          role="status"
          className="text-ink-muted mb-3 text-[13px] font-medium"
        >
          {countLabel}
        </p>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          variant="inline"
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        // WCAG 2.1.1: a table wider than its box scrolls here, and a scrolling
        // area without links or buttons must take keyboard focus itself.
        // `relative` keeps absolutely positioned content (such as `sr-only`
        // labels) inside the scroll area, so it never widens the page.
        <div
          role="group"
          aria-label={caption}
          tabIndex={0}
          className="border-border relative overflow-x-auto rounded-md border"
        >
          <table
            className={`w-full border-collapse text-left ${minWidthClassName}`.trim()}
          >
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-surface-header border-border border-b">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={`text-ink-subtle px-4.5 py-2.5 text-xs font-bold tracking-[0.06em] uppercase ${
                      column.align === "right" ? "text-right" : "text-left"
                    } ${column.headerClassName ?? ""}`.trim()}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const interactive = Boolean(onRowClick);

                return (
                  <tr
                    key={getRowKey(row)}
                    tabIndex={interactive ? 0 : undefined}
                    aria-label={
                      interactive ? getRowAriaLabel?.(row) : undefined
                    }
                    onClick={interactive ? () => onRowClick?.(row) : undefined}
                    onKeyDown={
                      interactive
                        ? (event) => handleRowKeyDown(event, row)
                        : undefined
                    }
                    className={`border-border-subtle ds-row-interactive border-t transition-[background-color,box-shadow] ${
                      interactive ? "cursor-pointer" : ""
                    }`.trim()}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={`px-4.5 py-3 ${getCellToneClass(column.tone)} ${
                          column.align === "right" ? "text-right" : "text-left"
                        } ${column.cellClassName ?? ""}`.trim()}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
