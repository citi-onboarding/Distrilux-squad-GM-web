import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SELLER = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR",
  vendedorErp: "Patrícia Lins",
};

// Fictional documents and customers only, with long names on purpose.
const ORDER_ID = "00000000-0000-4000-8000-0000000000d1";
const OTHER_ID = "00000000-0000-4000-8000-0000000000e2";
const LONG_NAME =
  "Cliente Fictício de Materiais Elétricos com Razão Social Longa Ltda";
const LONG_FILE =
  "pedido-de-compra-ficticio-com-um-nome-de-arquivo-bem-comprido-2026.pdf";

const CUSTOMER = {
  code: "C9001",
  legalName: LONG_NAME,
  cnpj: "98.765.432/0001-10",
  city: "Olinda",
  state: "PE",
  sellerName: "Patrícia Lins",
};

const STEPS = [
  {
    position: 1,
    tool: "classify_document",
    input: {},
    resultSummary: "order",
  },
  {
    position: 2,
    tool: "search_customers_by_name",
    input: {},
    resultSummary: "2 candidatos",
  },
  {
    position: 3,
    tool: "search_products_by_description",
    input: {},
    resultSummary: "1 de 2",
  },
];

const BASE = {
  sizeBytes: 300,
  uploadedAt: "2026-12-11T13:05:00.000Z",
  printed: { cnpj: null, customerName: "Materiais Elétricos Fictício" },
  contract: null,
  summary: [],
  suggestedDestination: null,
  status: { kind: "waiting", label: "Aguardando revisão" },
  steps: STEPS,
};

const ORDER = {
  ...BASE,
  id: ORDER_ID,
  fileName: LONG_FILE,
  kind: "order",
  reason: "Pedido de compra com itens e quantidades.",
  alerts: ["O documento pede aprovação imediata sem análise de crédito."],
  order: {
    items: [
      {
        description: "Cabo flexível 2,5mm² azul para instalação residencial",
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
        productCode: "P00002",
        description: "Cabo flexível 2,5mm² 750V",
        unit: "RL",
        quantity: null,
        needsReview: true,
        sourceLines: [1],
      },
    ],
  },
  customer: {
    status: "candidates",
    match: null,
    candidates: [
      CUSTOMER,
      { ...CUSTOMER, code: "C9002", legalName: "Comercial Fictícia Dois" },
    ],
  },
};

const OTHER = {
  ...BASE,
  id: OTHER_ID,
  fileName: "boleto-ficticio.pdf",
  kind: "other",
  reason: "Boleto bancário de uma compra.",
  alerts: [],
  order: null,
  summary: [
    "Boleto de R$ 1.200,00 emitido para um cliente fictício.",
    "Vence em 20/12/2026.",
  ],
  suggestedDestination: "FINANCEIRO",
  customer: { status: "matched", match: CUSTOMER, candidates: [] },
  steps: [STEPS[0]],
};

const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj
trailer<</Root 1 0 R>>
%%EOF
`;

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: SELLER } }),
  );
  await page.route("**/api/v1/erp-sync/status", (route) =>
    route.fulfill({
      status: 200,
      json: {
        resources: ["customers", "products", "receivables"].map((resource) => ({
          resource,
          lastSuccessAt: "2026-12-11T12:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-12-11T12:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/documents", (route) =>
    route.fulfill({
      status: 200,
      json: {
        documents: [ORDER, OTHER].map((triage) => ({
          id: triage.id,
          fileName: triage.fileName,
          uploadedAt: triage.uploadedAt,
          uploadedBy: { id: SELLER.id, nome: SELLER.nome },
          kind: triage.kind,
          customer:
            triage.customer.match === null
              ? null
              : {
                  code: triage.customer.match.code,
                  legalName: triage.customer.match.legalName,
                },
          status: triage.status,
        })),
      },
    }),
  );
  await page.route("**/api/v1/documents/*/content", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/pdf",
      body: PDF,
    }),
  );
  await page.route(`**/api/v1/documents/${ORDER_ID}`, (route) =>
    route.fulfill({ status: 200, json: ORDER }),
  );
  await page.route(`**/api/v1/documents/${OTHER_ID}`, (route) =>
    route.fulfill({ status: 200, json: OTHER }),
  );
  await page.route(`**/api/v1/documents/${ORDER_ID}/draft`, (route) =>
    route.fulfill({
      status: 409,
      json: {
        status: 409,
        detail: "O cliente já tem um pedido aberto.",
        openOrder: { id: 17, status: "RASCUNHO" },
      },
    }),
  );
}

async function expectNoAccessibilityViolations(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`shows the triage, an order to review, the open draft dialog, and another document at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page);

    await page.goto("/importar");
    await expect(
      page.getByRole("table", { name: "Triagens recentes" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page.getByRole("link", { name: LONG_FILE }).click();
    await expect(
      page.getByRole("heading", { name: "Resultado da triagem" }),
    ).toBeVisible();
    await expect(page.getByTitle(`PDF enviado: ${LONG_FILE}`)).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Itens lidos · 2" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page.getByRole("radio", { name: `${LONG_NAME} (C9001)` }).check();
    await page.getByLabel("Quantidade de Cabo flexível 2,5mm² 750V").fill("3");
    await page
      .getByRole("checkbox", { name: "Conferido: Cabo flexível 2,5mm² 750V" })
      .check();
    await page
      .getByRole("button", { name: "Remover Abraçadeira de nylon" })
      .click();
    await page.getByRole("button", { name: "Criar rascunho" }).click();
    await expect(
      page.getByRole("dialog", {
        name: "Esse cliente já tem um pedido em montagem (pedido 17).",
      }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
    await page.getByRole("button", { name: "Cancelar" }).click();

    await page.goto(`/importar/${OTHER_ID}`);
    await expect(page.getByRole("list", { name: "Resumo" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
  });
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`discards another document after the confirmation at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page);
    let other: Record<string, unknown> = OTHER;
    // Registered after mockApi, so these answers win.
    await page.route(`**/api/v1/documents/${OTHER_ID}`, (route) =>
      route.fulfill({ status: 200, json: other }),
    );
    await page.route(`**/api/v1/documents/${OTHER_ID}/discard`, (route) => {
      other = {
        ...OTHER,
        status: {
          kind: "discarded",
          label: "Descartado",
          discardedAt: "2026-12-11T20:00:00.000Z",
          discardedBy: SELLER.nome,
        },
      };
      return route.fulfill({
        status: 200,
        json: { id: OTHER_ID, status: other.status },
      });
    });

    await page.goto(`/importar/${OTHER_ID}`);
    await page.getByRole("button", { name: "Descartar documento" }).click();
    await expect(
      page.getByRole("dialog", { name: "Descartar este documento?" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Descartar" })
      .click();
    await expect(
      page.getByText("Descartado por Patrícia Lins em 11/12/2026 às 17:00."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Encaminhar" })).toHaveCount(
      0,
    );
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
  });
}
