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
  },
  {
    name: "Clientes",
    path: "/clientes",
    signedIn: true,
  },
  {
    name: "customer sheet",
    path: "/clientes",
    signedIn: true,
  },
  {
    name: "triage board",
    path: "/importar",
    signedIn: true,
  },
  {
    name: "sync lines",
    path: "/sync",
    signedIn: true,
  },
  {
    name: "sync lines while syncing",
    path: "/sync",
    signedIn: true,
  },
] as const;

const PROFILE = {
  code: "C0001",
  legalName: "Atacado Boa Vista Ltda",
  cnpj: "12345678000190",
  city: "Recife",
  state: "PE",
  segment: "Atacado",
  sellerName: "Patrícia Lins",
  status: "ATIVO",
  credit: {
    limitCents: 5000000,
    openCents: 3800000,
    overdueCents: 400000,
    availableCents: 800000,
    canOrder: true,
    orderBlock: null,
  },
  overdueReceivables: [],
  portalOrders: [],
  dataAsOf: "2026-11-30T14:50:00.000Z",
};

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
  await page.route("**/api/v1/customers/C0001", (route) =>
    route.fulfill({ status: 200, json: PROFILE }),
  );
  // The triage list is empty, and an upload never answers: the board works.
  await page.route("**/api/v1/documents", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ status: 200, json: { documents: [] } })
      : undefined,
  );
}

async function mockSyncRuns(page: Page) {
  await page.route("**/api/v1/erp-sync/runs", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ status: 200, json: { runs: [] } })
      : undefined,
  );
}

async function sendFictionalPdf(page: Page) {
  await page
    .getByLabel("Arraste o documento aqui ou clique para escolher")
    .setInputFiles({
      name: "pedido-ficticio.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 fictício"),
    });
  await expect(
    page.getByRole("group", { name: "Quadro de triagem" }),
  ).toBeVisible();
}

async function openScreen(page: Page, screen: (typeof SCREENS)[number]) {
  await mockApi(page, screen.signedIn);
  if (screen.name.startsWith("sync lines")) await mockSyncRuns(page);
  await page.goto(screen.path);
  await expect(
    screen.name === "triage board"
      ? page.getByRole("heading", { level: 1, name: "Triagem de documentos" })
      : screen.name.startsWith("sync lines")
        ? page.getByRole("region", { name: "Linhas do ERP" })
        : screen.signedIn
          ? page.getByRole("heading", { level: 1, name: "Clientes" })
          : page.getByRole("heading", { level: 2, name: "Entrar" }),
  ).toBeVisible();
  if (screen.name === "sync lines while syncing") {
    await page.getByRole("button", { name: "Sincronizar agora" }).click();
    await expect(page.locator("[data-cable-pulse]")).toHaveCount(6);
  }
  if (screen.name === "triage board") {
    await sendFictionalPdf(page);
    await page.waitForTimeout(500);
  }
  if (screen.name === "customer sheet") {
    await page.getByRole("link", { name: /C0001/ }).click();
    await expect(
      page
        .getByRole("dialog", { name: PROFILE.legalName })
        .getByRole("meter", { name: "Limite usado" }),
    ).toBeVisible();
    // Let the sheet finish sliding in before measuring idle work.
    await page.waitForTimeout(500);
  }
  await page.evaluate(() => document.fonts.ready);
}

/**
 * Running infinite animations, without the shared status indicators that
 * ADR-0002 exempts: the spinner, the skeleton sheen, and the live sync dot.
 */
async function runningInfiniteAnimations(page: Page): Promise<number> {
  return page.evaluate(() => {
    const exempt = new Set(["ds-spin", "ds-shimmer", "ds-ping"]);
    return document
      .getAnimations()
      .filter(
        (animation) =>
          animation.playState === "running" &&
          animation.effect?.getTiming().iterations === Infinity &&
          !(
            animation instanceof CSSAnimation &&
            exempt.has(animation.animationName)
          ),
      ).length;
  });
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

        // The working triage board is not idle: its timer changes text once
        // per second, and nothing else lays out.
        expect(await layoutsWhileIdle(page, 2000)).toBeLessThanOrEqual(
          screen.name === "triage board" ? 3 : 0,
        );
        expect(await runningInfiniteAnimations(page)).toBeLessThanOrEqual(8);
        if (screen.name === "triage board") {
          // The board itself runs one: the light on the busbar.
          expect(
            await page
              .locator("[data-triage-board]")
              .evaluate(
                (board) =>
                  board
                    .getAnimations({ subtree: true })
                    .filter(
                      (animation) =>
                        animation.playState === "running" &&
                        animation.effect?.getTiming().iterations === Infinity,
                    ).length,
              ),
          ).toBe(1);
        }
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

    // Signed in, the brand sits in the menu (wide screen), beside its
    // subtitle; on sign-in, at the top of the card (energize-sign-in-screen).
    const mark = page.locator(
      "svg[aria-hidden='true'][viewBox='0.5 -2 64 64']",
    );
    const brand = screen.signedIn
      ? page
          .getByRole("complementary")
          .locator("div")
          .filter({ has: page.getByText("Portal de Pedidos", { exact: true }) })
          .filter({ has: mark })
          .last()
      : page.locator("[data-sign-in-card]");
    await expect(brand.locator(mark).first()).toBeVisible();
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

// Visual v2 sign-in (energize-sign-in-screen): the mark lights up when the
// pulse arrives, never delays the form, and the scene pauses when hidden.
/** Plays every animation 10× slower, so a slow machine cannot outrun the power-on. */
async function slowAnimations(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Animation.enable");
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });
}

async function litOpacity(page: Page): Promise<number> {
  return page.evaluate(() => {
    const lit = document.querySelector("[data-mark-layer='lit']");
    return lit ? Number(getComputedStyle(lit).opacity) : -1;
  });
}

test.describe("energized sign-in with motion allowed", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the mark starts dim and is fully lit within 4 seconds", async ({
    page,
  }) => {
    await mockApi(page, false);
    await page.goto("/entrar");
    await expect(page.locator("[data-mark-layer='lit']")).toBeAttached();

    expect(await litOpacity(page)).toBeLessThan(0.5);
    await expect.poll(() => litOpacity(page), { timeout: 4000 }).toBe(1);
  });

  test("the form takes focus and typing while the mark is still dim", async ({
    page,
  }) => {
    await mockApi(page, false);
    await slowAnimations(page);
    await page.goto("/entrar");

    const email = page.getByRole("textbox", { name: /e-mail/i });
    await email.click();
    await page.keyboard.type("ana@distrilux.dev");

    await expect(email).toBeFocused();
    await expect(email).toHaveValue("ana@distrilux.dev");
    expect(await litOpacity(page)).toBeLessThan(1);
  });

  test("no animation of the scene keeps running while the tab is hidden", async ({
    page,
  }) => {
    await mockApi(page, false);
    await page.goto("/entrar");
    await expect(
      page.getByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeVisible();
    expect(await runningInfiniteAnimations(page)).toBeGreaterThan(0);

    const setHidden = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          get: () => value,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);

    await setHidden(true);
    await expect.poll(() => runningAnimations(page)).toBe(0);
    await setHidden(false);
    await expect.poll(() => runningInfiniteAnimations(page)).toBeGreaterThan(0);
  });
});

test.describe("energized sign-in across steps", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the mark stays lit when the password step leads to the code step", async ({
    page,
  }) => {
    await mockApi(page, false);
    await page.route("**/api/v1/auth/login", (route) =>
      route.fulfill({
        status: 200,
        json: {
          challenge: "e2e-challenge",
          expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
          next: "verify",
        },
      }),
    );
    await page.goto("/entrar");
    await expect.poll(() => litOpacity(page), { timeout: 4000 }).toBe(1);

    await page
      .getByRole("textbox", { name: /e-mail/i })
      .fill("ana@distrilux.dev");
    await page.getByLabel(/^senha/i).fill("senha-de-teste");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(
      page.getByRole("heading", { level: 2, name: "Digite o código" }),
    ).toBeVisible();

    // The scene and the card stay: the mark does not go dark again.
    expect(await litOpacity(page)).toBe(1);
  });
});

test("with reduced motion, the sign-in mark is lit from the start", async ({
  page,
}) => {
  await mockApi(page, false);
  await page.goto("/entrar");
  await expect(page.locator("[data-mark-layer='lit']")).toBeAttached();

  expect(await litOpacity(page)).toBe(1);
});

test.describe("customer sheet motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("with reduced motion, the customer sheet appears without sliding", async ({
    page,
  }) => {
    await mockApi(page, true);
    await page.goto("/clientes");
    await page.getByRole("link", { name: /C0001/ }).click();
    const sheet = page.locator("[data-sheet]");
    await expect(sheet).toBeAttached();

    // Read right away: a slide would still be running.
    expect(
      await sheet.evaluate((element) => element.getAnimations().length),
    ).toBe(0);
  });
});

test.describe("customer sheet placement", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the customer sheet covers the whole window, over the top bar, after the page animates in", async ({
    page,
  }) => {
    await mockApi(page, true);
    await page.goto("/clientes");
    await page.getByRole("link", { name: /C0001/ }).click();
    const sheet = page.getByRole("dialog", { name: PROFILE.legalName });
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(600);

    const viewport = page.viewportSize();
    const backdrop = await page.locator("[data-sheet-backdrop]").boundingBox();
    expect(backdrop).toMatchObject({ x: 0, y: 0, width: viewport?.width });
    expect((await sheet.boundingBox())?.y).toBe(0);
  });
});

test.describe("triage board motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the triage board pauses while the tab is hidden", async ({ page }) => {
    await mockApi(page, true);
    await page.goto("/importar");
    await sendFictionalPdf(page);
    const board = page.locator("[data-triage-board]");
    const boardRunning = () =>
      board.evaluate(
        (element) =>
          element
            .getAnimations({ subtree: true })
            .filter((animation) => animation.playState === "running").length,
      );
    expect(await boardRunning()).toBeGreaterThan(0);

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await expect.poll(boardRunning).toBe(0);
  });
});

test.describe("sync lines motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the cable pulses pause while the tab is hidden", async ({ page }) => {
    await mockApi(page, true);
    await mockSyncRuns(page);
    await page.goto("/sync");
    await page.getByRole("button", { name: "Sincronizar agora" }).click();
    const lines = page.getByRole("region", { name: "Linhas do ERP" });
    await expect(page.locator("[data-cable-pulse]")).toHaveCount(6);
    const running = () =>
      lines.evaluate(
        (element) =>
          element
            .getAnimations({ subtree: true })
            .filter((animation) => animation.playState === "running").length,
      );
    // Two pulses per line once the 0.9 s charge has finished.
    await expect.poll(running).toBe(6);

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await expect.poll(running).toBe(0);
  });
});
