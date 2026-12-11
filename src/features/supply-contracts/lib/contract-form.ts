import { ApiError } from "@/shared/lib/api/errors";

import {
  problemSchema,
  type ContractCustomer,
  type ContractProposal,
  type ContractRegistration,
} from "../api/supply-contracts-schemas";
import { formatDay } from "./contract-labels";

/** What the manager can edit, as typed. */
export type ContractForm = {
  number: string;
  startDate: string;
  endDate: string;
  noticeDays: string;
  autoRenewal: boolean | null;
  paymentTerms: string;
  volume: string;
};

/** Cents as "15000,00", the way the volume is typed. */
export function centsText(cents: number): string {
  return `${String(Math.trunc(cents / 100))},${String(cents % 100).padStart(2, "0")}`;
}

export function startForm(proposal: ContractProposal): ContractForm {
  const volume = proposal.minimumMonthlyVolumeCents.value;
  return {
    number: proposal.number.value ?? "",
    startDate: proposal.startDate.value ?? "",
    endDate: proposal.endDate.value ?? "",
    noticeDays:
      proposal.noticeDays.value === null
        ? ""
        : String(proposal.noticeDays.value),
    autoRenewal: proposal.autoRenewal.value,
    paymentTerms: proposal.paymentTerms.value ?? "",
    volume: volume === null ? "" : centsText(volume),
  };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const VOLUME = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;

function noticeDays(text: string): number | null {
  if (!/^\d{1,3}$/.test(text.trim())) return null;
  const days = Number(text.trim());
  return days <= 365 ? days : null;
}

function volumeCents(text: string): number | null | undefined {
  const typed = text.trim();
  if (typed === "") return null;
  if (!VOLUME.test(typed)) return undefined;
  const [whole = "0", fraction = ""] = typed.replaceAll(".", "").split(",");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** What still keeps the contract from being saved, in order. */
export function formProblems(
  form: ContractForm,
  customer: ContractCustomer | null,
): string[] {
  const problems: string[] = [];
  if (form.number.trim() === "") problems.push("Informe o número do contrato.");
  if (!customer) problems.push("Escolha o cliente.");
  if (!DAY.test(form.startDate)) problems.push("Informe o início da vigência.");
  if (!DAY.test(form.endDate)) problems.push("Informe o fim da vigência.");
  if (
    DAY.test(form.startDate) &&
    DAY.test(form.endDate) &&
    form.endDate < form.startDate
  ) {
    problems.push("O fim da vigência não pode ser antes do início.");
  }
  if (noticeDays(form.noticeDays) === null) {
    problems.push(
      "O aviso prévio precisa ser um número inteiro de 0 a 365 dias.",
    );
  }
  if (form.autoRenewal === null) {
    problems.push("Diga se o contrato renova automaticamente.");
  }
  if (volumeCents(form.volume) === undefined) {
    problems.push(
      "O volume mínimo precisa ser um valor em reais, como 15000,00.",
    );
  }
  return problems;
}

/** End of validity minus the notice days (RN-11), as "DD/MM/AAAA", or "—". */
export function noticeDeadline(form: ContractForm): string {
  const days = noticeDays(form.noticeDays);
  if (!DAY.test(form.endDate) || days === null) return "—";
  const [year, month, day] = form.endDate.split("-").map(Number);
  const deadline = new Date(
    Date.UTC(year ?? 0, (month ?? 1) - 1, (day ?? 1) - days),
  );
  return formatDay(deadline.toISOString().slice(0, 10));
}

/** The body of `POST /api/v1/contracts`; call only without problems. */
export function toRegistration(
  documentId: string,
  form: ContractForm,
  customer: ContractCustomer,
): ContractRegistration {
  return {
    documentId,
    number: form.number.trim(),
    customerCode: customer.code,
    startDate: form.startDate,
    endDate: form.endDate,
    noticeDays: noticeDays(form.noticeDays) ?? 0,
    autoRenewal: form.autoRenewal ?? false,
    paymentTerms:
      form.paymentTerms.trim() === "" ? null : form.paymentTerms.trim(),
    minimumMonthlyVolumeCents: volumeCents(form.volume) ?? null,
  };
}

export const SAVE_FAILED =
  "Não foi possível salvar o contrato. Tente novamente.";

/** The API's sentence for a refused registration, or the general one. */
export function saveFailure(error: unknown): string {
  if (
    error instanceof ApiError &&
    [400, 404, 409, 422].includes(error.status)
  ) {
    const problem = problemSchema.safeParse(error.body);
    if (problem.success) return problem.data.detail;
  }
  return SAVE_FAILED;
}

/** "Antes do aditivo: …" of a field an amendment changed. */
export function originalText(
  field: keyof ContractForm,
  original: string | number | boolean,
): string {
  if (typeof original === "boolean") return original ? "Sim" : "Não";
  if (field === "volume" && typeof original === "number") {
    return `R$ ${centsText(original)}`;
  }
  if (typeof original === "string" && DAY.test(original)) {
    return formatDay(original);
  }
  return String(original);
}
