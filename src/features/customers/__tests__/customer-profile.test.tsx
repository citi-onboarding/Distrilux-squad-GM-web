import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CustomerProfile } from "../components/customer-profile";
import type { CustomerProfileData } from "../types/customer";

function createCustomer(
  overrides: Partial<CustomerProfileData> = {},
): CustomerProfileData {
  return {
    code: "C0042",
    tradeName: "Mercado Boa Vista",
    legalName: "Boa Vista Comércio de Alimentos Ltda.",
    cnpj: "12345678000195",
    status: "ACTIVE",
    segment: "Supermercado regional",
    salesRep: "Carla Mendes",
    email: "compras@mercadoboavista.example",
    phone: "(81) 3000-1420",
    cityState: "Recife / PE",
    creditLimitCents: 5000000,
    creditUsedCents: 3275050,
    creditAvailableCents: 1724950,
    lastSyncedAt: "2026-11-28T00:40:00Z",
    receivables: [
      {
        id: "rec-1",
        documentNumber: "NF-2026-0841",
        dueDate: "2026-11-15T00:00:00",
        amountCents: 1245000,
        status: "OVERDUE",
      },
      {
        id: "rec-2",
        documentNumber: "NF-2026-0912",
        dueDate: "2026-12-10T00:00:00",
        amountCents: 2030050,
        status: "OPEN",
      },
      {
        id: "rec-3",
        documentNumber: "NF-2026-0703",
        dueDate: "2026-10-20T00:00:00",
        amountCents: 890000,
        status: "PAID",
      },
    ],
    ...overrides,
  };
}

function getDefinitionValue(label: string): HTMLElement {
  const term = screen.getByText(label, { selector: "dt" });
  const description = term.nextElementSibling;

  if (!(description instanceof HTMLElement) || description.tagName !== "DD") {
    throw new Error(`Expected <dd> immediately after <dt>${label}</dt>.`);
  }

  return description;
}

describe("CustomerProfile", () => {
  it("identifies the customer with trade name heading, legal name, code, and formatted CNPJ", () => {
    render(<CustomerProfile customer={createCustomer()} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Mercado Boa Vista" }),
    ).toBeInTheDocument();
    expect(getDefinitionValue("Razão social")).toHaveTextContent(
      "Boa Vista Comércio de Alimentos Ltda.",
    );
    expect(getDefinitionValue("Código do cliente")).toHaveTextContent("C0042");
    expect(getDefinitionValue("CNPJ")).toHaveTextContent("12.345.678/0001-95");
  });

  it.each([
    ["ACTIVE", "Ativo"],
    ["BLOCKED", "Bloqueado"],
    ["INACTIVE", "Inativo"],
  ] as const)(
    "displays the customer status %s as the Portuguese label %s",
    (status, expectedLabel) => {
      render(<CustomerProfile customer={createCustomer({ status })} />);

      expect(screen.getByText(expectedLabel)).toBeInTheDocument();
    },
  );

  it("displays credit limit, used, and available formatted as Brazilian reais", () => {
    render(<CustomerProfile customer={createCustomer()} />);

    expect(getDefinitionValue("Limite de crédito")).toHaveTextContent(
      "R$ 50.000,00",
    );
    expect(getDefinitionValue("Crédito utilizado")).toHaveTextContent(
      "R$ 32.750,50",
    );
    expect(getDefinitionValue("Crédito disponível")).toHaveTextContent(
      "R$ 17.249,50",
    );
  });

  it("displays the last ERP synchronization timestamp in Brasilia time", () => {
    render(<CustomerProfile customer={createCustomer()} />);

    expect(getDefinitionValue("Última sincronização")).toHaveTextContent(
      "27/11/2026 21:40",
    );
  });

  it("presents contact and identification values under visible labels", () => {
    render(<CustomerProfile customer={createCustomer()} />);

    expect(getDefinitionValue("Segmento")).toHaveTextContent(
      "Supermercado regional",
    );
    expect(getDefinitionValue("Vendedor responsável")).toHaveTextContent(
      "Carla Mendes",
    );
    expect(getDefinitionValue("E-mail")).toHaveTextContent(
      "compras@mercadoboavista.example",
    );
    expect(getDefinitionValue("Telefone")).toHaveTextContent("(81) 3000-1420");
    expect(getDefinitionValue("Cidade / UF")).toHaveTextContent("Recife / PE");
  });

  it("lists all receivables with due dates, amounts, statuses, and announces the count", () => {
    render(<CustomerProfile customer={createCustomer()} />);

    expect(screen.getByRole("status")).toHaveTextContent("3 títulos");

    const table = screen.getByRole("table", { name: "Títulos do cliente" });
    const rows = within(table).getAllByRole("row");

    // 1 header row + 3 data rows
    expect(rows).toHaveLength(4);
    expect(within(rows[1]).getByText("NF-2026-0841")).toBeInTheDocument();
    expect(within(rows[1]).getByText("15/11/2026")).toBeInTheDocument();
    expect(within(rows[1]).getByText("R$ 12.450,00")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Vencido")).toBeInTheDocument();

    expect(within(rows[2]).getByText("NF-2026-0912")).toBeInTheDocument();
    expect(within(rows[2]).getByText("10/12/2026")).toBeInTheDocument();
    expect(within(rows[2]).getByText("R$ 20.300,50")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Em aberto")).toBeInTheDocument();

    expect(within(rows[3]).getByText("NF-2026-0703")).toBeInTheDocument();
    expect(within(rows[3]).getByText("20/10/2026")).toBeInTheDocument();
    expect(within(rows[3]).getByText("R$ 8.900,00")).toBeInTheDocument();
    expect(within(rows[3]).getByText("Pago")).toBeInTheDocument();
  });

  it("exposes accessible labels and helper text on the receivables filters", () => {
    render(<CustomerProfile customer={createCustomer()} />);

    const statusFilter = screen.getByRole("combobox", { name: "Situação" });
    const documentFilter = screen.getByRole("textbox", {
      name: "Número do título",
    });

    expect(statusFilter).toBeInTheDocument();
    expect(documentFilter).toHaveAccessibleDescription(
      "Filtre por parte do número do título, sem diferenciar maiúsculas de minúsculas.",
    );
  });

  it("filters receivables by status and announces the matching count", async () => {
    const user = userEvent.setup();
    render(<CustomerProfile customer={createCustomer()} />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Situação" }),
      "OVERDUE",
    );

    expect(screen.getByRole("status")).toHaveTextContent("1 título");
    expect(screen.getByText("NF-2026-0841")).toBeInTheDocument();
    expect(screen.queryByText("NF-2026-0912")).not.toBeInTheDocument();
    expect(screen.queryByText("NF-2026-0703")).not.toBeInTheDocument();
  });

  it("filters receivables by document number case-insensitively and combines both filters", async () => {
    const user = userEvent.setup();
    render(<CustomerProfile customer={createCustomer()} />);

    const documentFilter = screen.getByRole("textbox", {
      name: "Número do título",
    });

    await user.type(documentFilter, "nf-2026-0912");

    expect(screen.getByRole("status")).toHaveTextContent("1 título");
    expect(screen.getByText("NF-2026-0912")).toBeInTheDocument();
    expect(screen.queryByText("NF-2026-0841")).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Situação" }),
      "OVERDUE",
    );

    expect(screen.getByRole("status")).toHaveTextContent("0 títulos");
    expect(
      screen.getByText(
        "Nenhum título encontrado para os filtros selecionados.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
