import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Fictional data only.
const MANAGER = {
  id: "00000000-0000-4000-8000-000000000020",
  nome: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.dev",
  papel: "GERENTE",
  vendedorErp: null,
};

const CUSTOMERS = [
  {
    code: "C0001",
    legalName: "Atacado Boa Vista Ltda",
    cnpj: "12345678000190",
    city: "Recife",
    state: "PE",
    sellerName: "Patrícia Lins",
    status: "ATIVO",
    availableCents: 3430000,
  },
  {
    code: "C0003",
    legalName: "Mercadinho Sol Nascente Ltda",
    cnpj: "98765432000110",
    city: "Olinda",
    state: "PE",
    sellerName: "Patrícia Lins",
    status: "BLOQUEADO",
    availableCents: null,
  },
];

const BLOCKED_PROFILE = {
  code: "C0003",
  legalName: "Mercadinho Sol Nascente Ltda",
  cnpj: "98765432000110",
  city: "Olinda",
  state: "PE",
  segment: "Supermercado",
  sellerName: "Patrícia Lins",
  status: "BLOQUEADO",
  credit: {
    limitCents: 5000000,
    openCents: 1250000,
    overdueCents: 320000,
    availableCents: 3430000,
    canOrder: false,
    orderBlock: {
      reason: "customer-blocked",
      message:
        "Cliente bloqueado no ERP. Novos pedidos ficam indisponíveis até o financeiro liberar o cadastro.",
    },
  },
  overdueReceivables: [
    {
      number: 48211,
      installment: "2/3",
      dueOn: "2026-11-20",
      daysOverdue: 14,
      amountCents: 320000,
    },
  ],
  portalOrders: [],
  dataAsOf: "2026-12-04T21:49:00.000Z",
};

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: MANAGER } }),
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
  await page.route("**/api/v1/customers?*", (route) =>
    route.fulfill({
      status: 200,
      json: { customers: CUSTOMERS, total: 2, page: 1, pageSize: 50 },
    }),
  );
  await page.route("**/api/v1/customers/C0003", (route) =>
    route.fulfill({ status: 200, json: BLOCKED_PROFILE }),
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
  { name: "desktop", width: 1280, height: 800 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`searches customers and opens a profile at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await mockApi(page);

    await page.goto("/clientes?busca=mercadinho");
    const card = page
      .getByRole("list", { name: "Clientes encontrados" })
      .getByRole("link", { name: /C0003/ });
    await expect(card).toBeVisible();
    // Cards are links without the default underline.
    expect(
      await card.evaluate((el) => getComputedStyle(el).textDecorationLine),
    ).toBe("none");
    await expectNoAccessibilityViolations(page);
    await expectNoHorizontalOverflow(page);

    await card.click();
    const sheet = page.getByRole("dialog", {
      name: "Mercadinho Sol Nascente Ltda",
    });
    await expect(page).toHaveURL(/\/clientes\/C0003$/);
    await expect(
      sheet.getByRole("heading", {
        level: 1,
        name: "Mercadinho Sol Nascente Ltda",
      }),
    ).toBeVisible();
    await expect(
      sheet.getByRole("button", { name: "Novo pedido" }),
    ).toBeDisabled();
    await expect(
      sheet.getByRole("meter", { name: "Limite usado" }),
    ).toBeVisible();
    // The sheet and its backdrop are opaque: no blur over the cards (ADR-0002).
    expect(
      await page
        .locator("[data-sheet-backdrop]")
        .evaluate((el) => getComputedStyle(el).backdropFilter),
    ).toBe("none");
    await expectNoAccessibilityViolations(page);
    await expectNoHorizontalOverflow(page);

    // The sheet is too narrow for two columns: the cards stack inside it.
    const identification = await sheet
      .getByRole("region", { name: "Identificação" })
      .boundingBox();
    const credit = await sheet
      .getByRole("region", { name: "Limite disponível" })
      .boundingBox();
    expect(credit?.y ?? 0).toBeGreaterThanOrEqual(
      (identification?.y ?? 0) + (identification?.height ?? 0),
    );

    // Nothing covers the close button (a click fails on a covered target).
    await sheet.getByRole("button", { name: "Fechar ficha" }).click();
    await expect(sheet).toBeHidden();
    await card.click();
    await expect(sheet).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\/clientes\?busca=mercadinho$/);
    await expect(card).toBeFocused();

    await card.click();
    await expect(sheet).toBeVisible();
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\/clientes\?busca=mercadinho$/);
  });
}

for (const width of [1100, 1280]) {
  test(`keeps the profile columns apart at ${String(width)}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);

    await page.goto("/clientes/C0003");
    const receivables = page.getByRole("region", { name: "Títulos vencidos" });
    const credit = page.getByRole("region", { name: "Limite disponível" });
    await expect(receivables).toBeVisible();

    const left = await receivables.boundingBox();
    const right = await credit.boundingBox();
    expect(left).not.toBeNull();
    expect(right).not.toBeNull();
    // The overdue table scrolls inside its card instead of running under the credit box.
    expect((left?.x ?? 0) + (left?.width ?? 0)).toBeLessThanOrEqual(
      (right?.x ?? 0) + 1,
    );
  });
}

test("refreshes a customer profile from the ERP and preserves the old timestamp on failure without WCAG violations", async ({
  page,
}) => {
  await mockApi(page);
  let attempt = 0;
  await page.route("**/api/v1/customers/C0003/refresh", (route) => {
    attempt += 1;
    if (attempt === 1) {
      return route.fulfill({
        status: 200,
        json: {
          ...BLOCKED_PROFILE,
          dataAsOf: "2026-12-11T14:20:00.000Z",
        },
      });
    }
    if (attempt === 2) {
      return route.fulfill({
        status: 429,
        contentType: "application/problem+json",
        json: {
          type: "https://distrilux.dev/problems/erp-rate-limited",
          status: 429,
          title: "Too Many Requests",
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

  await page.goto("/clientes/C0003");
  await page.getByRole("button", { name: "Atualizar do ERP" }).click();
  await expect(
    page.getByText("Dados de 11/12/2026 11:20", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Atualizar do ERP" }).click();
  await expect(
    page.getByText(
      "O ERP atingiu o limite de uso. Não foi possível atualizar agora. Mostrando dados de 11/12/2026 11:20.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Dados de 11/12/2026 11:20", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Atualizar do ERP" }).click();
  await expect(
    page.getByText(
      "Não foi possível atualizar agora. Mostrando dados de 11/12/2026 11:20.",
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Dados de 11/12/2026 11:20", { exact: true }),
  ).toBeVisible();

  await expectNoAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
});
