import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const FINANCE = {
  id: "00000000-0000-4000-8000-000000000030",
  nome: "Sérgio Barros",
  email: "sergio.barros@distrilux.dev",
  papel: "FINANCEIRO",
  vendedorErp: null,
};

// Fictional customers and sellers only.
const WEEK = {
  currentWeek: {
    from: "2026-12-07",
    to: "2026-12-09",
    invoicedCents: 1_785_871,
  },
  previousWeek: {
    from: "2026-11-30",
    to: "2026-12-02",
    invoicedCents: 2_281_968,
  },
  bySeller: [
    {
      sellerName: "Vendedora Fictícia A",
      currentCents: 912_000,
      previousCents: 1_002_000,
    },
    {
      sellerName: "Vendedor Fictício B com um nome bem comprido",
      currentCents: 873_871,
      previousCents: 1_279_968,
    },
    { sellerName: null, currentCents: 0, previousCents: 0 },
  ],
  byState: [
    { state: "PE", currentCents: 1_100_000, previousCents: 1_500_000 },
    { state: "PB", currentCents: 685_871, previousCents: 781_968 },
  ],
  overdueCustomers: 2,
  dataAsOf: "2026-12-09T13:00:00.000Z",
};

const OVERDUE = {
  customers: [
    {
      code: "C9001",
      legalName:
        "Cliente Fictício de Materiais Elétricos com Razão Social Longa Ltda",
      sellerName: "Vendedora Fictícia A",
      state: "PE",
      overdueCents: 86_358_486,
      overdueReceivables: 12,
      oldestDueOn: "2026-01-02",
      daysOverdue: 341,
    },
    {
      code: "C9050",
      legalName: null,
      sellerName: null,
      state: null,
      overdueCents: 20_000,
      overdueReceivables: 1,
      oldestDueOn: "2026-12-08",
      daysOverdue: 1,
    },
  ],
  totalOverdueCents: 86_378_486,
  sellers: [
    "Vendedor Fictício B com um nome bem comprido",
    "Vendedora Fictícia A",
  ],
  dataAsOf: "2026-12-09T13:00:00.000Z",
};

// 24 fictional months: history up to September 2026, both in October, ERP after.
const MONTHLY = {
  months: Array.from({ length: 24 }, (_, index) => {
    const year = 2025 + Math.floor(index / 12);
    const month = `${String(year)}-${String((index % 12) + 1).padStart(2, "0")}`;
    const amount = 120_000_000 + index * 3_500_000;
    const historyCents = month <= "2026-10" ? amount : 0;
    const erpCents = month >= "2026-10" ? amount : 0;
    return {
      month,
      historyCents,
      erpCents,
      totalCents: historyCents + erpCents,
      partial: month === "2026-12",
    };
  }),
  dataAsOf: "2026-12-09T13:00:00.000Z",
};

async function mockApi(page: Page) {
  await page.clock.setFixedTime(new Date("2026-12-09T15:00:00.000Z"));
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: FINANCE } }),
  );
  await page.route("**/api/v1/erp-sync/status", (route) =>
    route.fulfill({
      status: 200,
      json: {
        resources: ["customers", "products", "receivables"].map((resource) => ({
          resource,
          lastSuccessAt: "2026-12-09T14:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-12-09T14:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/indicators/week**", (route) =>
    route.fulfill({ status: 200, json: WEEK }),
  );
  await page.route("**/api/v1/indicators/overdue**", (route) =>
    route.fulfill({ status: 200, json: OVERDUE }),
  );
  await page.route("**/api/v1/indicators/monthly**", (route) =>
    route.fulfill({ status: 200, json: MONTHLY }),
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
  test(`shows the three tabs of the commercial panel at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page);

    await page.goto("/painel");
    await expect(page.getByText("Semana de 07/12 a 09/12/2026")).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Por vendedor" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page.getByRole("tab", { name: "Clientes em atraso" }).click();
    await expect(
      page.getByText("2 clientes com títulos vencidos"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Cliente Fictício de Materiais/ }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page.getByRole("tab", { name: "Evolução mensal" }).click();
    await expect(
      page.getByRole("img", { name: "Gráfico do faturamento por mês" }),
    ).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Faturamento por mês" }),
    ).toBeVisible();
    await expect(page.getByText("dez/2026 (parcial)")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
  });
}
