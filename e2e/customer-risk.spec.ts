import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const MANAGER = {
  id: "00000000-0000-4000-8000-000000000020",
  nome: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.dev",
  papel: "GERENTE",
  vendedorErp: null,
};

// Fictional customers and sellers only, with long names on purpose.
const LONG_NAME =
  "Cliente Fictício de Materiais Elétricos com Razão Social Longa Ltda";
const REASON =
  "Sem comprar há 74 dias; costumava comprar a cada 28. Comprou 40% menos nos últimos 3 meses.";

const LIST = {
  calculation: {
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
  },
  customers: [
    {
      code: "C9001",
      legalName: LONG_NAME,
      sellerName: "Vendedor Fictício B com um nome bem comprido",
      segment: "Construtora",
      band: "ALTO",
      score: 2.64,
      reason: REASON,
      lastPurchaseOn: "2026-09-30",
      revenue12mCents: 86_358_486,
      lastCall: {
        calledAt: "2026-12-10T12:00:00.000Z",
        calledBy: "Fernanda Cavalcanti",
        result: "PEDIU_RETORNO",
      },
    },
    {
      code: "C9002",
      legalName: "Comercial Fictícia Dois",
      sellerName: "Vendedora Fictícia A",
      segment: "Revenda",
      band: "MEDIO",
      score: 1.8,
      reason: "Sem comprar há 50 dias; costumava comprar a cada 30.",
      lastPurchaseOn: "2026-10-21",
      revenue12mCents: 1_200_000,
      lastCall: null,
    },
  ],
  sellers: [
    "Vendedor Fictício B com um nome bem comprido",
    "Vendedora Fictícia A",
  ],
  segments: ["Construtora", "Revenda"],
};

const PROFILE = {
  code: "C9001",
  legalName: LONG_NAME,
  cnpj: "98765432000110",
  city: "Olinda",
  state: "PE",
  segment: "Construtora",
  sellerName: "Vendedor Fictício B com um nome bem comprido",
  status: "ATIVO",
  credit: {
    limitCents: 5_000_000,
    openCents: 1_250_000,
    overdueCents: 0,
    availableCents: 3_750_000,
    canOrder: true,
    orderBlock: null,
  },
  overdueReceivables: [],
  portalOrders: [],
  dataAsOf: "2026-12-10T21:49:00.000Z",
};

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: MANAGER } }),
  );
  await page.route("**/api/v1/erp-sync/status", (route) =>
    route.fulfill({
      status: 200,
      json: {
        resources: ["customers", "products", "receivables"].map((resource) => ({
          resource,
          lastSuccessAt: "2026-12-10T21:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-12-10T21:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/risk**", (route) =>
    route.fulfill({ status: 200, json: LIST }),
  );
  await page.route("**/api/v1/customers/C9001", (route) =>
    route.fulfill({ status: 200, json: PROFILE }),
  );
  await page.route("**/api/v1/customers/C9001/risk", (route) =>
    route.fulfill({
      status: 200,
      json: {
        risk: {
          band: "ALTO",
          score: 2.64,
          reason: REASON,
          lastPurchaseOn: "2026-09-30",
          revenue12mCents: 86_358_486,
          factors: {
            daysWithoutBuying: 74,
            averageIntervalDays: 28,
            purchases12m: 11,
            revenueLast3mCents: 12_345_678,
            revenuePrevious3mCents: 34_567_890,
            revenueDrop: 0.6429,
          },
        },
        calculatedAt: "2026-12-07T09:05:00.000Z",
      },
    }),
  );
  await page.route("**/api/v1/customers/C9001/calls", (route) =>
    route.fulfill({
      status: 200,
      json: {
        calls: [
          {
            id: 1,
            calledAt: "2026-12-10T12:00:00.000Z",
            calledBy: "Fernanda Cavalcanti",
            result: "PEDIU_RETORNO",
            note: "Pediu para ligar de novo depois das 15h, quando o comprador volta da obra.",
          },
        ],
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
  test(`shows the customers at risk, the call dialog, and the profile with its numbers at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page);

    await page.goto("/risco");
    await expect(
      page.getByRole("table", { name: "Clientes em risco" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page
      .getByRole("button", { name: /Registrar ligação/ })
      .first()
      .click();
    await expect(
      page.getByRole("dialog", { name: "Registrar ligação" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
    await page.getByRole("button", { name: "Cancelar" }).click();

    await page.getByRole("link", { name: `Ver cliente ${LONG_NAME}` }).click();
    await expect(page).toHaveURL(/\/clientes\/C9001$/);
    await expect(
      page
        .getByRole("region", { name: "Risco de perda" })
        .getByText("Risco alto"),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Risco de perda" })
        .getByText("Pontuação"),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Ligações" }).getByText(/Pediu retorno/),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
  });
}
