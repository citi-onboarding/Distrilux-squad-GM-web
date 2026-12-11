import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ADMIN = {
  id: "00000000-0000-4000-8000-000000000040",
  nome: "Administrador Fictício",
  email: "admin@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};

// The counts of the real load; fictional rows only.
const REPORT = {
  run: {
    startedAt: "2026-12-09T10:00:00.000Z",
    finishedAt: "2026-12-09T10:02:30.000Z",
    result: "success",
    files: [
      {
        file: "customers",
        fileName: "Clientes - Comercial.xlsx",
        read: 139,
        loaded: 120,
        corrected: 126,
        discarded: 16,
        pending: 3,
        problems: [
          { rule: "seller-alias", kind: "corrected", rows: 126 },
          { rule: "customer-cnpj", kind: "corrected", rows: 79 },
          { rule: "customer-duplicate", kind: "discarded", rows: 6 },
          { rule: "customer-without-code", kind: "pending", rows: 3 },
        ],
        pendingRows: [
          {
            rowNumber: 128,
            original: [
              { column: "CNPJ", value: null },
              { column: "Código", value: null },
              {
                column: "Razão Social",
                value:
                  "Construtora Fictícia com uma Razão Social Bem Comprida Ltda",
              },
              { column: "Vendedor", value: "Vendedora Fictícia A" },
            ],
            reasons: [
              {
                rule: "customer-without-code",
                reason: "The row has no ERP customer code.",
              },
            ],
          },
        ],
      },
      {
        file: "orders",
        fileName: "Pedidos 2025-2026 - Comercial.xlsx",
        read: 15_359,
        loaded: 15_329,
        corrected: 15_354,
        discarded: 30,
        pending: 0,
        problems: [
          { rule: "seller-alias", kind: "corrected", rows: 15_354 },
          { rule: "duplicate-item", kind: "discarded", rows: 30 },
        ],
        pendingRows: [],
      },
      {
        file: "receivables",
        fileName: "titulos.csv",
        read: 8_313,
        loaded: 7_964,
        corrected: 2_007,
        discarded: 343,
        pending: 6,
        problems: [
          { rule: "receivable-in-erp", kind: "discarded", rows: 296 },
          { rule: "receivable-erp-reconciliation", kind: "pending", rows: 6 },
        ],
        pendingRows: [
          {
            rowNumber: 7,
            original: [
              { column: "numero", value: "899104" },
              { column: "valor", value: null },
            ],
            reasons: [
              {
                rule: "receivable-erp-reconciliation",
                reason: "The title waits for reconciliation (RN-09).",
              },
            ],
          },
        ],
      },
    ],
  },
};

async function mockApi(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-11T15:00:00.000Z"));
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: ADMIN } }),
  );
  await page.route("**/api/v1/erp-sync/status", (route) =>
    route.fulfill({
      status: 200,
      json: {
        resources: ["customers", "products", "receivables"].map((resource) => ({
          resource,
          lastSuccessAt: "2026-12-11T14:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-12-11T14:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/historical-load/runs/latest", (route) =>
    route.fulfill({ status: 200, json: REPORT }),
  );
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`shows the historical load report at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page);

    await page.goto("/carga");
    await expect(
      page.getByText("Última carga em 09/12/2026 às 07:00"),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Pedidos 2025-2026 - Comercial.xlsx" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Linha 128: Cliente sem código do ERP" })
      .click();
    await expect(page.getByText("Linha original")).toBeVisible();
    await expect(
      page.getByText(
        "Construtora Fictícia com uma Razão Social Bem Comprida Ltda",
      ),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
  });
}
