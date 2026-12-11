import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  contractList,
  HANDLED,
  NOTIFY,
  OVERDUE,
} from "./testing/contract-fixtures";
import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";

function renderContracts({
  list = () => HttpResponse.json(contractList()),
  mark = (id: number) =>
    HttpResponse.json({
      ...[OVERDUE, NOTIFY, HANDLED].find((item) => item.id === id),
      noticeHandled: {
        by: {
          id: "00000000-0000-4000-8000-000000000020",
          nome: "Fernanda Cavalcanti",
        },
        at: "2026-12-11T12:00:00.000Z",
      },
    }),
}: {
  list?: () => Response;
  mark?: (id: number) => Response;
} = {}) {
  let listReads = 0;
  const marks: number[] = [];
  renderTriageScreen({
    role: "GERENTE",
    path: "/contratos",
    handlers: [
      http.get(`${API_BASE_URL}/api/v1/contracts`, () => {
        listReads += 1;
        return list();
      }),
      http.post(
        `${API_BASE_URL}/api/v1/contracts/:id/notice-handled`,
        ({ params }) => {
          marks.push(Number(params.id));
          return mark(Number(params.id));
        },
      ),
    ],
  });
  return { marks, listReads: () => listReads };
}

describe("contracts and notice alerts", () => {
  it("shows the real area instead of the Sprint 3 state", async () => {
    renderContracts();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Contratos e avisos",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Cadastrar contrato pela triagem" }),
    ).toHaveAttribute("href", "/importar");
    await screen.findByRole("table", { name: "Contratos" });
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
  });

  it("lists the alerts that ask for action", async () => {
    renderContracts();

    const alerts = await screen.findByRole("region", {
      name: "2 avisos pedem ação",
    });
    const items = within(alerts).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Prazo de aviso vencido");
    expect(items[0]).toHaveTextContent("CF-2026-007");
    expect(items[0]).toHaveTextContent("Comercial Fictícia Dois");
    expect(items[0]).toHaveTextContent("data limite de aviso 20/11/2026");
    expect(items[1]).toHaveTextContent("Avisar até 15/12/2026");
    expect(
      within(items[1] as HTMLElement).getByRole("button", {
        name: "Marcar como tratado: CF-2025-011",
      }),
    ).toBeInTheDocument();
  });

  it("says one alert in the singular", async () => {
    renderContracts({
      list: () => HttpResponse.json(contractList(undefined, [NOTIFY])),
    });

    expect(
      await screen.findByRole("region", { name: "1 aviso pede ação" }),
    ).toBeInTheDocument();
  });

  it("lists every contract in the API's order with its deadline and situation", async () => {
    renderContracts();

    const table = await screen.findByRole("table", { name: "Contratos" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual([
      "Cliente",
      "Contrato",
      "Fim da vigência",
      "Aviso prévio",
      "Data limite de aviso",
      "Situação",
      "Aviso tratado",
    ]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("CF-2026-007"),
      expect.stringContaining("CF-2025-011"),
      expect.stringContaining("CF-2026-001"),
    ]);
    const overdue = within(rows[0] as HTMLElement);
    expect(overdue.getByText("Comercial Fictícia Dois")).toBeInTheDocument();
    expect(overdue.getByText("C0002")).toBeInTheDocument();
    expect(overdue.getByText("renova sozinho")).toBeInTheDocument();
    expect(overdue.getByText("20/12/2026")).toBeInTheDocument();
    expect(overdue.getByText("30 dias")).toBeInTheDocument();
    expect(overdue.getByText("20/11/2026")).toBeInTheDocument();
    expect(overdue.getByText("Prazo de aviso vencido")).toBeInTheDocument();
    expect(rows[1]).not.toHaveTextContent("renova sozinho");
    expect(rows[1]).toHaveTextContent("—");
    expect(rows[2]).toHaveTextContent(
      "por Fernanda Cavalcanti em 10/12/2026 às 10:05",
    );
  });

  it("marks an alert as handled and reads the list again", async () => {
    let handled = false;
    const { marks, listReads } = renderContracts({
      list: () =>
        HttpResponse.json(
          handled ? contractList(undefined, [NOTIFY]) : contractList(),
        ),
      mark: (id) => {
        handled = true;
        return HttpResponse.json({ ...OVERDUE, id });
      },
    });
    await screen.findByRole("region", { name: "2 avisos pedem ação" });
    const before = listReads();

    await userEvent.click(
      screen.getByRole("button", { name: "Marcar como tratado: CF-2026-007" }),
    );

    expect(
      await screen.findByRole("region", { name: "1 aviso pede ação" }),
    ).toBeInTheDocument();
    expect(marks).toEqual([2]);
    expect(listReads()).toBeGreaterThan(before);
  });

  it("says when marking fails and keeps the alert", async () => {
    renderContracts({
      mark: () => HttpResponse.json({}, { status: 500 }),
    });

    await userEvent.click(
      await screen.findByRole("button", {
        name: "Marcar como tratado: CF-2025-011",
      }),
    );

    expect(
      await screen.findByText(
        "Não foi possível marcar o aviso. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "2 avisos pedem ação" }),
    ).toBeInTheDocument();
  });

  it("says when no contract is registered", async () => {
    renderContracts({
      list: () => HttpResponse.json(contractList([], [])),
    });

    expect(
      await screen.findByText("Nenhum contrato cadastrado."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/pedem? ação/)).not.toBeInTheDocument();
  });

  it("shows the loading sentence and offers to try again on failure", async () => {
    let fail = true;
    renderContracts({
      list: () =>
        fail
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(contractList()),
    });

    expect(
      await screen.findByText("Carregando contratos..."),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Não foi possível carregar os contratos."),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );

    expect(
      await screen.findByRole("table", { name: "Contratos" }),
    ).toBeInTheDocument();
  });
});
