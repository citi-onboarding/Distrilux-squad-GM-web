import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const MANAGER = {
  id: "00000000-0000-4000-8000-000000000020",
  nome: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.dev",
  papel: "GERENTE",
  vendedorErp: null,
};

// Fictional contracts and customers only, with long names on purpose.
const DOCUMENT_ID = "00000000-0000-4000-8000-0000000000c2";
const LONG_NAME =
  "Construtora Fictícia de Obras Elétricas com Razão Social Longa Ltda";
const FERNANDA = { id: MANAGER.id, nome: MANAGER.nome };

function contract(overrides: Record<string, unknown>) {
  return {
    id: 1,
    number: "CF-2025-011",
    customer: { code: "C9001", legalName: LONG_NAME },
    startDate: "2025-11-01",
    endDate: "2026-12-31",
    noticeDays: 16,
    autoRenewal: true,
    paymentTerms: "28 dias",
    minimumMonthlyVolumeCents: 1_500_000,
    sourceDocumentId: DOCUMENT_ID,
    noticeDeadline: "2026-12-15",
    situation: { kind: "notify_by", label: "Avisar até 15/12/2026" },
    confirmedBy: FERNANDA,
    confirmedAt: "2026-12-01T12:00:00.000Z",
    noticeHandled: null,
    ...overrides,
  };
}

const NOTIFY = contract({});
const ON_TIME = contract({
  id: 2,
  number: "CF-2026-002",
  customer: { code: "C9002", legalName: "Instaladora Fictícia Dois" },
  endDate: "2027-06-30",
  noticeDays: 30,
  autoRenewal: false,
  noticeDeadline: "2027-05-31",
  situation: { kind: "on_time", label: "Em dia" },
  noticeHandled: { by: FERNANDA, at: "2026-12-10T13:05:00.000Z" },
});

function proposed(value: unknown, excerpt: string | null, original = null) {
  return { value, excerpt, original, reason: null };
}

const TRIAGE = {
  id: DOCUMENT_ID,
  fileName:
    "contrato-de-fornecimento-ficticio-com-um-nome-de-arquivo-bem-comprido.pdf",
  sizeBytes: 300,
  uploadedAt: "2026-12-11T13:05:00.000Z",
  kind: "contract",
  reason: "Contrato de fornecimento com vigência e aviso prévio.",
  printed: { cnpj: "98.765.432/0001-10", customerName: LONG_NAME },
  order: null,
  contract: {
    read: { amendments: [{ excerpt: "prorrogado até 31/12/2026" }] },
    proposal: {
      number: proposed("CF-2025-011", "Contrato nº CF-2025-011"),
      customerCode: proposed("C9001", null),
      startDate: proposed("2025-11-01", "vigência de 01/11/2025"),
      endDate: proposed(
        "2026-12-31",
        "prorrogado até 31/12/2026",
        "2026-06-30" as never,
      ),
      noticeDays: proposed(30, "aviso prévio de 30 (trinta) dias"),
      autoRenewal: proposed(true, "renovado automaticamente por 12 meses"),
      paymentTerms: proposed("28 dias", "pagamento em 28 dias"),
      minimumMonthlyVolumeCents: proposed(
        1_500_000,
        "volume mínimo de R$ 15.000,00",
      ),
      noticeDeadline: "2026-12-01",
    },
  },
  summary: [],
  suggestedDestination: null,
  status: { kind: "waiting", label: "Aguardando revisão" },
  alerts: [],
  customer: {
    status: "matched",
    match: {
      code: "C9001",
      legalName: LONG_NAME,
      cnpj: "98.765.432/0001-10",
      city: "Olinda",
      state: "PE",
      sellerName: "Patrícia Lins",
    },
    candidates: [],
  },
  steps: [],
};

const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj
trailer<</Root 1 0 R>>
%%EOF
`;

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
          lastSuccessAt: "2026-12-11T12:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-12-11T12:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      },
    }),
  );
  await page.route("**/api/v1/contracts", (route) =>
    route.fulfill({
      status: 200,
      json: { contracts: [NOTIFY, ON_TIME], alerts: [NOTIFY] },
    }),
  );
  await page.route(`**/api/v1/documents/${DOCUMENT_ID}`, (route) =>
    route.fulfill({ status: 200, json: TRIAGE }),
  );
  await page.route(`**/api/v1/documents/${DOCUMENT_ID}/content`, (route) =>
    route.fulfill({ status: 200, contentType: "application/pdf", body: PDF }),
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
  { name: "desktop", width: 1280, height: 900 },
  { name: "390px", width: 390, height: 844 },
]) {
  test(`shows the contracts with their alerts and the check of a proposal at ${viewport.name} without WCAG 2.1 A/AA violations`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await mockApi(page);

    await page.goto("/contratos");
    await expect(page.getByRole("table", { name: "Contratos" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "1 aviso pede ação" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);

    await page.goto(`/contratos/conferir/${DOCUMENT_ID}`);
    await expect(page.getByLabel("Número do contrato")).toHaveValue(
      "CF-2025-011",
    );
    await expect(page.getByText("Antes do aditivo: 30/06/2026")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Confirmar e salvar contrato" }),
    ).toBeEnabled();
    await expectNoHorizontalOverflow(page);
    await expectNoAccessibilityViolations(page);
  });
}
