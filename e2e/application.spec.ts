import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("shows the landing page at /, leads to the Entrar screen, and has no WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/problem+json",
      body: JSON.stringify({
        status: 401,
        title: "Unauthorized",
        detail: "Sessão ausente ou inválida.",
        message: "Sessão ausente ou inválida.",
      }),
    }),
  );

  await page.goto("/");

  // add-portal-landing-page: a signed-out visitor sees the landing page.
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Pedidos, crédito e carteira no mesmo lugar.",
    }),
  ).toBeVisible();
  const landing = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(landing.violations).toEqual([]);

  await page.getByRole("link", { name: "Entrar no portal" }).last().click();

  await expect(page).toHaveURL(/\/entrar$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /portal distrilux/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Entrar" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: /e-mail/i })).toBeVisible();
  await expect(page.getByLabel(/^senha/i)).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("renders /entrar, authenticated portal shell, and 404 at 390px without horizontal overflow or WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/problem+json",
      body: JSON.stringify({
        status: 401,
        title: "Unauthorized",
        detail: "Sessão ausente ou inválida.",
        message: "Sessão ausente ou inválida.",
      }),
    }),
  );

  await page.goto("/entrar");
  await expect(
    page.getByRole("heading", { level: 2, name: "Entrar" }),
  ).toBeVisible();

  const loginOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(loginOverflow).toBe(false);

  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "00000000-0000-4000-8000-000000000010",
          nome: "Patrícia Lins",
          email: "patricia.lins@distrilux.dev",
          papel: "VENDEDOR",
          vendedorErp: "Patrícia Lins",
        },
      }),
    }),
  );

  await page.route("**/api/v1/customers?*", (route) =>
    route.fulfill({
      status: 200,
      json: { customers: [], total: 0, page: 1, pageSize: 50 },
    }),
  );

  await page.goto("/clientes");
  await expect(
    page.getByRole("heading", { level: 1, name: "Clientes" }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Navegação do portal" }),
  ).toBeVisible();

  const portalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(portalOverflow).toBe(false);

  const portalAccessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(portalAccessibility.violations).toEqual([]);

  await page.goto("/rota-inexistente");
  await expect(
    page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
  ).toBeVisible();

  const notFoundOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(notFoundOverflow).toBe(false);
});

test("serves the not-found route through the SPA fallback", async ({
  page,
}) => {
  await page.goto("/missing-route");

  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
});

test("reports static asset health", async ({ request }) => {
  const response = await request.get("/health.json");

  expect(response.ok()).toBe(true);
  await expect(response.json()).resolves.toEqual({
    status: "ok",
    scope: "static-assets",
  });
});
