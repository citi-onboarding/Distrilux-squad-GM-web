import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Fictional data only (usability prototype).
const MANAGER = {
  id: "00000000-0000-4000-8000-000000000020",
  nome: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.dev",
  papel: "GERENTE",
  vendedorErp: null,
};

const LISTED = {
  id: 1033,
  status: "ERRO_ENVIO",
  customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
  sellerName: "Patrícia Lins",
  createdAt: "2026-12-07T13:00:00.000Z",
  statusChangedAt: "2026-12-07T13:05:00.000Z",
  erpNumber: null,
  itemCount: 1,
  totalCents: 119_600,
};

const MESSAGE =
  "O ERP não confirmou o pedido. Tente de novo: reenviar não cria pedido em dobro.";

const ORDER = {
  id: 1033,
  status: "ERRO_ENVIO",
  customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
  items: [
    {
      productCode: "P00002",
      description: "Cabo flexível 2,5mm² 750V",
      unit: "RL",
      unitPriceCents: 29_900,
      quantity: 4,
      subtotalCents: 119_600,
      metersPerRoll: 100,
      active: true,
    },
  ],
  itemCount: 1,
  maxItems: 50,
  totalCents: 119_600,
  credit: {
    availableCents: 5_029_952,
    availableAfterCents: 4_910_352,
    exceedsByCents: 0,
    canOrder: true,
    orderBlock: null,
  },
  savedAt: "2026-12-07T13:05:00.000Z",
  conversion: null,
  erpNumber: null,
  message: MESSAGE,
  creditCheck: null,
};

const HISTORY = [
  {
    fromStatus: null,
    toStatus: "RASCUNHO",
    at: "2026-12-07T13:00:00.000Z",
    by: "Patrícia Lins",
    message: null,
  },
  {
    fromStatus: "RASCUNHO",
    toStatus: "ENVIANDO",
    at: "2026-12-07T13:04:00.000Z",
    by: "Patrícia Lins",
    message: null,
  },
  {
    fromStatus: "ENVIANDO",
    toStatus: "ERRO_ENVIO",
    at: "2026-12-07T13:05:00.000Z",
    by: "Patrícia Lins",
    message: MESSAGE,
  },
];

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
          lastSuccessAt: "2026-11-30T14:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-11-30T14:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/orders?**", (route) =>
    route.fulfill({
      status: 200,
      json: { orders: [LISTED], total: 1, page: 1, pageSize: 20 },
    }),
  );
  await page.route("**/api/v1/orders/1033", (route) =>
    route.fulfill({ status: 200, json: ORDER }),
  );
  await page.route("**/api/v1/orders/1033/history", (route) =>
    route.fulfill({ status: 200, json: { history: HISTORY } }),
  );
}

async function expectAccessibleWithoutOverflow(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`shows the order list at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await mockApi(page);

    await page.goto("/pedidos");
    await expect(
      page.getByRole("heading", { level: 1, name: "Pedidos" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "#1033" })).toBeVisible();

    await expectAccessibleWithoutOverflow(page);
  });

  test(`shows an order with its history at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await mockApi(page);

    await page.goto("/pedidos/1033");
    await expect(
      page.getByRole("heading", { level: 1, name: "Pedido #1033" }),
    ).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Histórico de status" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Tentar de novo" }),
    ).toBeVisible();

    await expectAccessibleWithoutOverflow(page);
  });
}
