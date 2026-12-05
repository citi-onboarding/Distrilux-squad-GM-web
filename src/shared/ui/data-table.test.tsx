import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Badge } from "./badge";
import { Button } from "./button";
import { DataTable, type DataTableColumn } from "./data-table";

type SampleRow = {
  id: string;
  code: string;
  name: string;
  total: string;
  status: string;
};

const sampleColumns: readonly DataTableColumn<SampleRow>[] = [
  { id: "code", header: "Código", tone: "mono", render: (row) => row.code },
  { id: "name", header: "Cliente", render: (row) => row.name },
  {
    id: "total",
    header: "Limite disponível",
    align: "right",
    tone: "numeric",
    render: (row) => row.total,
  },
  {
    id: "status",
    header: "Situação",
    render: (row) => <Badge tone="success">{row.status}</Badge>,
  },
];

const sampleRows: readonly SampleRow[] = [
  {
    id: "1",
    code: "C0001",
    name: "Elétrica Suape S.A.",
    total: "R$ 58.143,31",
    status: "Ativo",
  },
  {
    id: "2",
    code: "C0002",
    name: "Serviços Elétricos Nazaré Ltda",
    total: "R$ 120.425,51",
    status: "Ativo",
  },
];

describe("DataTable", () => {
  it("renders semantic table headers, caption, cells, and polite live count", () => {
    render(
      <DataTable
        caption="Clientes da carteira"
        columns={sampleColumns}
        rows={sampleRows}
        getRowKey={(row) => row.id}
        countLabel="2 clientes"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("2 clientes");

    const table = screen.getByRole("table", { name: "Clientes da carteira" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);

    expect(within(rows[1]).getByText("C0001")).toBeInTheDocument();
    expect(
      within(rows[1]).getByText("Elétrica Suape S.A."),
    ).toBeInTheDocument();
    expect(within(rows[1]).getByText("R$ 58.143,31")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Ativo")).toBeInTheDocument();
  });

  it("supports pointer click and keyboard Enter/Space on interactive rows", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();

    render(
      <DataTable
        caption="Clientes interativos"
        columns={sampleColumns}
        rows={sampleRows}
        getRowKey={(row) => row.id}
        onRowClick={onRowClick}
        getRowAriaLabel={(row) => `Abrir ficha de ${row.name}`}
      />,
    );

    const firstRow = screen.getByRole("row", {
      name: "Abrir ficha de Elétrica Suape S.A.",
    });
    expect(firstRow).toHaveAttribute("tabindex", "0");

    await user.click(firstRow);
    expect(onRowClick).toHaveBeenCalledWith(sampleRows[0]);

    firstRow.focus();
    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenCalledTimes(2);

    await user.keyboard(" ");
    expect(onRowClick).toHaveBeenCalledTimes(3);
  });

  it("lets keyboard users reach and scroll a table wider than its box", () => {
    render(
      <DataTable
        caption="Títulos vencidos"
        columns={sampleColumns}
        rows={sampleRows}
        getRowKey={(row) => row.id}
      />,
    );

    // WCAG 2.1.1: a scrolling area without links or buttons must take focus itself.
    expect(
      screen.getByRole("group", { name: "Títulos vencidos" }),
    ).toHaveAttribute("tabindex", "0");
  });

  it("renders standardized LoadingState when loading is true", () => {
    render(
      <DataTable
        caption="Títulos"
        columns={sampleColumns}
        rows={[]}
        getRowKey={(row) => row.id}
        loading
        loadingMessage="Carregando títulos..."
      />,
    );

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent("Carregando títulos...");
  });

  it("renders standardized EmptyState and count when rows are empty", async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();

    render(
      <DataTable
        caption="Títulos"
        columns={sampleColumns}
        rows={[]}
        getRowKey={(row) => row.id}
        countLabel="0 títulos"
        emptyTitle="Sem resultados"
        emptyDescription="Nenhum título encontrado para os filtros selecionados."
        emptyAction={
          <Button variant="secondary" onClick={onReset}>
            Limpar filtros
          </Button>
        }
      />,
    );

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("0 títulos");
    expect(screen.getByText("Sem resultados")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Nenhum título encontrado para os filtros selecionados.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
