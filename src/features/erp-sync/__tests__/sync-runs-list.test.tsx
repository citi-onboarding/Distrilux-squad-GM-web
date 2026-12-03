import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SyncRunsList } from "../components/sync-runs-list";
import type { ErpSyncRun, ErpSyncRunResource } from "../types/erp-sync";

function resource(
  name: ErpSyncRunResource["resource"],
  overrides: Partial<ErpSyncRunResource> = {},
): ErpSyncRunResource {
  return {
    resource: name,
    mode: "incremental",
    ok: true,
    read: 12,
    changed: 3,
    rejected: 0,
    errorKind: null,
    ...overrides,
  };
}

const runs: ErpSyncRun[] = [
  {
    id: "run-2",
    startedAt: "2026-11-30T14:45:00.000Z",
    finishedAt: "2026-11-30T14:45:20.000Z",
    result: "partial",
    resources: [
      resource("customers", {
        mode: "full",
        read: 140,
        changed: 2,
        rejected: 1,
      }),
      resource("products", { mode: null }),
      resource("receivables", {
        ok: false,
        read: 0,
        changed: 0,
        errorKind: "unavailable",
      }),
    ],
  },
  {
    id: "run-1",
    startedAt: "2026-11-30T14:30:00.000Z",
    finishedAt: "2026-11-30T14:30:08.000Z",
    result: "success",
    resources: [
      resource("customers"),
      resource("products"),
      resource("receivables"),
    ],
  },
];

describe("SyncRunsList", () => {
  it("lists the runs in the order received, with start, duration, and result", () => {
    render(<SyncRunsList runs={runs} isLoading={false} isError={false} />);

    const items = within(
      screen.getByRole("list", { name: "Sincronizações de hoje" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("11:45");
    expect(items[0]).toHaveTextContent("20 s");
    expect(items[0]).toHaveTextContent("Parcial");
    expect(items[1]).toHaveTextContent("11:30");
    expect(items[1]).toHaveTextContent("8 s");
    expect(items[1]).toHaveTextContent("Sucesso");
  });

  it("shows each resource with its mode, counts, and error in Portuguese", () => {
    render(<SyncRunsList runs={runs} isLoading={false} isError={false} />);

    const [partial] = within(
      screen.getByRole("list", { name: "Sincronizações de hoje" }),
    ).getAllByRole("listitem");
    if (!partial) throw new Error("The partial run was not rendered.");
    const rows = within(partial).getAllByRole("row");

    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("Recurso") as unknown,
      expect.stringMatching(/Clientes.*Completa.*140.*2.*1/) as unknown,
      expect.stringMatching(/Produtos.*—.*12.*3.*0/) as unknown,
      expect.stringMatching(
        /Títulos.*Incremental.*0.*0.*0.*ERP fora do ar/,
      ) as unknown,
    ]);
  });

  it("says there was no run today", () => {
    render(<SyncRunsList runs={[]} isLoading={false} isError={false} />);

    expect(screen.getByText("Nenhuma sincronização hoje.")).toBeInTheDocument();
  });

  it("says the runs could not be loaded", () => {
    render(<SyncRunsList runs={undefined} isLoading={false} isError />);

    expect(
      screen.getByText("Não foi possível carregar as sincronizações."),
    ).toBeInTheDocument();
  });

  it("announces that the runs are loading", () => {
    render(<SyncRunsList runs={undefined} isLoading isError={false} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Carregando sincronizações",
    );
  });
});
