import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("redirects / to /entrar and renders the Entrar screen without WCAG 2.1 A/AA violations", async ({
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
