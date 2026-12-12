import { describe, expect, it } from "vitest";

import {
  callResultLabel,
  fewCasesNote,
  formatCalculatedAt,
  formatCallLine,
  formatDaysWithoutBuying,
  formatPurchaseInterval,
  formatRevenueDrop,
  formatScore,
  formatValidation,
  riskBandLabel,
} from "./risk-labels";

const VALIDATION = {
  cutoff: "2026-07-02",
  end: "2026-09-30",
  evaluated: 106,
  stopped: 2,
  flaggedInTime: 2,
  flaggedWithLeadTime: 2,
  missed: 0,
  falseAlarms: 26,
  simpleRuleFlagged: 0,
  simpleRuleFalseAlarms: 2,
};

describe("labels of the customer risk", () => {
  it("names the bands and the call results in Portuguese", () => {
    expect(riskBandLabel("ALTO")).toBe("Risco alto");
    expect(riskBandLabel("MEDIO")).toBe("Risco médio");
    expect(riskBandLabel("BAIXO")).toBe("Risco baixo");
    expect(callResultLabel("CONVERSOU")).toBe("Conversou com o cliente");
    expect(callResultLabel("NAO_ATENDEU")).toBe("Não atendeu");
    expect(callResultLabel("PEDIU_RETORNO")).toBe("Pediu retorno");
  });

  it("writes a call with the day and time in Recife, who called, and the result", () => {
    expect(
      formatCallLine({
        calledAt: "2026-12-10T12:00:00.000Z",
        calledBy: "Fernanda Cavalcanti",
        result: "CONVERSOU",
      }),
    ).toBe(
      "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente",
    );
  });

  it("says when the risk was calculated, or that it was not yet", () => {
    expect(formatCalculatedAt("2026-12-07T09:05:00.000Z")).toBe(
      "Calculado em 07/12/2026 às 06:05 e recalculado toda semana.",
    );
    expect(formatCalculatedAt(null)).toBe("O risco ainda não foi calculado.");
  });

  it("explains the validation with the lead time and the simple rule", () => {
    expect(formatValidation(VALIDATION)).toBe(
      "Validado no histórico: dos 2 clientes que pararam de comprar depois de 02/07/2026, o modelo apontou 2 (2 com 30 dias ou mais de antecedência); a regra “mais de 60 dias sem comprar” apontou 0. Alarmes falsos: 26 do modelo e 2 da regra, entre 106 clientes avaliados.",
    );
  });

  it("leaves out the lead time and the simple rule of a calculation before them", () => {
    expect(
      formatValidation({
        ...VALIDATION,
        flaggedWithLeadTime: null,
        simpleRuleFlagged: null,
        simpleRuleFalseAlarms: null,
      }),
    ).toBe(
      "Validado no histórico: dos 2 clientes que pararam de comprar depois de 02/07/2026, o modelo apontou 2. Alarmes falsos: 26 do modelo, entre 106 clientes avaliados.",
    );
  });

  it("warns about few cases below 10 customers that stopped buying", () => {
    expect(fewCasesNote(2)).toBe(
      "Poucos clientes pararam de comprar no período: o resultado ainda não é conclusivo.",
    );
    expect(fewCasesNote(9)).not.toBeNull();
    expect(fewCasesNote(10)).toBeNull();
  });
});

describe("numbers of the calculation", () => {
  it("writes the score with two decimals", () => {
    expect(formatScore(2.6)).toBe("2,60");
    expect(formatScore(1.234)).toBe("1,23");
  });

  it("writes the days without buying, singular for one", () => {
    expect(formatDaysWithoutBuying(75)).toBe("75 dias");
    expect(formatDaysWithoutBuying(1)).toBe("1 dia");
    expect(formatDaysWithoutBuying(0)).toBe("0 dias");
  });

  it("rounds the average interval as the reason does, or says there is none", () => {
    expect(formatPurchaseInterval(30.5)).toBe("a cada 31 dias");
    expect(formatPurchaseInterval(28)).toBe("a cada 28 dias");
    expect(formatPurchaseInterval(null)).toBe(
      "Menos de 2 datas de compra em 12 meses",
    );
    expect(formatPurchaseInterval(0)).toBe(
      "Menos de 2 datas de compra em 12 meses",
    );
  });

  it("writes the drop as a whole percent, or says there was none", () => {
    expect(formatRevenueDrop(0.75)).toBe("75%");
    expect(formatRevenueDrop(2 / 3)).toBe("67%");
    expect(formatRevenueDrop(0)).toBe("Sem queda");
    expect(formatRevenueDrop(0.004)).toBe("Sem queda");
  });
});
