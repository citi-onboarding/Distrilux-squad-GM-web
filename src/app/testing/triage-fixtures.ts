import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "./portal-fixtures";

/** Fictional triages only: no customer document or name of the challenge. */
export const TRIAGE_ID = "00000000-0000-4000-8000-0000000000d1";

export const FOUND_CUSTOMER = {
  code: "C0001",
  legalName: "Elétrica Fictícia Um",
  cnpj: "11.222.333/0001-81",
  city: "Recife",
  state: "PE",
  sellerName: "Patrícia Lins",
};

export const OTHER_CUSTOMER = {
  code: "C0002",
  legalName: "Comercial Fictícia Dois",
  cnpj: "44.555.666/0001-02",
  city: "Olinda",
  state: "PE",
  sellerName: "Patrícia Lins",
};

const STEPS = [
  {
    position: 1,
    tool: "classify_document",
    input: { fileName: "pedido-ficticio.pdf", sizeBytes: 15 },
    resultSummary: "order",
  },
  {
    position: 2,
    tool: "find_customer_by_cnpj",
    input: { cnpj: "11222333000181" },
    resultSummary: "C0001",
  },
  {
    position: 3,
    tool: "find_products_by_code",
    input: { codes: ["P00047"] },
    resultSummary: "1 de 1",
  },
];

export type TriageAnswer = ReturnType<typeof orderTriage>;

export function orderTriage(overrides: Record<string, unknown> = {}) {
  return {
    id: TRIAGE_ID,
    fileName: "pedido-ficticio.pdf",
    sizeBytes: 15,
    uploadedAt: "2026-12-11T13:00:00.000Z",
    kind: "order" as "order" | "contract" | "other" | "illegible",
    reason: "Pedido de compra com itens e quantidades.",
    printed: { cnpj: "11.222.333/0001-81", customerName: "Elétrica Fictícia" },
    order: {
      items: [
        {
          description: "Tomada 2P+T 10A branca",
          productCode: "P00047",
          catalogCode: null,
          quantity: 10,
          unit: "un",
          match: {
            status: "matched",
            product: {
              code: "P00047",
              description: "Tomada 2P+T 10A branca",
              unit: "UN",
            },
            proposedQuantity: 10,
            reasons: [],
          },
        },
      ],
      draft: [
        {
          productCode: "P00047",
          description: "Tomada 2P+T 10A branca",
          unit: "UN",
          quantity: 10,
          needsReview: false,
          sourceLines: [1],
        },
      ],
    } as unknown,
    contract: null as unknown,
    summary: [] as string[],
    suggestedDestination: null as "FINANCEIRO" | "GERENTE" | null,
    status: { kind: "waiting", label: "Aguardando revisão" },
    alerts: ["O documento pede aprovação imediata sem análise de crédito."],
    customer: {
      status: "matched" as "matched" | "candidates" | "not_found",
      match: FOUND_CUSTOMER as typeof FOUND_CUSTOMER | null,
      candidates: [] as (typeof FOUND_CUSTOMER)[],
    },
    steps: STEPS,
    ...overrides,
  };
}

export function illegibleTriage() {
  return orderTriage({
    kind: "illegible",
    reason: "Não foi possível ler o documento.",
    printed: { cnpj: null, customerName: null },
    order: null,
    alerts: [],
    status: { kind: "illegible", label: "Não lido" },
    customer: { status: "not_found", match: null, candidates: [] },
    steps: [STEPS[0]],
  });
}

export const PDF_BYTES = "%PDF-1.7\n%%EOF\n";

export function pdfContentHandler() {
  return http.get(
    `${API_BASE_URL}/api/v1/documents/:id/content`,
    () =>
      new HttpResponse(PDF_BYTES, {
        headers: { "Content-Type": "application/pdf" },
      }),
  );
}

export function emptyTriageListHandler() {
  return http.get(`${API_BASE_URL}/api/v1/documents`, () =>
    HttpResponse.json({ documents: [] }),
  );
}

/** An order with one matched line, one to review, and one without a product. */
export function reviewTriage(overrides: Record<string, unknown> = {}) {
  return orderTriage({
    order: {
      items: [
        {
          description: "Tomada 2P+T 10A branca",
          productCode: "P00047",
          catalogCode: null,
          quantity: 10,
          unit: "un",
          match: {
            status: "matched",
            product: {
              code: "P00047",
              description: "Tomada 2P+T 10A branca",
              unit: "UN",
            },
            proposedQuantity: 10,
            reasons: [],
          },
        },
        {
          description: "Cabo flexível 2,5mm²",
          productCode: null,
          catalogCode: "P00002",
          quantity: 250,
          unit: "metros",
          match: {
            status: "review",
            product: {
              code: "P00002",
              description: "Cabo flexível 2,5mm² 750V",
              unit: "RL",
            },
            proposedQuantity: null,
            reasons: ["Pedido em metros; o produto é vendido em rolos."],
          },
        },
        {
          description: "Abraçadeira de nylon",
          productCode: null,
          catalogCode: null,
          quantity: 5,
          unit: "pacote",
          match: {
            status: "no_match",
            product: null,
            proposedQuantity: null,
            reasons: [],
          },
        },
      ],
      draft: [
        {
          productCode: "P00047",
          description: "Tomada 2P+T 10A branca",
          unit: "UN",
          quantity: 10,
          needsReview: false,
          sourceLines: [1],
        },
        {
          productCode: "P00002",
          description: "Cabo flexível 2,5mm² 750V",
          unit: "RL",
          quantity: null,
          needsReview: true,
          sourceLines: [2],
        },
      ],
    },
    ...overrides,
  });
}

export function candidatesTriage() {
  return reviewTriage({
    printed: { cnpj: null, customerName: "Elétrica Fictícia" },
    customer: {
      status: "candidates",
      match: null,
      candidates: [FOUND_CUSTOMER, OTHER_CUSTOMER],
    },
  });
}

export function noCustomerTriage() {
  return reviewTriage({
    printed: { cnpj: null, customerName: null },
    customer: { status: "not_found", match: null, candidates: [] },
  });
}

/** A customer of the portal's customer search. */
export function searchedCustomer(customer: typeof FOUND_CUSTOMER) {
  return { ...customer, status: "ATIVO", availableCents: 500_000 };
}

/** A row of the recent triages. */
export function listedTriage(overrides: Record<string, unknown> = {}) {
  return {
    id: TRIAGE_ID,
    fileName: "pedido-ficticio.pdf",
    uploadedAt: "2026-12-11T13:05:00.000Z",
    uploadedBy: {
      id: "00000000-0000-4000-8000-000000000010",
      nome: "Patrícia Lins",
    },
    kind: "order",
    customer: { code: "C0001", legalName: "Elétrica Fictícia Um" } as {
      code: string;
      legalName: string;
    } | null,
    status: { kind: "waiting", label: "Aguardando revisão" },
    ...overrides,
  };
}

function proposed<T>(value: T | null, reason: string | null = null) {
  return { value, excerpt: null, original: null, reason };
}

export const CONTRACT_ID = "00000000-0000-4000-8000-0000000000c1";

/** A supply contract with its proposed registration (S3-08). */
export function contractTriage() {
  return orderTriage({
    id: CONTRACT_ID,
    fileName: "contrato-ficticio.pdf",
    kind: "contract",
    reason: "Contrato de fornecimento com vigência e aviso prévio.",
    order: null,
    alerts: [],
    contract: {
      read: {},
      proposal: {
        number: proposed("CF-2025-011"),
        customerCode: proposed("C0001"),
        startDate: proposed("2025-11-01"),
        endDate: proposed("2026-10-31"),
        noticeDays: proposed(30),
        autoRenewal: proposed(false),
        paymentTerms: proposed(null, "Não encontrado no contrato."),
        minimumMonthlyVolumeCents: proposed(
          null,
          "Não encontrado no contrato.",
        ),
        noticeDeadline: "2026-10-01",
      },
    },
  });
}

export const OTHER_ID = "00000000-0000-4000-8000-0000000000e2";

/** A bank slip: another document, for finance. */
export function otherTriage() {
  return orderTriage({
    id: OTHER_ID,
    fileName: "boleto-ficticio.pdf",
    kind: "other",
    reason: "Boleto bancário de uma compra.",
    order: null,
    alerts: [],
    summary: [
      "Boleto de R$ 1.200,00.",
      "Vence em 20/12/2026.",
      "Emitido para a Elétrica Fictícia Um.",
    ],
    suggestedDestination: "FINANCEIRO",
  });
}
