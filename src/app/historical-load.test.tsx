import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  API_BASE_URL,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";

type ReportFile = {
  file: "customers" | "orders" | "receivables";
  fileName: string;
  read: number;
  loaded: number;
  corrected: number;
  discarded: number;
  pending: number;
  problems: { rule: string; kind: string; rows: number }[];
  pendingRows: {
    rowNumber: number;
    original: { column: string; value: string | null }[];
    reasons: { rule: string; reason: string }[];
  }[];
};

// Fictional rows; the counts are the shape of the real load, not its data.
const [CUSTOMERS_FILE, ORDERS_FILE, RECEIVABLES_FILE]: [
  ReportFile,
  ReportFile,
  ReportFile,
] = [
  {
    file: "customers",
    fileName: "Clientes - Comercial.xlsx",
    read: 139,
    loaded: 120,
    corrected: 126,
    discarded: 16,
    pending: 3,
    problems: [
      { rule: "customer-cnpj", kind: "corrected", rows: 79 },
      { rule: "customer-without-code", kind: "pending", rows: 3 },
    ],
    pendingRows: [
      {
        rowNumber: 12,
        original: [
          { column: "codigo", value: null },
          { column: "razao_social", value: "Elétrica Fictícia Doze Ltda" },
        ],
        reasons: [
          {
            rule: "customer-without-code",
            reason: "The row has no ERP customer code.",
          },
        ],
      },
    ],
  },
  {
    file: "orders",
    fileName: "Pedidos 2025-2026 - Comercial.xlsx",
    read: 15_359,
    loaded: 15_329,
    corrected: 15_354,
    discarded: 30,
    pending: 0,
    problems: [
      { rule: "seller-alias", kind: "corrected", rows: 15_354 },
      { rule: "duplicate-item", kind: "discarded", rows: 30 },
    ],
    pendingRows: [],
  },
  {
    file: "receivables",
    fileName: "titulos.csv",
    read: 8_313,
    loaded: 7_964,
    corrected: 2_007,
    discarded: 343,
    pending: 6,
    problems: [
      { rule: "receivable-erp-reconciliation", kind: "pending", rows: 6 },
      { rule: "new-rule", kind: "corrected", rows: 1 },
    ],
    pendingRows: [
      {
        rowNumber: 7,
        original: [
          { column: "numero", value: "899104" },
          { column: "valor", value: null },
        ],
        reasons: [
          {
            rule: "receivable-erp-reconciliation",
            reason: "The title waits for reconciliation (RN-09).",
          },
        ],
      },
    ],
  },
];

const FILES = [CUSTOMERS_FILE, ORDERS_FILE, RECEIVABLES_FILE];

function reportBody({
  result = "success",
  files = FILES,
}: { result?: string; files?: ReportFile[] } = {}) {
  return {
    run: {
      startedAt: "2026-12-09T10:00:00.000Z",
      finishedAt: "2026-12-09T10:02:30.000Z",
      result,
      files,
    },
  };
}

type Answer = () => Response | Promise<Response>;

function renderLoad({
  report = (() => HttpResponse.json(reportBody())) as Answer,
  syncStatus = FRESH_SYNC_STATUS as object,
} = {}) {
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS.ADMINISTRADOR }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(syncStatus),
    ),
    http.get(`${API_BASE_URL}/api/v1/historical-load/runs/latest`, () =>
      report(),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: ["/carga"] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ApiClientProvider
        client={createApiClient({
          baseUrl: API_BASE_URL,
          credentials: "include",
        })}
      >
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
}

async function fileSection(name: string) {
  return screen.findByRole("region", { name });
}

/** The label, value, and supporting text of one indicator of a file. */
function indicator(section: HTMLElement, label: string) {
  return within(section).getByText(label, { exact: true }).parentElement
    ?.textContent;
}

function rowsOf(table: HTMLElement) {
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );
}

describe("historical load report", () => {
  it("shows the time of the latest load and the counts of each file", async () => {
    renderLoad();

    const customers = await fileSection("Clientes - Comercial.xlsx");
    expect(
      screen.getByRole("heading", { level: 1, name: "Carga do histórico" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Última carga em 09/12/2026 às 07:00"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
    expect(indicator(customers, "Lidas")).toBe("Lidas139");
    expect(indicator(customers, "Carregadas")).toBe(
      "Carregadas120126 com correção",
    );
    expect(indicator(customers, "Descartadas")).toBe("Descartadas16");
    expect(indicator(customers, "Pendentes")).toBe("Pendentes3");
  });

  it("lists the files in the order of the API", async () => {
    renderLoad();

    const [customers, orders, receivables] = (await Promise.all(
      [
        "Clientes - Comercial.xlsx",
        "Pedidos 2025-2026 - Comercial.xlsx",
        "titulos.csv",
      ].map(fileSection),
    )) as [HTMLElement, HTMLElement, HTMLElement];
    const follows = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(customers, orders)).toBe(true);
    expect(follows(orders, receivables)).toBe(true);
  });

  it("writes large counts with pt-BR thousands", async () => {
    renderLoad();

    const orders = await fileSection("Pedidos 2025-2026 - Comercial.xlsx");
    expect(indicator(orders, "Lidas")).toBe("Lidas15.359");
    expect(indicator(orders, "Carregadas")).toBe(
      "Carregadas15.32915.354 com correção",
    );
  });

  it("names the problems of each file in Portuguese, in the order of the API", async () => {
    renderLoad();

    const orders = await fileSection("Pedidos 2025-2026 - Comercial.xlsx");
    const table = within(orders).getByRole("table", {
      name: "Correções e descartes por tipo de problema",
    });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Problema", "Tipo", "Linhas"]);
    expect(rowsOf(table)).toEqual([
      ["Vendedor por apelido ou outra grafia", "Corrigida", "15.354"],
      ["Item lançado em dobro", "Descartada", "30"],
    ]);
  });

  it("names an unknown rule by its code", async () => {
    renderLoad();

    const receivables = await fileSection("titulos.csv");
    expect(
      within(receivables).getByText("Outro problema (new-rule)"),
    ).toBeInTheDocument();
  });

  it("opens a pending row with its original line and reason", async () => {
    const user = userEvent.setup();
    renderLoad();

    const receivables = await fileSection("titulos.csv");
    const row = within(receivables).getByRole("button", {
      name: "Linha 7: Título de out/2026 em diante ainda não está no ERP",
    });
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(within(receivables).queryByText("899104")).not.toBeInTheDocument();

    await user.click(row);

    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(within(receivables).getByText("Linha original")).toBeInTheDocument();
    expect(within(receivables).getByText("numero")).toBeInTheDocument();
    expect(within(receivables).getByText("899104")).toBeInTheDocument();
    expect(within(receivables).getByText("valor")).toBeInTheDocument();
    expect(within(receivables).getByText("(vazio)")).toBeInTheDocument();
  });

  it("says when a file has no problems and no pending rows", async () => {
    renderLoad({
      report: () =>
        HttpResponse.json(
          reportBody({
            files: [
              {
                ...ORDERS_FILE,
                corrected: 0,
                discarded: 0,
                problems: [],
              },
            ],
          }),
        ),
    });

    const orders = await fileSection("Pedidos 2025-2026 - Comercial.xlsx");
    expect(
      within(orders).getByText("Nenhuma correção nem descarte."),
    ).toBeInTheDocument();
    expect(within(orders).getByText("Nenhuma pendência.")).toBeInTheDocument();
  });

  it("warns when the latest load failed", async () => {
    renderLoad({
      report: () => HttpResponse.json(reportBody({ result: "failed" })),
    });

    expect(
      await screen.findByText(
        "A última carga falhou. Os números podem estar incompletos.",
      ),
    ).toBeInTheDocument();
  });

  it("does not warn when the latest load succeeded", async () => {
    renderLoad();

    await fileSection("titulos.csv");
    expect(screen.queryByText(/A última carga falhou/)).not.toBeInTheDocument();
  });

  it("says when the load never ran", async () => {
    renderLoad({ report: () => HttpResponse.json({ run: null }) });

    expect(
      await screen.findByText("A carga do histórico ainda não rodou."),
    ).toBeInTheDocument();
  });

  it("offers to try again after a failure", async () => {
    const user = userEvent.setup();
    let fail = true;
    renderLoad({
      report: () =>
        fail
          ? HttpResponse.json({ title: "Error" }, { status: 500 })
          : HttpResponse.json(reportBody()),
    });

    expect(
      await screen.findByText(
        "Não foi possível carregar a carga do histórico.",
      ),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await fileSection("titulos.csv")).toBeInTheDocument();
  });

  it("waits for the API before showing numbers", async () => {
    renderLoad({ report: () => new Promise<Response>(() => undefined) });

    expect(
      await screen.findByText("Carregando a carga do histórico..."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("shows no outdated-data warning, since it shows no ERP data", async () => {
    renderLoad({
      syncStatus: {
        ...FRESH_SYNC_STATUS,
        resources: FRESH_SYNC_STATUS.resources.map((resource) => ({
          ...resource,
          lastSuccessAt: "2026-11-30T12:00:00.000Z",
          stale: true,
        })),
        oldestSuccessAt: "2026-11-30T12:00:00.000Z",
      },
    });

    await fileSection("titulos.csv");
    expect(
      (await screen.findAllByText("Sincronizado com o ERP às 09:00")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText(/podem estar desatualizados/),
    ).not.toBeInTheDocument();
  });
});
