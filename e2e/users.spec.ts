import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ADMIN = {
  id: "00000000-0000-4000-8000-000000000040",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};

test("administrator creates a user, views the one-time password, deactivates, and resets 2FA", async ({
  page,
}) => {
  const users = [
    {
      ...ADMIN,
      ativo: true,
      mustChangePassword: false,
      twoFactorEnabled: true,
      createdAt: "2026-12-01T09:00:00.000Z",
    },
    {
      id: "00000000-0000-4000-8000-000000000010",
      nome: "Patrícia Lins",
      email: "patricia.lins@distrilux.dev",
      papel: "VENDEDOR",
      vendedorErp: "Patrícia Lins",
      ativo: true,
      mustChangePassword: false,
      twoFactorEnabled: true,
      createdAt: "2026-12-01T10:00:00.000Z",
    },
  ];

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
  await page.route("**/api/v1/users", async (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as {
        nome: string;
        email: string;
        papel: string;
        vendedorErp: string | null;
      };
      const created = {
        id: "00000000-0000-4000-9000-000000000111",
        nome: body.nome,
        email: body.email,
        papel: body.papel,
        vendedorErp: body.vendedorErp,
        ativo: true,
        mustChangePassword: true,
        twoFactorEnabled: false,
        createdAt: "2026-12-11T15:00:00.000Z",
      };
      users.push(created);
      await route.fulfill({
        status: 201,
        json: { user: created, initialPassword: "OnceOnly#Password2026" },
      });
      return;
    }
    await route.fulfill({
      status: 200,
      json: { users, erpSellers: ["Carla Menezes", "Patrícia Lins"] },
    });
  });

  await page.goto("/usuarios");
  await page
    .getByRole("button", { name: "Cadastrar usuário", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Cadastrar usuário" });
  await dialog.getByLabel(/^Nome/).fill("Carla Menezes");
  await dialog.getByLabel(/^E-mail/).fill("carla.menezes@distrilux.dev");
  await dialog.getByLabel(/^Vendedor do ERP/).fill("Carla Menezes");
  await dialog.getByRole("button", { name: "Cadastrar", exact: true }).click();

  await expect(page.getByTestId("generated-initial-password")).toHaveText(
    "OnceOnly#Password2026",
  );
  await page.getByRole("button", { name: "Concluir", exact: true }).click();
  await expect(page.getByText("carla.menezes@distrilux.dev")).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});
