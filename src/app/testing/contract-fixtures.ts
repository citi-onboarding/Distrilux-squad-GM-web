/** Fictional supply contracts, in the shapes the contract routes answer. */

import { FOUND_CUSTOMER, orderTriage } from "./triage-fixtures";

const FERNANDA = {
  id: "00000000-0000-4000-8000-000000000020",
  nome: "Fernanda Cavalcanti",
};

export function listedContract(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    number: "CF-2025-011",
    customer: { code: "C0001", legalName: "Elétrica Fictícia Um" },
    startDate: "2025-11-01",
    endDate: "2026-12-31",
    noticeDays: 16,
    autoRenewal: false,
    paymentTerms: "28 dias",
    minimumMonthlyVolumeCents: 1_500_000,
    sourceDocumentId: "00000000-0000-4000-8000-0000000000c1",
    noticeDeadline: "2026-12-15",
    situation: { kind: "notify_by", label: "Avisar até 15/12/2026" },
    confirmedBy: FERNANDA,
    confirmedAt: "2026-12-01T12:00:00.000Z",
    noticeHandled: null,
    ...overrides,
  };
}

export const NOTIFY = listedContract();

export const OVERDUE = listedContract({
  id: 2,
  number: "CF-2026-007",
  customer: { code: "C0002", legalName: "Comercial Fictícia Dois" },
  endDate: "2026-12-20",
  noticeDays: 30,
  autoRenewal: true,
  noticeDeadline: "2026-11-20",
  situation: { kind: "notice_overdue", label: "Prazo de aviso vencido" },
});

export const HANDLED = listedContract({
  id: 3,
  number: "CF-2026-001",
  customer: { code: "C0003", legalName: "Instaladora Fictícia Três" },
  endDate: "2027-01-31",
  noticeDays: 30,
  noticeDeadline: "2027-01-01",
  noticeHandled: { by: FERNANDA, at: "2026-12-10T13:05:00.000Z" },
});

/** The list as the API answers it: every contract and the open alerts. */
export function contractList(
  contracts: object[] = [OVERDUE, NOTIFY, HANDLED],
  alerts: object[] = [OVERDUE, NOTIFY],
) {
  return { contracts, alerts };
}

export const CHECK_ID = "00000000-0000-4000-8000-0000000000c2";

function proposed<T>(
  value: T | null,
  excerpt: string | null,
  extra: { original?: T | null; reason?: string | null } = {},
) {
  return {
    value,
    excerpt,
    original: extra.original ?? null,
    reason: extra.reason ?? null,
  };
}

function read<T>(value: T | null, excerpt: string | null) {
  return { value, excerpt };
}

/** A fictional contract triage, as `GET /api/v1/documents/{id}` answers it. */
export function contractCheckTriage(
  overrides: Record<string, unknown> = {},
  proposal: Record<string, unknown> = {},
  amendments: object[] = [],
) {
  return orderTriage({
    id: CHECK_ID,
    fileName: "contrato-ficticio.pdf",
    kind: "contract",
    reason: "Contrato de fornecimento com vigência e aviso prévio.",
    order: null,
    alerts: [],
    contract: {
      read: {
        number: read("CF-2025-011", "Contrato nº CF-2025-011"),
        startDate: read("2025-11-01", "vigência de 01/11/2025"),
        endDate: read("2026-10-31", "a 31/10/2026"),
        signedOn: read("2025-10-20", "Recife, 20/10/2025"),
        termMonths: read(null, null),
        noticeDays: read(30, "aviso prévio de 30 (trinta) dias"),
        autoRenewal: read(false, "não será renovado automaticamente"),
        paymentTerms: read(null, null),
        minimumMonthlyVolume: read(15000, "volume mínimo de R$ 15.000,00"),
        amendments,
      },
      proposal: {
        number: proposed("CF-2025-011", "Contrato nº CF-2025-011"),
        customerCode: proposed("C0001", null),
        startDate: proposed("2025-11-01", "vigência de 01/11/2025"),
        endDate: proposed("2026-10-31", "a 31/10/2026"),
        noticeDays: proposed(30, "aviso prévio de 30 (trinta) dias"),
        autoRenewal: proposed(false, "não será renovado automaticamente"),
        paymentTerms: proposed(null, null, {
          reason: "Não encontrado no contrato.",
        }),
        minimumMonthlyVolumeCents: proposed(
          1_500_000,
          "volume mínimo de R$ 15.000,00",
        ),
        noticeDeadline: "2026-10-01",
        ...proposal,
      },
    },
    customer: { status: "matched", match: FOUND_CUSTOMER, candidates: [] },
    ...overrides,
  });
}

/** The proposal with one amendment that moved the end of validity. */
export function amendedCheckTriage() {
  return contractCheckTriage(
    {},
    {
      endDate: proposed("2026-12-31", "prorrogado até 31/12/2026", {
        original: "2026-06-30",
      }),
    },
    [
      {
        signedOn: "2026-05-02",
        endDate: "2026-12-31",
        noticeDays: null,
        minimumMonthlyVolume: null,
        excerpt: "prorrogado até 31/12/2026",
      },
    ],
  );
}
