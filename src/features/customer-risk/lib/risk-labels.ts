import { parseAbsolute, RECIFE_TIME_ZONE } from "@/shared/lib/datetime";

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

const instantFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: RECIFE_TIME_ZONE,
});

/** "DD/MM/AAAA" and "HH:MM" of an instant in America/Recife. */
function recifeParts(iso: string): { day: string; time: string } {
  const parts = Object.fromEntries(
    instantFormatter
      .formatToParts(new Date(parseAbsolute(iso)))
      .map((part) => [part.type, part.value]),
  );
  return {
    day: `${parts.day}/${parts.month}/${parts.year}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/** "DD/MM/AAAA" of a calendar day `YYYY-MM-DD`. */
export function formatCalendarDay(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
}

/** "DD/MM/AAAA" of an instant in America/Recife. */
export function formatRecifeDay(iso: string): string {
  return recifeParts(iso).day;
}

/** "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente". */
export function formatCallLine(call: {
  calledAt: string;
  calledBy: string;
  result: CallResult;
}): string {
  const { day, time } = recifeParts(call.calledAt);
  return `${day} às ${time} · ${call.calledBy} · ${callResultLabel(call.result)}`;
}

export function formatCalculatedAt(calculatedAt: string | null): string {
  if (calculatedAt === null) return "O risco ainda não foi calculado.";
  const { day, time } = recifeParts(calculatedAt);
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
