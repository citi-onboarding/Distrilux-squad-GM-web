import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ADMIN = {
  id: "00000000-0000-4000-8000-000000000040",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: ADMIN } }),
  );
  await page.route("**/api/v1/users", (route) =>
    route.fulfill({
      status: 200,
      json: {
        users: [
          {
            ...ADMIN,
            ativo: true,
            mustChangePassword: false,
            twoFactorEnabled: true,
            createdAt: "2026-12-01T09:00:00.000Z",
          },
        ],
        erpSellers: ["Carla Menezes"],
      },
    }),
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

test("renders /usuarios with its real screen and no WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await mockApi(page);

  await page.goto("/usuarios");

  await expect(
    page.getByRole("heading", { level: 1, name: "Usuários" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cadastrar usuário", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Chega na Sprint 3")).toHaveCount(0);
  await expectNoAccessibilityViolations(page);
});

test("keeps /usuarios within 390px without WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);

  await page.goto("/usuarios");
  await expect(
    page.getByRole("heading", { level: 1, name: "Usuários" }),
  ).toBeVisible();

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  await expectNoAccessibilityViolations(page);
});
