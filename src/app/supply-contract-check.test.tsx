import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  amendedCheckTriage,
  CHECK_ID,
  contractCheckTriage,
  contractList,
  listedContract,
} from "./testing/contract-fixtures";
import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";
import {
  OTHER_CUSTOMER,
  orderTriage,
  searchedCustomer,
} from "./testing/triage-fixtures";

type Registration = Record<string, unknown>;

function renderCheck({
  triage = () => HttpResponse.json(contractCheckTriage()),
  register = (body: Registration) =>
    HttpResponse.json(listedContract({ number: body.number }), {
      status: 201,
    }),
}: {
  triage?: () => Response;
  register?: (body: Registration) => Response;
} = {}) {
  const registrations: Registration[] = [];
  const triageReads: string[] = [];
  const customerSearches: string[] = [];
  const { router } = renderTriageScreen({
    role: "GERENTE",
    path: `/contratos/conferir/${CHECK_ID}`,
    handlers: [
      http.get(`${API_BASE_URL}/api/v1/documents/:id`, ({ params }) => {
        triageReads.push(String(params.id));
        return triage();
      }),
      http.post(`${API_BASE_URL}/api/v1/contracts`, async ({ request }) => {
        const body = (await request.json()) as Registration;
        registrations.push(body);
        return register(body);
      }),
      http.get(`${API_BASE_URL}/api/v1/contracts`, () =>
        HttpResponse.json(contractList([listedContract()], [])),
      ),
      http.get(`${API_BASE_URL}/api/v1/customers`, ({ request }) => {
        customerSearches.push(new URL(request.url).searchParams.get("q") ?? "");
        return HttpResponse.json({
          customers: [searchedCustomer(OTHER_CUSTOMER)],
          total: 1,
          page: 1,
          pageSize: 20,
        });
      }),
    ],
  });
  return { router, registrations, triageReads, customerSearches };
}

async function saveButton() {
  return screen.findByRole("button", { name: "Confirmar e salvar contrato" });
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:contrato");
  URL.revokeObjectURL = vi.fn();
});

describe("check of the proposed registration", () => {
  it("shows the proposal with the excerpt of each field and the deadline", async () => {
    renderCheck();

    expect(
      await screen.findByRole("heading", {
        name: "Conferir o cadastro proposto pelo agente",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("contrato-ficticio.pdf")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar para a triagem" }),
    ).toHaveAttribute("href", `/importar/${CHECK_ID}`);
    expect(
      await screen.findByTitle("PDF enviado: contrato-ficticio.pdf"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Número do contrato")).toHaveValue(
      "CF-2025-011",
    );
    expect(screen.getByLabelText("Início da vigência")).toHaveValue(
      "2025-11-01",
    );
    expect(screen.getByLabelText("Fim da vigência")).toHaveValue("2026-10-31");
    expect(screen.getByLabelText("Aviso prévio (dias)")).toHaveValue("30");
    expect(screen.getByRole("radio", { name: "Não" })).toBeChecked();
    expect(screen.getByLabelText("Prazo de pagamento")).toHaveValue("");
    expect(screen.getByLabelText("Volume mínimo mensal (R$)")).toHaveValue(
      "15000,00",
    );
    expect(
      screen.getByText("Do contrato: “aviso prévio de 30 (trinta) dias”"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Do contrato: “Contrato nº CF-2025-011”"),
    ).toBeInTheDocument();
    expect(screen.getByText("Não encontrado no contrato.")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Aviso prévio (dias)"),
    ).toHaveAccessibleDescription(
      "Do contrato: “aviso prévio de 30 (trinta) dias”",
    );
    expect(
      screen.getByRole("group", { name: "Renovação automática" }),
    ).toHaveAccessibleDescription(
      "Do contrato: “não será renovado automaticamente”",
    );
    expect(
      screen.getByText("Data limite de aviso: 01/10/2026"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/termo aditivo/)).not.toBeInTheDocument();
  });

  it("says the amendment prevails and shows the original value", async () => {
    renderCheck({ triage: () => HttpResponse.json(amendedCheckTriage()) });

    expect(
      await screen.findByText(
        "Este contrato tem termo aditivo. Valem a vigência e as condições do aditivo mais recente.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Fim da vigência")).toHaveValue("2026-12-31");
    expect(
      screen.getByText("Antes do aditivo: 30/06/2026"),
    ).toBeInTheDocument();
  });

  it("recomputes the deadline when the notice days change", async () => {
    renderCheck();
    const notice = await screen.findByLabelText("Aviso prévio (dias)");

    await userEvent.clear(notice);
    await userEvent.type(notice, "60");

    expect(
      screen.getByText("Data limite de aviso: 01/09/2026"),
    ).toBeInTheDocument();
  });
});

describe("customer of the contract", () => {
  it("shows the customer the triage found", async () => {
    renderCheck();

    const customer = await screen.findByRole("region", { name: "Cliente" });
    expect(customer).toHaveTextContent("Elétrica Fictícia Um");
    expect(customer).toHaveTextContent("C0001");
    expect(customer).toHaveTextContent("Identificado pelo CNPJ do documento");
  });

  it("lets the manager choose another customer", async () => {
    const { registrations, customerSearches } = renderCheck();

    await userEvent.click(
      await screen.findByRole("button", { name: "Buscar outro cliente…" }),
    );
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Buscar cliente" }),
      "Fictícia{Enter}",
    );
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Escolher Comercial Fictícia Dois",
      }),
    );
    await userEvent.click(await saveButton());

    expect(customerSearches).toEqual(["Fictícia"]);
    expect(registrations[0]?.customerCode).toBe("C0002");
  });

  it("asks for a search when no customer was found", async () => {
    renderCheck({
      triage: () =>
        HttpResponse.json(
          contractCheckTriage({
            customer: { status: "not_found", match: null, candidates: [] },
          }),
        ),
    });

    expect(
      await screen.findByText("Nenhum cliente encontrado. Busque o cliente:"),
    ).toBeInTheDocument();
    expect(await saveButton()).toBeDisabled();
    expect(await saveButton()).toHaveAccessibleDescription(
      "Escolha o cliente.",
    );
  });
});

describe("confirm and save", () => {
  it("sends the checked fields and opens the contracts with the notice", async () => {
    const { router, registrations } = renderCheck();
    await userEvent.type(
      await screen.findByLabelText("Prazo de pagamento"),
      "28 dias",
    );

    await userEvent.click(await saveButton());

    const notice = await screen.findByText("Contrato CF-2025-011 cadastrado.");
    expect(notice.closest('[role="status"]')).not.toBeNull();
    expect(router.state.location.pathname).toBe("/contratos");
    expect(registrations).toEqual([
      {
        documentId: CHECK_ID,
        number: "CF-2025-011",
        customerCode: "C0001",
        startDate: "2025-11-01",
        endDate: "2026-10-31",
        noticeDays: 30,
        autoRenewal: false,
        paymentTerms: "28 dias",
        minimumMonthlyVolumeCents: 1_500_000,
      },
    ]);
  });

  it("sends the automatic renewal and empty optional fields as chosen", async () => {
    const { registrations } = renderCheck();
    await userEvent.click(await screen.findByRole("radio", { name: "Sim" }));
    await userEvent.clear(screen.getByLabelText("Volume mínimo mensal (R$)"));

    await userEvent.click(await saveButton());
    await screen.findByText("Contrato CF-2025-011 cadastrado.");

    expect(registrations[0]).toMatchObject({
      autoRenewal: true,
      paymentTerms: null,
      minimumMonthlyVolumeCents: null,
    });
  });

  it.each([
    [
      "the end before the start",
      "Fim da vigência",
      "2025-10-01",
      "O fim da vigência não pode ser antes do início.",
    ],
    [
      "notice days out of range",
      "Aviso prévio (dias)",
      "400",
      "O aviso prévio precisa ser um número inteiro de 0 a 365 dias.",
    ],
    [
      "a volume that is not an amount",
      "Volume mínimo mensal (R$)",
      "quinze mil",
      "O volume mínimo precisa ser um valor em reais, como 15000,00.",
    ],
    [
      "an empty number",
      "Número do contrato",
      "",
      "Informe o número do contrato.",
    ],
  ])("keeps saving disabled with %s", async (_case, label, value, hint) => {
    const { registrations } = renderCheck();
    const field = await screen.findByLabelText(label);

    await userEvent.clear(field);
    if (value) await userEvent.type(field, value);

    expect(await saveButton()).toBeDisabled();
    expect(screen.getByText(hint)).toBeInTheDocument();
    expect(registrations).toEqual([]);
  });

  it("shows the API's sentence and keeps the fields on a refusal", async () => {
    renderCheck({
      register: () =>
        HttpResponse.json(
          {
            status: 409,
            detail: "Já existe um contrato com o número CF-2025-011.",
          },
          { status: 409 },
        ),
    });

    await userEvent.click(await saveButton());

    expect(
      await screen.findByText(
        "Já existe um contrato com o número CF-2025-011.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Número do contrato")).toHaveValue(
      "CF-2025-011",
    );
  });

  it("shows a general sentence on another failure", async () => {
    renderCheck({ register: () => HttpResponse.json({}, { status: 500 }) });

    await userEvent.click(await saveButton());

    expect(
      await screen.findByText(
        "Não foi possível salvar o contrato. Tente novamente.",
      ),
    ).toBeInTheDocument();
  });

  it("discards without saving", async () => {
    const { router, registrations } = renderCheck();

    await userEvent.click(
      await screen.findByRole("button", { name: "Descartar" }),
    );

    expect(router.state.location.pathname).toBe(`/importar/${CHECK_ID}`);
    expect(registrations).toEqual([]);
  });
});

describe("triage that cannot be checked", () => {
  it("says the contract was already registered", async () => {
    renderCheck({
      triage: () =>
        HttpResponse.json(
          contractCheckTriage({
            status: {
              kind: "contract_registered",
              label: "Contrato cadastrado",
            },
          }),
        ),
    });

    expect(
      await screen.findByText("Este contrato já foi cadastrado."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver contratos" })).toHaveAttribute(
      "href",
      "/contratos",
    );
    expect(
      screen.queryByRole("button", { name: "Confirmar e salvar contrato" }),
    ).not.toBeInTheDocument();
  });

  it("says the document is not a contract", async () => {
    renderCheck({
      triage: () => HttpResponse.json(orderTriage({ id: CHECK_ID })),
    });

    expect(
      await screen.findByText("Este documento não é um contrato."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar para a triagem" }),
    ).toHaveAttribute("href", `/importar/${CHECK_ID}`);
  });

  it.each([404, 400])(
    "says the document is not found when the API answers %i",
    async (status) => {
      renderCheck({
        triage: () =>
          HttpResponse.json({ status, detail: "Not found." }, { status }),
      });

      expect(
        await screen.findByText("Documento não encontrado."),
      ).toBeInTheDocument();
    },
  );

  it("offers to try again when the triage fails to load", async () => {
    let fail = true;
    renderCheck({
      triage: () =>
        fail
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(contractCheckTriage()),
    });

    expect(
      await screen.findByText("Não foi possível carregar o contrato."),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );

    expect(await saveButton()).toBeEnabled();
  });
});
