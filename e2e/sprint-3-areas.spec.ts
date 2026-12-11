import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ADMIN = {
  id: "00000000-0000-4000-8000-000000000040",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};

// The Fila do financeiro arrived (S3-14); Usuários still comes later.
const SENTENCE =
  "Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe.";

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: ADMIN } }),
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
}

async function expectNoAccessibilityViolations(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
}

test("shows a Sprint 3 area without WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await mockApi(page);

  await page.goto("/usuarios");

  await expect(
    page.getByRole("heading", { level: 1, name: "Usuários" }),
  ).toBeVisible();
  await expect(page.getByText(SENTENCE)).toBeVisible();
  await expect(
    page.getByText("Chega na Sprint 3").filter({ visible: true }).first(),
  ).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

test("keeps a Sprint 3 area within 390px without WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);

  await page.goto("/usuarios");
  await expect(page.getByText(SENTENCE)).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  await expectNoAccessibilityViolations(page);
});
