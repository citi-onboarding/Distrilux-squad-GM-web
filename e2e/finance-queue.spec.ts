import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const FINANCE = {
  id: "00000000-0000-4000-8000-000000000030",
  nome: "Sérgio Barros",
  email: "sergio.barros@distrilux.dev",
  papel: "FINANCEIRO",
  vendedorErp: null,
};
const SELLER = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR",
  vendedorErp: "Patrícia Lins",
};

// Fictional customers only, with long names and justifications on purpose.
const LONG_NAME =
  "Construtora Fictícia de Obras Elétricas com Razão Social Longa Ltda";
const JUSTIFICATION =
  "Cliente antigo, paga sempre em dia; a obra do hospital precisa do material nesta semana e o título vencido já foi negociado.";
const FIGURES = {
  limitCents: 5_300_000,
  openCents: 270_048,
  overdueCents: 0,
  availableCents: 5_029_952,
  totalCents: 5_135_120,
  exceedsByCents: 105_168,
};

function order(status: string, extra: Record<string, unknown> = {}) {
  return {
    id: 1034,
    status,
    customer: { code: "C9001", legalName: LONG_NAME },
    items: [
      {
        productCode: "P00070",
        description: "Disjuntor tripolar 225A",
        unit: "UN",
        unitPriceCents: 139_320,
        quantity: 36,
        subtotalCents: 5_015_520,
        metersPerRoll: null,
        active: true,
      },
    ],
    itemCount: 1,
    maxItems: 50,
    totalCents: 5_135_120,
    credit: {
      availableCents: 5_029_952,
      availableAfterCents: -105_168,
      exceedsByCents: 105_168,
      canOrder: true,
      orderBlock: null,
    },
    savedAt: "2026-12-11T12:55:00.000Z",
    conversion: null,
    erpNumber: null,
    message: null,
    creditCheck: FIGURES,
    justification: null,
    refusalReason: null,
    ...extra,
  };
}

async function mockApi(page: Page, user: object, shown: object) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user } }),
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
  await page.route("**/api/v1/finance-queue", (route) =>
    route.fulfill({
      status: 200,
      json: {
        orders: [
          {
            id: 1034,
            customer: { code: "C9001", legalName: LONG_NAME },
            sellerName: "Patrícia Lins",
            forwardedAt: "2026-12-11T13:00:00.000Z",
            justification: JUSTIFICATION,
            totalCents: 5_135_120,
            availableCents: 5_029_952,
            exceedsByCents: 105_168,
          },
        ],
      },
    }),
  );
  await page.route("**/api/v1/orders/1034", (route) =>
    route.fulfill({ status: 200, json: shown }),
  );
  await page.route("**/api/v1/orders/1034/history", (route) =>
    route.fulfill({ status: 200, json: { history: [] } }),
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
  test(`shows the queue, the decision, and the refusal dialog at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(
      page,
      FINANCE,
      order("AGUARDANDO_FINANCEIRO", { justification: JUSTIFICATION }),
    );

    await page.goto("/fila");
    await expect(page.getByText("1 aguardando")).toBeVisible();
    await expect(page.getByText("R$ 1.051,68")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page
      .getByRole("link", { name: "Abrir e decidir: pedido #1034" })
      .click();
    await expect(
      page.getByRole("region", { name: "Decisão do financeiro" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page.getByRole("button", { name: "Recusar" }).click();
    await expect(
      page.getByRole("dialog", { name: "Recusar pedido #1034" }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test(`shows the seller the forward of a blocked order at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page, SELLER, order("BLOQUEADO_CREDITO"));

    await page.goto("/pedidos/1034");
    await page
      .getByRole("button", { name: "Encaminhar ao financeiro" })
      .click();
    await expect(
      page.getByText("Escreva a justificativa para encaminhar."),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
  });
}
