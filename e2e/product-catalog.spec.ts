import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Fictional data only; the seven categories of the PRD.
const SELLER = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR",
  vendedorErp: "Patrícia Lins",
};

const DRAFT = {
  id: 1,
  status: "RASCUNHO",
  customer: { code: "C0004", legalName: "Distribuidora Casa Forte EIRELI" },
  items: [],
  itemCount: 0,
  maxItems: 50,
  totalCents: 0,
  credit: {
    availableCents: 22_257_568,
    availableAfterCents: 22_257_568,
    exceedsByCents: 0,
    canOrder: true,
    orderBlock: null,
  },
  savedAt: "2026-12-05T13:15:00.000Z",
  conversion: null,
  erpNumber: null,
  message: null,
  creditCheck: null,
};

const CATEGORIES = [
  { name: "Cabos", products: 14 },
  { name: "Conduítes", products: 6 },
  { name: "Disjuntores", products: 10 },
  { name: "Ferramentas", products: 5 },
  { name: "Iluminação", products: 9 },
  { name: "Quadros", products: 4 },
  { name: "Tomadas e interruptores", products: 12 },
];

function catalogPage(url: URL) {
  const page = Number(url.searchParams.get("page") ?? "1");
  const total = url.searchParams.get("category") === "Cabos" ? 14 : 60;
  const count = Math.max(0, Math.min(20, total - (page - 1) * 20));
  return {
    products: Array.from({ length: count }, (_, index) => {
      const n = (page - 1) * 20 + index;
      return {
        code: `P${String(n).padStart(5, "0")}`,
        description: `Produto fictício de catálogo com descrição longa ${String(n)}`,
        unit: n % 3 === 0 ? "RL" : "UN",
        listPriceCents: 1_000 + n * 37,
        metersPerRoll: n % 3 === 0 ? 100 : null,
      };
    }),
    total,
    page,
    pageSize: 20,
  };
}

async function mockApi(page: Page) {
  await page.route("**/api/v1/auth/me", (route) =>
    route.fulfill({ status: 200, json: { user: SELLER } }),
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
  await page.route("**/api/v1/orders", (route) =>
    route.fulfill({ status: 200, json: DRAFT }),
  );
  await page.route("**/api/v1/products?*", (route) =>
    route.fulfill({
      status: 200,
      json: catalogPage(new URL(route.request().url())),
    }),
  );
  // Registered last, so it answers before the products glob.
  await page.route("**/api/v1/products/categories", (route) =>
    route.fulfill({ status: 200, json: { categories: CATEGORIES } }),
  );
}

for (const viewport of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`browses the catalog by keyboard at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await mockApi(page);

    await page.goto("/pedidos/novo?cliente=C0004");
    await page.getByRole("button", { name: "Ver catálogo" }).press("Enter");
    await expect(
      page.getByRole("list", { name: "Produtos do catálogo" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Todas (60)" }),
    ).toBeVisible();
    await expect(page.getByText("Página 1 de 3")).toBeVisible();

    await page.getByRole("button", { name: "Cabos (14)" }).press("Enter");
    await expect(
      page.getByRole("button", { name: "Cabos (14)" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Todas (60)" }).press("Enter");
    await page.getByRole("button", { name: "Próxima" }).press("Enter");
    await expect(page.getByText("Página 2 de 3")).toBeVisible();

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
  });
}
