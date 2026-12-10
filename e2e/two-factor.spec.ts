import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const USER = {
  id: "00000000-0000-4000-8000-000000000030",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};
const SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const RECOVERY_CODES = [
  "AB2CD-EF3GH",
  "IJ4KL-MN5OP",
  "QR6ST-UV7WX",
  "YZ2AB-CD3EF",
  "GH4IJ-KL5MN",
  "OP6QR-ST7UV",
  "WX2YZ-AB3CD",
  "EF4GH-IJ5KL",
  "MN6OP-QR7ST",
  "UV2WX-YZ3AB",
];

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390px", width: 390, height: 844 },
];

function json(body: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  };
}

/** A fake API: the password answers a challenge for the given next step. */
async function fakeSignIn(page: Page, next: "enroll" | "verify") {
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
  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill(
      json({
        challenge: "e2e-challenge",
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        next,
      }),
    ),
  );
  await page.route("**/api/v1/auth/2fa/setup", (route) =>
    route.fulfill(
      json({
        otpauthUri: `otpauth://totp/DistriLux:${encodeURIComponent(USER.email)}?secret=${SECRET}&issuer=DistriLux`,
        secret: SECRET,
      }),
    ),
  );
  await page.route("**/api/v1/auth/2fa/confirm", (route) =>
    route.fulfill(json({ user: USER, recoveryCodes: RECOVERY_CODES })),
  );
}

async function typePassword(page: Page) {
  await page.goto("/entrar");
  await page.getByRole("textbox", { name: /e-mail/i }).fill(USER.email);
  await page.getByLabel(/^senha/i).fill("DistriluxDev#2026");
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function expectAccessibleWithinViewport(page: Page) {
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
}

for (const viewport of VIEWPORTS) {
  test.describe(`second-factor screens at ${viewport.name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
    });

    test("Digite o código has no WCAG 2.1 A/AA violation", async ({ page }) => {
      await fakeSignIn(page, "verify");
      await typePassword(page);

      await expect(
        page.getByRole("heading", { level: 2, name: "Digite o código" }),
      ).toBeFocused();
      await expectAccessibleWithinViewport(page);
    });

    test("Cadastre o app autenticador has no WCAG 2.1 A/AA violation", async ({
      page,
    }) => {
      await fakeSignIn(page, "enroll");
      await typePassword(page);

      await expect(
        page.getByRole("img", {
          name: "QR code para cadastrar o DistriLux no app autenticador",
        }),
      ).toBeVisible();
      await expect(
        page.getByText("JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP"),
      ).toBeVisible();
      await expectAccessibleWithinViewport(page);
    });

    test("Guarde seus códigos de recuperação has no WCAG 2.1 A/AA violation", async ({
      page,
    }) => {
      await fakeSignIn(page, "enroll");
      await typePassword(page);
      await page
        .getByRole("textbox", { name: /código de 6 dígitos/i })
        .fill("482917");
      await page.getByRole("button", { name: "Ativar e entrar" }).click();

      await expect(
        page.getByRole("list", { name: "Códigos de recuperação" }),
      ).toBeVisible();
      await expectAccessibleWithinViewport(page);
    });
  });
}
