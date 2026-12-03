import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ADMIN = {
  id: "00000000-0000-4000-8000-000000000030",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};

const OUTAGE_STATUS = {
  resources: ["customers", "products", "receivables"].map((resource) => ({
    resource,
    lastSuccessAt: "2026-11-30T12:00:00.000Z",
    stale: true,
  })),
  oldestSuccessAt: "2026-11-30T12:00:00.000Z",
  lastRun: {
    startedAt: "2026-11-30T14:45:00.000Z",
    finishedAt: "2026-11-30T14:45:05.000Z",
    result: "failed",
  },
  erpUnavailable: true,
};

const RUNS = {
  runs: [
    {
      id: "run-2",
      startedAt: "2026-11-30T14:45:00.000Z",
      finishedAt: "2026-11-30T14:45:05.000Z",
      result: "failed",
      resources: ["customers", "products", "receivables"].map((resource) => ({
        resource,
        mode: "incremental",
        ok: false,
        read: 0,
        changed: 0,
        rejected: 0,
        errorKind: "unavailable",
      })),
    },
  ],
};

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: ADMIN } }),
  );
  await page.route("**/api/v1/erp-sync/status", (route) =>
    route.fulfill({ status: 200, json: OUTAGE_STATUS }),
  );
  await page.route("**/api/v1/erp-sync/runs", (route) =>
    route.fulfill({ status: 200, json: RUNS }),
  );
}

test("shows the ERP outage and today's runs to the administrator without WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await mockApi(page);

  await page.goto("/sync");

  await expect(
    page.getByRole("heading", { level: 1, name: "Sincronização com o ERP" }),
  ).toBeVisible();
  // The shell renders the indicator twice (mobile header and desktop top bar);
  // only the one for the current viewport is visible.
  await expect(
    page
      .getByText("ERP fora do ar · dados das 09:00")
      .filter({ visible: true }),
  ).toHaveCount(1);
  await expect(
    page.getByText(/O ERP está fora do ar\. Você está vendo os últimos dados/),
  ).toBeVisible();
  const list = page.getByRole("list", { name: "Sincronizações de hoje" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText("Falhou");
  await expect(list).toContainText("ERP fora do ar");

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});

test("keeps the Synchronization screen within 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);

  await page.goto("/sync");
  await expect(
    page.getByRole("list", { name: "Sincronizações de hoje" }),
  ).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
