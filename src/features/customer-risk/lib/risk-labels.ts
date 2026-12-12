import { formatCalendarDay, recifeDayAndTime } from "@/shared/lib/datetime";

import type {
  CallResult,
  RiskBand,
  RiskValidation,
} from "../api/customer-risk-schemas";

/** Below this many customers that stopped buying, the validation is not conclusive. */
const FEW_CASES = 10;

const BAND_LABELS: Record<RiskBand, string> = {
  ALTO: "Alto",
  MEDIO: "Médio",
  BAIXO: "Baixo",
};

const CALL_RESULT_LABELS: Record<CallResult, string> = {
  CONVERSOU: "Conversou com o cliente",
  NAO_ATENDEU: "Não atendeu",
  PEDIU_RETORNO: "Pediu retorno",
};

export const CALL_RESULTS = Object.keys(CALL_RESULT_LABELS) as CallResult[];

/** "Alto", for the table. */
export function bandLabel(band: RiskBand): string {
  return BAND_LABELS[band];
}

/** "Risco alto", for the profile card. */
export function riskBandLabel(band: RiskBand): string {
  return `Risco ${BAND_LABELS[band].toLowerCase()}`;
}

export function callResultLabel(result: CallResult): string {
  return CALL_RESULT_LABELS[result];
}

/** "DD/MM/AAAA" of an instant in America/Recife. */
export function formatRecifeDay(iso: string): string {
  return recifeDayAndTime(iso).day;
}

/** "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente". */
export function formatCallLine(call: {
  calledAt: string;
  calledBy: string;
  result: CallResult;
}): string {
  const { day, time } = recifeDayAndTime(call.calledAt);
  return `${day} às ${time} · ${call.calledBy} · ${callResultLabel(call.result)}`;
}

export function formatCalculatedAt(calculatedAt: string | null): string {
  if (calculatedAt === null) return "O risco ainda não foi calculado.";
  const { day, time } = recifeDayAndTime(calculatedAt);
  return `Calculado em ${day} às ${time} e recalculado toda semana.`;
}

/** How the model was validated (S3-04), with the lead time and the simple rule (S3-10) when recorded. */
export function formatValidation(validation: RiskValidation): string {
  const lead =
    validation.flaggedWithLeadTime === null
      ? ""
      : ` (${String(validation.flaggedWithLeadTime)} com 30 dias ou mais de antecedência)`;
  const hasRule =
    validation.simpleRuleFlagged !== null &&
    validation.simpleRuleFalseAlarms !== null;
  const rule = hasRule
    ? `; a regra “mais de 60 dias sem comprar” apontou ${String(validation.simpleRuleFlagged)}`
    : "";
  const falseAlarms = hasRule
    ? `${String(validation.falseAlarms)} do modelo e ${String(validation.simpleRuleFalseAlarms)} da regra`
    : `${String(validation.falseAlarms)} do modelo`;
  return (
    `Validado no histórico: dos ${String(validation.stopped)} clientes que pararam de comprar depois de ${formatCalendarDay(validation.cutoff)}, ` +
    `o modelo apontou ${String(validation.flaggedInTime)}${lead}${rule}. ` +
    `Alarmes falsos: ${falseAlarms}, entre ${String(validation.evaluated)} clientes avaliados.`
  );
}

export function fewCasesNote(stopped: number): string | null {
  return stopped < FEW_CASES
    ? "Poucos clientes pararam de comprar no período: o resultado ainda não é conclusivo."
    : null;
}

const scoreFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** The score with two decimals ("2,60"). */
export function formatScore(score: number): string {
  return scoreFormatter.format(score);
}

/** "75 dias", "1 dia". */
export function formatDaysWithoutBuying(days: number): string {
  return days === 1 ? "1 dia" : `${String(days)} dias`;
}

/** Rounded as the reason sentence does; no interval below two purchase days. */
export function formatPurchaseInterval(days: number | null): string {
  return days === null || days <= 0
    ? "Menos de 2 datas de compra em 12 meses"
    : `a cada ${String(Math.round(days))} dias`;
}

/** A whole percent ("75%"), or "Sem queda" when it rounds to nothing. */
export function formatRevenueDrop(drop: number): string {
  const percent = Math.round(drop * 100);
  return percent > 0 ? `${String(percent)}%` : "Sem queda";
}
