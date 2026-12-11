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
  await page.route("**/api/v1/erp-sync/runs", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ status: 200, json: RUNS });
    }
    return route.fallback();
  });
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

test("triggers manual sync with success, cooldown 429, and outage 503 without WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await mockApi(page);
  let attempt = 0;
  const freshRun = {
    id: "run-3",
    startedAt: "2026-11-30T15:14:55.000Z",
    finishedAt: "2026-11-30T15:15:00.000Z",
    result: "success",
    resources: ["customers", "products", "receivables"].map((resource) => ({
      resource,
      mode: "incremental",
      ok: true,
      read: 4,
      changed: 1,
      rejected: 0,
      errorKind: null,
    })),
  };
  await page.route("**/api/v1/erp-sync/runs", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    attempt += 1;
    if (attempt === 1) {
      return route.fulfill({
        status: 200,
        json: {
          run: freshRun,
          status: {
            resources: ["customers", "products", "receivables"].map(
              (resource) => ({
                resource,
                lastSuccessAt: "2026-11-30T15:15:00.000Z",
                stale: false,
              }),
            ),
            oldestSuccessAt: "2026-11-30T15:15:00.000Z",
            lastRun: {
              startedAt: freshRun.startedAt,
              finishedAt: freshRun.finishedAt,
              result: "success",
            },
            erpUnavailable: false,
          },
        },
      });
    }
    if (attempt === 2) {
      return route.fulfill({
        status: 429,
        contentType: "application/problem+json",
        json: {
          type: "https://distrilux.dev/problems/erp-sync-cooldown",
          status: 429,
          title: "Too Many Requests",
          detail:
            "Uma sincronização manual foi iniciada há menos de 5 minutos. Tente novamente às 12:19.",
          retryAfterAt: "2026-11-30T15:19:55.000Z",
        },
      });
    }
    return route.fulfill({
      status: 503,
      contentType: "application/problem+json",
      json: {
        type: "https://distrilux.dev/problems/erp-unavailable",
        status: 503,
        title: "Service Unavailable",
      },
    });
  });

  await page.goto("/sync");
  await page.getByRole("button", { name: "Sincronizar agora" }).click();
  await expect(
    page.getByText("Sincronização concluída. Dados atualizados às 12:15."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sincronizar agora" }).click();
  await expect(page.getByText(/Tente novamente às 12:19\./)).toBeVisible();

  await page.getByRole("button", { name: "Sincronizar agora" }).click();
  await expect(
    page.getByText(
      "Não foi possível atualizar agora. Mantendo dados das 12:15.",
    ),
  ).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});
