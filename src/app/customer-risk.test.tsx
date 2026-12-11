import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  ACTIVE_PROFILE,
  emptyCustomersHandler,
} from "./testing/customer-fixtures";
import {
  API_BASE_URL,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";

// Fictional customers and sellers only.
type Call = {
  id: number;
  calledAt: string;
  calledBy: string;
  result: "CONVERSOU" | "NAO_ATENDEU" | "PEDIU_RETORNO";
  note: string | null;
};

const CALCULATION = {
  calculatedAt: "2026-12-07T09:05:00.000Z",
  validation: {
    cutoff: "2026-07-02",
    end: "2026-09-30",
    evaluated: 106,
    stopped: 2,
    flaggedInTime: 2,
    flaggedWithLeadTime: 2,
    missed: 0,
    falseAlarms: 26,
    simpleRuleFlagged: 0,
    simpleRuleFalseAlarms: 2,
  },
};

const RISK_CARD = {
  band: "ALTO" as const,
  score: 2.64,
  reason: "Sem comprar há 74 dias; costumava comprar a cada 28.",
  lastPurchaseOn: "2026-09-30",
  revenue12mCents: 1_200_000,
};

const FACTORS = {
  daysWithoutBuying: 75,
  averageIntervalDays: 30.5,
  purchases12m: 9,
  revenueLast3mCents: 200_000,
  revenuePrevious3mCents: 800_000,
  revenueDrop: 0.75,
};

function riskWithFactors(factors: object = FACTORS) {
  return () =>
    HttpResponse.json({
      risk: { ...RISK_CARD, score: 2.6, factors },
      calculatedAt: CALCULATION.calculatedAt,
    });
}

function listRow(code: string, overrides: object = {}) {
  return {
    code,
    legalName:
      code === "C0001" ? "Elétrica Fictícia Um" : "Comercial Fictícia Dois",
    sellerName: code === "C0001" ? "Ana Lúcia" : "Bruno",
    segment: code === "C0001" ? "Construtora" : "Revenda",
    ...RISK_CARD,
    lastCall: null as {
      calledAt: string;
      calledBy: string;
      result: Call["result"];
    } | null,
    ...overrides,
  };
}

const LIST = {
  calculation: CALCULATION,
  customers: [
    listRow("C0001", {
      lastCall: {
        calledAt: "2026-12-10T12:00:00.000Z",
        calledBy: "Fernanda Cavalcanti",
        result: "CONVERSOU",
      },
    }),
    listRow("C0002", { band: "MEDIO", score: 1.8 }),
  ],
  sellers: ["Ana Lúcia", "Bruno"],
  segments: ["Construtora", "Revenda"],
};

const CALLS: Call[] = [
  {
    id: 2,
    calledAt: "2026-12-10T12:00:00.000Z",
    calledBy: "Fernanda Cavalcanti",
    result: "CONVERSOU",
    note: null,
  },
  {
    id: 1,
    calledAt: "2026-12-08T13:00:00.000Z",
    calledBy: "Patrícia Lins",
    result: "NAO_ATENDEU",
    note: "Ligar de novo na quinta.",
  },
];

type Answer = (url: URL) => Response | Promise<Response>;

function renderAt(
  role: UserRole,
  path: string,
  {
    list = (() => HttpResponse.json(LIST)) as Answer,
    risk = (() =>
      HttpResponse.json({
        risk: RISK_CARD,
        calculatedAt: CALCULATION.calculatedAt,
      })) as Answer,
    calls = [...CALLS],
    callsAnswer = (() => HttpResponse.json({ calls })) as Answer,
    record = (async (request: Request) => {
      const body = (await request.json()) as {
        result: Call["result"];
        note: string | null;
      };
      const call: Call = {
        id: calls.length + 1,
        calledAt: "2026-12-10T22:00:00.000Z",
        calledBy: TEST_USERS[role].nome,
        result: body.result,
        note: body.note,
      };
      calls.unshift(call);
      return HttpResponse.json(call, { status: 201 });
    }) as (request: Request) => Promise<Response>,
  } = {},
) {
  const listRequests: URL[] = [];
  const recorded: unknown[] = [];
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(FRESH_SYNC_STATUS),
    ),
    emptyCustomersHandler(),
    http.get(`${API_BASE_URL}/api/v1/risk`, ({ request }) => {
      const url = new URL(request.url);
      listRequests.push(url);
      return list(url);
    }),
    http.get(`${API_BASE_URL}/api/v1/customers/:code/risk`, ({ request }) =>
      risk(new URL(request.url)),
    ),
    http.get(`${API_BASE_URL}/api/v1/customers/:code/calls`, ({ request }) =>
      callsAnswer(new URL(request.url)),
    ),
    http.post(
      `${API_BASE_URL}/api/v1/customers/:code/calls`,
      async ({ request, params }) => {
        recorded.push({
          code: params.code,
          body: await request.clone().json(),
        });
        return record(request);
      },
    ),
    http.get(`${API_BASE_URL}/api/v1/customers/:code`, () =>
      HttpResponse.json(ACTIVE_PROFILE),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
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
  return { router, listRequests, recorded };
}

function addressParam(
  router: ReturnType<typeof createMemoryRouter>,
  name: string,
) {
  return new URLSearchParams(router.state.location.search).get(name);
}

async function findRiskTable() {
  return screen.findByRole("table", { name: "Clientes em risco" });
}

function rowsOf(table: HTMLElement) {
  return within(table).getAllByRole("row").slice(1);
}

describe("customers at risk: the list", () => {
  it("shows the manager every portfolio with band, reason, last purchase, revenue, and last call", async () => {
    renderAt("GERENTE", "/risco");

    const table = await findRiskTable();
    expect(
      screen.getByRole("heading", { level: 1, name: "Clientes em risco" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras.",
      ),
    ).toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual([
      "Cliente",
      "Vendedor",
      "Faixa",
      "Motivo",
      "Última compra",
      "Faturamento 12 meses",
      "Última ligação",
      "Ações",
    ]);
    const [first, second] = rowsOf(table) as [HTMLElement, HTMLElement];
    expect(
      within(first).getByRole("link", { name: "Elétrica Fictícia Um" }),
    ).toHaveAttribute("href", "/clientes/C0001");
    expect(within(first).getByText("C0001")).toBeInTheDocument();
    expect(within(first).getByText("Ana Lúcia")).toBeInTheDocument();
    expect(within(first).getByText("Alto")).toBeInTheDocument();
    expect(
      within(first).getByText(
        "Sem comprar há 74 dias; costumava comprar a cada 28.",
      ),
    ).toBeInTheDocument();
    expect(within(first).getByText("30/09/2026")).toBeInTheDocument();
    expect(within(first).getByText("R$ 12.000,00")).toBeInTheDocument();
    expect(
      within(first).getByText(
        "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente",
      ),
    ).toBeInTheDocument();
    expect(within(second).getByText("Médio")).toBeInTheDocument();
    expect(within(second).getByText("Nenhuma")).toBeInTheDocument();
    expect(
      within(second).getByRole("button", { name: /Registrar ligação/ }),
    ).toBeInTheDocument();
  });

  it("shows the seller their portfolio without the seller column or filters", async () => {
    renderAt("VENDEDOR", "/risco");

    const table = await findRiskTable();
    expect(
      screen.getByText(
        "Clientes da sua carteira com risco de deixar de comprar.",
      ),
    ).toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).not.toContain("Vendedor");
    expect(screen.queryByLabelText("Carteira")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Segmento")).not.toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
  });

  it("filters the manager's list by portfolio and segment through the address", async () => {
    const user = userEvent.setup();
    const { router, listRequests } = renderAt("GERENTE", "/risco");

    await findRiskTable();
    expect(
      within(screen.getByLabelText("Carteira"))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todas as carteiras", "Ana Lúcia", "Bruno"]);
    await user.selectOptions(screen.getByLabelText("Carteira"), "Bruno");
    await user.selectOptions(screen.getByLabelText("Segmento"), "Revenda");

    expect(addressParam(router, "carteira")).toBe("Bruno");
    expect(addressParam(router, "segmento")).toBe("Revenda");
    const last = listRequests.at(-1);
    expect(last?.searchParams.get("vendedor")).toBe("Bruno");
    expect(last?.searchParams.get("segmento")).toBe("Revenda");

    await user.selectOptions(
      screen.getByLabelText("Carteira"),
      "Todas as carteiras",
    );
    expect(addressParam(router, "carteira")).toBeNull();
  });

  it("says when the seller has nobody at risk", async () => {
    renderAt("VENDEDOR", "/risco", {
      list: () => HttpResponse.json({ ...LIST, customers: [] }),
    });

    expect(
      await screen.findByText("Nenhum cliente em risco na sua carteira."),
    ).toBeInTheDocument();
  });

  it("says when the manager has nobody at risk", async () => {
    renderAt("GERENTE", "/risco", {
      list: () => HttpResponse.json({ ...LIST, customers: [] }),
    });

    expect(
      await screen.findByText("Nenhum cliente em risco."),
    ).toBeInTheDocument();
  });

  it("offers to try again after a failure", async () => {
    const user = userEvent.setup();
    let fail = true;
    renderAt("GERENTE", "/risco", {
      list: () =>
        fail
          ? HttpResponse.json({ title: "Error" }, { status: 500 })
          : HttpResponse.json(LIST),
    });

    expect(
      await screen.findByText(
        "Não foi possível carregar os clientes em risco.",
      ),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await findRiskTable()).toBeInTheDocument();
  });
});

describe("customers at risk: the calculation and its validation", () => {
  it("shows the date of the calculation and explains the validation with few cases", async () => {
    renderAt("GERENTE", "/risco");

    await findRiskTable();
    expect(
      screen.getByText(
        "Calculado em 07/12/2026 às 06:05 e recalculado toda semana.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Validado no histórico: dos 2 clientes que pararam de comprar depois de 02/07/2026, o modelo apontou 2 (2 com 30 dias ou mais de antecedência); a regra “mais de 60 dias sem comprar” apontou 0. Alarmes falsos: 26 do modelo e 2 da regra, entre 106 clientes avaliados.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Poucos clientes pararam de comprar no período: o resultado ainda não é conclusivo.",
      ),
    ).toBeInTheDocument();
  });

  it("says when the risk was never calculated", async () => {
    renderAt("GERENTE", "/risco", {
      list: () =>
        HttpResponse.json({
          calculation: { calculatedAt: null, validation: null },
          customers: [],
          sellers: [],
          segments: [],
        }),
    });

    expect(
      await screen.findByText("O risco ainda não foi calculado."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Validado no histórico/)).not.toBeInTheDocument();
  });
});

describe("customers at risk: recording a call", () => {
  async function openDialog(user: ReturnType<typeof userEvent.setup>) {
    const table = await findRiskTable();
    const [first] = rowsOf(table) as [HTMLElement];
    await user.click(
      within(first).getByRole("button", { name: /Registrar ligação/ }),
    );
    return screen.getByRole("dialog", { name: "Registrar ligação" });
  }

  it("records the seller's call and shows it as the last one", async () => {
    const user = userEvent.setup();
    let recordedOnce = false;
    const { recorded } = renderAt("VENDEDOR", "/risco", {
      list: () =>
        HttpResponse.json(
          recordedOnce
            ? {
                ...LIST,
                customers: [
                  listRow("C0001", {
                    lastCall: {
                      calledAt: "2026-12-10T22:00:00.000Z",
                      calledBy: "Patrícia Lins",
                      result: "NAO_ATENDEU",
                    },
                  }),
                ],
              }
            : LIST,
        ),
      record: async (request) => {
        recordedOnce = true;
        const body = (await request.json()) as {
          result: Call["result"];
          note: string | null;
        };
        return HttpResponse.json(
          {
            id: 3,
            calledAt: "2026-12-10T22:00:00.000Z",
            calledBy: "Patrícia Lins",
            result: body.result,
            note: body.note,
          },
          { status: 201 },
        );
      },
    });

    const dialog = await openDialog(user);
    expect(
      within(dialog).getByText(/Elétrica Fictícia Um/),
    ).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("radio", { name: "Não atendeu" }),
    );
    await user.type(
      within(dialog).getByLabelText("Observação (opcional)"),
      "Ligar de novo amanhã",
    );
    await user.click(within(dialog).getByRole("button", { name: "Registrar" }));

    expect(await screen.findByText("Ligação registrada.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(recorded).toEqual([
      {
        code: "C0001",
        body: { result: "NAO_ATENDEU", note: "Ligar de novo amanhã" },
      },
    ]);
    expect(
      await screen.findByText(
        "10/12/2026 às 19:00 · Patrícia Lins · Não atendeu",
      ),
    ).toBeInTheDocument();
  });

  it("keeps Registrar disabled until a result is chosen, and Cancelar sends nothing", async () => {
    const user = userEvent.setup();
    const { recorded } = renderAt("GERENTE", "/risco");

    const dialog = await openDialog(user);
    expect(
      within(dialog).getByRole("button", { name: "Registrar" }),
    ).toBeDisabled();
    expect(within(dialog).getAllByRole("radio")).toHaveLength(3);
    for (const name of [
      "Conversou com o cliente",
      "Não atendeu",
      "Pediu retorno",
    ]) {
      expect(within(dialog).getByRole("radio", { name })).not.toBeChecked();
    }
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(recorded).toEqual([]);
  });

  it("keeps the dialog with what was typed when the call is refused", async () => {
    const user = userEvent.setup();
    renderAt("GERENTE", "/risco", {
      record: () =>
        Promise.resolve(HttpResponse.json({ title: "Error" }, { status: 500 })),
    });

    const dialog = await openDialog(user);
    await user.click(
      within(dialog).getByRole("radio", { name: "Pediu retorno" }),
    );
    await user.type(
      within(dialog).getByLabelText("Observação (opcional)"),
      "Retornar às 15h",
    );
    await user.click(within(dialog).getByRole("button", { name: "Registrar" }));

    expect(
      await within(dialog).findByText(
        "Não foi possível registrar a ligação. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("radio", { name: "Pediu retorno" }),
    ).toBeChecked();
    expect(within(dialog).getByLabelText("Observação (opcional)")).toHaveValue(
      "Retornar às 15h",
    );
  });
});

describe("customer profile: risk and calls", () => {
  it("shows the risk card and the calls newest first, with Registrar ligação for the manager", async () => {
    renderAt("GERENTE", "/clientes/C0001");

    const risk = await screen.findByRole("region", { name: "Risco de perda" });
    expect(await within(risk).findByText("Risco alto")).toBeInTheDocument();
    expect(
      within(risk).getByText(
        "Sem comprar há 74 dias; costumava comprar a cada 28.",
      ),
    ).toBeInTheDocument();
    expect(
      within(risk).getByText("Última compra 30/09/2026"),
    ).toBeInTheDocument();
    expect(within(risk).getByText("R$ 12.000,00")).toBeInTheDocument();
    expect(
      within(risk).getByText("Calculado em 07/12/2026"),
    ).toBeInTheDocument();

    const calls = screen.getByRole("region", { name: "Ligações" });
    const lines = await within(calls).findAllByText(/^\d{2}\/\d{2}\/\d{4} às/);
    expect(lines.map((line) => line.textContent)).toEqual([
      "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente",
      "08/12/2026 às 10:00 · Patrícia Lins · Não atendeu",
    ]);
    expect(
      within(calls).getByText("Ligar de novo na quinta."),
    ).toBeInTheDocument();
    expect(
      within(calls).getByRole("button", { name: "Registrar ligação" }),
    ).toBeInTheDocument();
  });

  it("records a call from the profile and lists it first", async () => {
    const user = userEvent.setup();
    renderAt("VENDEDOR", "/clientes/C0001");

    const calls = await screen.findByRole("region", { name: "Ligações" });
    await user.click(
      await within(calls).findByRole("button", { name: "Registrar ligação" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Registrar ligação" });
    await user.click(
      within(dialog).getByRole("radio", { name: "Conversou com o cliente" }),
    );
    await user.click(within(dialog).getByRole("button", { name: "Registrar" }));

    expect(await screen.findByText("Ligação registrada.")).toBeInTheDocument();
    expect(
      await within(calls).findByText(
        "10/12/2026 às 19:00 · Patrícia Lins · Conversou com o cliente",
      ),
    ).toBeInTheDocument();
  });

  it("shows the history to finance without Registrar ligação", async () => {
    renderAt("FINANCEIRO", "/clientes/C0001");

    const calls = await screen.findByRole("region", { name: "Ligações" });
    expect(
      await within(calls).findByText("Ligar de novo na quinta."),
    ).toBeInTheDocument();
    expect(
      within(calls).queryByRole("button", { name: "Registrar ligação" }),
    ).not.toBeInTheDocument();
  });

  it("says when the risk or the calls cannot be loaded, keeping the profile", async () => {
    renderAt("GERENTE", "/clientes/C0001", {
      risk: () => HttpResponse.json({ title: "Error" }, { status: 500 }),
      callsAnswer: () => HttpResponse.json({ title: "Error" }, { status: 500 }),
    });

    expect(
      await screen.findByText("Não foi possível carregar o risco."),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Não foi possível carregar as ligações."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: ACTIVE_PROFILE.legalName }),
    ).toBeInTheDocument();
  });
});

/** The value next to a term of the risk card's numbers. */
function numberOf(card: HTMLElement, term: string) {
  return within(card).getByText(term, { selector: "dt" }).nextElementSibling
    ?.textContent;
}

describe("customers at risk: opening the customer", () => {
  it("opens the profile from a click anywhere on the row", async () => {
    const user = userEvent.setup();
    const { router } = renderAt("GERENTE", "/risco");

    const [first] = rowsOf(await findRiskTable()) as [HTMLElement];
    await user.click(within(first).getByText(RISK_CARD.reason));

    expect(router.state.location.pathname).toBe("/clientes/C0001");
  });

  it("opens the profile with Enter on the focused row", async () => {
    const user = userEvent.setup();
    const { router } = renderAt("GERENTE", "/risco");

    const row = (await findRiskTable()).querySelector<HTMLElement>(
      'tr[aria-label="Abrir a ficha de Comercial Fictícia Dois"]',
    );
    expect(row).not.toBeNull();
    row?.focus();
    await user.keyboard("{Enter}");

    expect(router.state.location.pathname).toBe("/clientes/C0002");
  });

  it("offers Ver cliente on each row, by click and by keyboard", async () => {
    const user = userEvent.setup();
    const { router } = renderAt("VENDEDOR", "/risco");

    await findRiskTable();
    const link = screen.getByRole("link", {
      name: "Ver cliente Elétrica Fictícia Um",
    });
    expect(link).toHaveAttribute("href", "/clientes/C0001");
    expect(
      screen.getByRole("link", { name: "Ver cliente Comercial Fictícia Dois" }),
    ).toHaveAttribute("href", "/clientes/C0002");

    link.focus();
    await user.keyboard("{Enter}");

    expect(router.state.location.pathname).toBe("/clientes/C0001");
  });

  it("keeps the list when Registrar ligação is clicked or pressed", async () => {
    const user = userEvent.setup();
    const { router } = renderAt("GERENTE", "/risco");

    const [first, second] = rowsOf(await findRiskTable()) as [
      HTMLElement,
      HTMLElement,
    ];
    await user.click(
      within(first).getByRole("button", { name: /Registrar ligação/ }),
    );
    expect(
      screen.getByRole("dialog", { name: "Registrar ligação" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/risco");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    within(second)
      .getByRole("button", { name: /Registrar ligação/ })
      .focus();
    await user.keyboard("{Enter}");
    expect(
      await screen.findByRole("dialog", { name: "Registrar ligação" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/risco");
  });
});

describe("customer profile: numbers of the calculation", () => {
  it("shows the score and the numbers behind it, with the reason", async () => {
    renderAt("GERENTE", "/clientes/C0001", { risk: riskWithFactors() });

    const risk = await screen.findByRole("region", { name: "Risco de perda" });
    await within(risk).findByText("Pontuação", { selector: "dt" });
    expect(numberOf(risk, "Pontuação")).toBe("2,60");
    expect(numberOf(risk, "Dias sem comprar")).toBe("75 dias");
    expect(numberOf(risk, "Intervalo médio de compra")).toBe("a cada 31 dias");
    expect(numberOf(risk, "Compras em 12 meses")).toBe("9");
    expect(numberOf(risk, "Queda dos últimos 3 meses")).toContain("75%");
    expect(
      within(risk).getByText(
        "R$ 2.000,00 contra R$ 8.000,00 nos 3 meses anteriores",
      ),
    ).toBeInTheDocument();
    expect(
      within(risk).getByText(
        "Sem comprar há 74 dias; costumava comprar a cada 28.",
      ),
    ).toBeInTheDocument();
  });

  it("says when there is no interval and no drop", async () => {
    renderAt("GERENTE", "/clientes/C0001", {
      risk: riskWithFactors({
        daysWithoutBuying: 1,
        averageIntervalDays: null,
        purchases12m: 1,
        revenueLast3mCents: 0,
        revenuePrevious3mCents: 0,
        revenueDrop: 0,
      }),
    });

    const risk = await screen.findByRole("region", { name: "Risco de perda" });
    await within(risk).findByText("Pontuação", { selector: "dt" });
    expect(numberOf(risk, "Intervalo médio de compra")).toBe(
      "Menos de 2 datas de compra em 12 meses",
    );
    expect(numberOf(risk, "Dias sem comprar")).toBe("1 dia");
    expect(numberOf(risk, "Queda dos últimos 3 meses")).toContain("Sem queda");
  });

  it("keeps the card without the numbers when the API does not answer them", async () => {
    renderAt("GERENTE", "/clientes/C0001");

    const risk = await screen.findByRole("region", { name: "Risco de perda" });
    expect(await within(risk).findByText("Risco alto")).toBeInTheDocument();
    expect(
      within(risk).getByText("Calculado em 07/12/2026"),
    ).toBeInTheDocument();
    expect(within(risk).queryByText("Pontuação")).not.toBeInTheDocument();
  });

  it.each(["VENDEDOR", "GERENTE", "FINANCEIRO"] as const)(
    "shows the numbers to %s",
    async (role) => {
      renderAt(role, "/clientes/C0001", { risk: riskWithFactors() });

      const risk = await screen.findByRole("region", {
        name: "Risco de perda",
      });
      await within(risk).findByText("Pontuação", { selector: "dt" });
      expect(numberOf(risk, "Pontuação")).toBe("2,60");
    },
  );
});
