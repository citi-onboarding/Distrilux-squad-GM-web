import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Visual v2 identity and animation performance (adopt-visual-identity-v2).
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
    code: "C0002",
    legalName: "Elétrica Capibaribe Ltda",
    cnpj: "23456789000101",
    city: "Olinda",
    state: "PE",
    sellerName: "Patrícia Lins",
    status: "ATIVO",
    availableCents: 1250000,
  },
  {
    code: "C0003",
    legalName: "Mercadinho Sol Nascente Ltda",
    cnpj: "34567890000112",
    city: "Jaboatão dos Guararapes",
    state: "PE",
    sellerName: "Patrícia Lins",
    status: "BLOQUEADO",
    availableCents: 0,
  },
];

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "390px", width: 390, height: 844 },
] as const;

const SCREENS = [
  {
    name: "sign-in",
    path: "/entrar",
    signedIn: false,
    brandSubtitle: "Distribuidora de materiais elétricos",
  },
  {
    name: "Clientes",
    path: "/clientes",
    signedIn: true,
    brandSubtitle: "Portal de Pedidos",
  },
] as const;

async function mockApi(page: Page, signedIn: boolean) {
  await page.route("**/api/v1/auth/me", (route) =>
    signedIn
      ? route.fulfill({ status: 200, json: { user: MANAGER } })
      : route.fulfill({
          status: 401,
          contentType: "application/problem+json",
          json: {
            status: 401,
            title: "Unauthorized",
            detail: "Sessão ausente ou inválida.",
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
  await page.route("**/api/v1/customers?*", (route) =>
    route.fulfill({
      status: 200,
      json: { customers: CUSTOMERS, total: 3, page: 1, pageSize: 50 },
    }),
  );
}

async function openScreen(page: Page, screen: (typeof SCREENS)[number]) {
  await mockApi(page, screen.signedIn);
  await page.goto(screen.path);
  await expect(
    screen.signedIn
      ? page.getByRole("heading", { level: 1, name: "Clientes" })
      : page.getByRole("heading", { level: 2, name: "Entrar" }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function runningInfiniteAnimations(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getTiming().iterations === Infinity,
        ).length,
  );
}

async function runningAnimations(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((animation) => animation.playState === "running").length,
  );
}

async function visibleBlurredSurfaces(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLElement>("body *")].filter(
        (element) => {
          const style = getComputedStyle(element);
          const blur =
            style.backdropFilter ||
            style.getPropertyValue("-webkit-backdrop-filter");
          const box = element.getBoundingClientRect();
          return (
            blur !== "" &&
            blur !== "none" &&
            style.visibility !== "hidden" &&
            box.width > 0 &&
            box.height > 0
          );
        },
      ).length,
  );
}

/**
 * Layouts the browser performs while the page sits idle. CDP counts from
 * `Performance.enable` on each session, so both readings share one session.
 */
async function layoutsWhileIdle(page: Page, ms: number): Promise<number> {
  const cdp = await page.context().newCDPSession(page);
  const read = async () =>
    (await cdp.send("Performance.getMetrics")).metrics.find(
      (metric) => metric.name === "LayoutCount",
    )?.value ?? 0;
  await cdp.send("Performance.enable");
  const before = await read();
  await page.waitForTimeout(ms);
  const after = await read();
  await cdp.detach();
  return after - before;
}

test.describe("with motion allowed", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  // Both widths: the menu and the top bar only show on wide screens.
  for (const screen of SCREENS) {
    for (const viewport of VIEWPORTS) {
      test(`${screen.name} at ${viewport.name}: an idle screen does no layout work, runs few infinite animations, and blurs few surfaces`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await openScreen(page, screen);
        // Let the entrance animations finish before measuring the idle screen.
        await page.waitForTimeout(2000);

        expect(await layoutsWhileIdle(page, 2000)).toBe(0);
        expect(await runningInfiniteAnimations(page)).toBeLessThanOrEqual(4);
        expect(await visibleBlurredSurfaces(page)).toBeLessThanOrEqual(2);
      });
    }
  }
});

for (const screen of SCREENS) {
  test(`${screen.name}: nothing animates with reduced motion`, async ({
    page,
  }) => {
    await openScreen(page, screen);
    await page.waitForTimeout(500);

    expect(await runningAnimations(page)).toBe(0);
  });

  test(`${screen.name}: shows the decorative mark beside the name, the seal tab icon, no environment strip, and own-origin fonts`, async ({
    page,
  }) => {
    const fontHosts = new Set<string>();
    page.on("request", (request) => {
      if (request.resourceType() === "font") {
        fontHosts.add(new URL(request.url()).host);
      }
    });

    await openScreen(page, screen);

    // Signed in, the brand sits in the menu (wide screen); on sign-in, in the
    // header of the page. The innermost block holding both the subtitle and
    // the mark is the brand itself, so the name must sit right beside them.
    const area = screen.signedIn ? page.getByRole("complementary") : page;
    const mark = page.locator(
      "svg[aria-hidden='true'][viewBox='0.5 -2 64 64']",
    );
    const brand = area
      .locator("div")
      .filter({ has: page.getByText(screen.brandSubtitle, { exact: true }) })
      .filter({ has: mark })
      .last();
    await expect(brand.locator(mark)).toBeVisible();
    await expect(brand.getByText("DistriLux", { exact: true })).toBeVisible();

    await expect(page.locator("link[rel='icon']")).toHaveAttribute(
      "href",
      "/favicon.svg",
    );
    const icon = await page.request.get("/favicon.svg");
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toContain("image/svg+xml");

    await expect(page.getByText(/Ambiente de teste/)).toHaveCount(0);

    expect(fontHosts.size).toBeGreaterThan(0);
    expect([...fontHosts]).toEqual([new URL(page.url()).host]);
  });

  for (const viewport of VIEWPORTS) {
    test(`${screen.name}: has no WCAG 2.1 A/AA violations at ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await openScreen(page, screen);

      const accessibility = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(accessibility.violations).toEqual([]);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        ),
      ).toBe(false);
    });
  }
}
