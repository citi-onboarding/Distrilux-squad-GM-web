import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Fictional data only (sprint plan, screens 5 and 6).
const SELLER = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR",
  vendedorErp: "Patrícia Lins",
};

function order(breakers: number, fields: Record<string, unknown>) {
  return {
    id: 1,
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
      {
        productCode: "P00070",
        description: "Disjuntor 225A",
        unit: "UN",
        unitPriceCents: 139_320,
        quantity: breakers,
        subtotalCents: 139_320 * breakers,
        metersPerRoll: null,
        active: true,
      },
    ],
    itemCount: 2,
    maxItems: 50,
    totalCents: 119_600 + 139_320 * breakers,
    savedAt: "2026-12-05T13:15:00.000Z",
    conversion: null,
    erpNumber: null,
    creditCheck: null,
    ...fields,
  };
}

const VIEWS = {
  blocked: order(36, {
    status: "BLOQUEADO_CREDITO",
    message: "Pedido bloqueado por crédito: o total passa do disponível.",
    credit: {
      availableCents: 5_029_952,
      availableAfterCents: -105_168,
      exceedsByCents: 105_168,
      canOrder: true,
      orderBlock: null,
    },
    creditCheck: {
      limitCents: 5_300_000,
      openCents: 270_048,
      overdueCents: 0,
      availableCents: 5_029_952,
      totalCents: 5_135_120,
      exceedsByCents: 105_168,
    },
  }),
  sent: order(35, {
    status: "ENVIADO",
    erpNumber: 70_001,
    message: "Pedido enviado ao ERP com o número 70001.",
    credit: {
      availableCents: 5_029_952,
      availableAfterCents: 34_152,
      exceedsByCents: 0,
      canOrder: true,
      orderBlock: null,
    },
  }),
};

async function mockApi(page: Page, answer: object) {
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
    route.fulfill({ status: 200, json: answer }),
  );
}

for (const [view, status] of [
  ["blocked", "Bloqueado por crédito"],
  ["sent", "Enviado ao ERP"],
] as const) {
  for (const viewport of [
    { name: "desktop", width: 1280, height: 800 },
    { name: "390px", width: 390, height: 844 },
  ]) {
    test(`shows a ${view} order at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await mockApi(page, VIEWS[view]);

      await page.goto("/pedidos/novo?cliente=C0003");
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "Pedido #1 · Elétrica Juazeiro Ltda",
        }),
      ).toBeVisible();
      await expect(page.getByText(status, { exact: true })).toBeVisible();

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
    });
  }
}
