import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Fictional data only.
const SELLER = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR",
  vendedorErp: "Patrícia Lins",
};

const DRAFT = {
  id: 1,
  status: "RASCUNHO",
  customer: { code: "C0004", legalName: "Distribuidora Casa Forte EIRELI" },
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
    {
      productCode: "P00047",
      description: "Tomada 2P+T 10A branca",
      unit: "UN",
      unitPriceCents: 1_290,
      quantity: 15,
      subtotalCents: 19_350,
      metersPerRoll: null,
      active: true,
    },
  ],
  itemCount: 2,
  maxItems: 50,
  totalCents: 138_950,
  credit: {
    availableCents: 22_257_568,
    availableAfterCents: 22_118_618,
    exceedsByCents: 0,
    canOrder: true,
    orderBlock: null,
  },
  savedAt: "2026-12-05T13:15:00.000Z",
  conversion: null,
  erpNumber: null,
  message: null,
  creditCheck: null,
};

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
          lastSuccessAt: "2026-11-30T14:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-11-30T14:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/orders", (route) =>
    route.fulfill({ status: 200, json: DRAFT }),
  );
  await page.route("**/api/v1/products?*", (route) =>
    route.fulfill({
      status: 200,
      json: {
        products: [
          {
            code: "P00002",
            description: "Cabo flexível 2,5mm² 750V",
            unit: "RL",
            listPriceCents: 29_900,
            metersPerRoll: 100,
          },
          {
            code: "P00003",
            description: "Cabo flexível 4mm² 750V",
            unit: "RL",
            listPriceCents: 46_900,
            metersPerRoll: 100,
          },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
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

for (const viewport of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`builds an order at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await mockApi(page);

    await page.goto("/pedidos/novo?cliente=C0004");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Novo pedido · Distribuidora Casa Forte EIRELI",
      }),
    ).toBeVisible();
    await page.getByRole("searchbox", { name: "Buscar produto" }).fill("cabo");
    await expect(
      page.getByRole("list", { name: "Produtos encontrados" }),
    ).toBeVisible();

    await expectNoAccessibilityViolations(page);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
}

for (const width of [1100, 1280]) {
  test(`keeps the order columns apart at ${String(width)}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);

    await page.goto("/pedidos/novo?cliente=C0004");
    const items = page.getByRole("region", { name: "Itens do pedido (2/50)" });
    const adding = page.getByRole("region", { name: "Adicionar produto" });
    const summary = page.getByRole("region", { name: "Resumo do pedido" });
    await expect(items).toBeVisible();

    const right = await summary.boundingBox();
    expect(right).not.toBeNull();
    for (const card of [items, adding]) {
      const left = await card.boundingBox();
      expect(left).not.toBeNull();
      // The items table scrolls inside its card instead of running under the summary.
      expect((left?.x ?? 0) + (left?.width ?? 0)).toBeLessThanOrEqual(
        (right?.x ?? 0) + 1,
      );
    }
  });
}
