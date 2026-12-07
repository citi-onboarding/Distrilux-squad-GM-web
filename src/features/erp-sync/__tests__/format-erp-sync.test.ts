import { describe, expect, it } from "vitest";

import {
  errorKindLabel,
  formatRecifeTime,
  getStaleWarning,
  getSyncIndicator,
  joinResourceNames,
  runDurationSeconds,
  runModeLabel,
  runResultLabel,
} from "../lib/format-erp-sync";
import type { ErpSyncResource, ErpSyncStatus } from "../types/erp-sync";

function status({
  times = {},
  stale = [],
  oldest = "2026-11-30T14:50:00.000Z",
  erpUnavailable = false,
}: {
  times?: Partial<Record<ErpSyncResource, string | null>>;
  stale?: ErpSyncResource[];
  oldest?: string | null;
  erpUnavailable?: boolean;
} = {}): ErpSyncStatus {
  const resources: ErpSyncResource[] = ["customers", "products", "receivables"];
  return {
    resources: resources.map((resource) => ({
      resource,
      lastSuccessAt:
        resource in times
          ? (times[resource] ?? null)
          : "2026-11-30T14:50:00.000Z",
      stale: stale.includes(resource),
    })),
    oldestSuccessAt: oldest,
    lastRun: null,
    erpUnavailable,
  };
}

describe("formatRecifeTime", () => {
  it.each([
    ["2026-11-30T14:50:00.000Z", "11:50"],
    ["2026-11-30T12:00:00Z", "09:00"],
    ["2026-12-01T02:30:00.000Z", "23:30"],
  ])("formats %s as %s in America/Recife", (iso, expected) => {
    expect(formatRecifeTime(iso)).toBe(expected);
  });
});

describe("joinResourceNames", () => {
  it.each([
    [["customers"], "clientes"],
    [["customers", "receivables"], "clientes e títulos"],
    [["customers", "products", "receivables"], "clientes, produtos e títulos"],
  ] as const)("joins %j as %s", (resources, expected) => {
    expect(joinResourceNames(resources)).toBe(expected);
  });
});

describe("run labels", () => {
  it.each([
    ["success", "Sucesso"],
    ["partial", "Parcial"],
    ["failed", "Falhou"],
  ] as const)("labels the result %s as %s", (result, label) => {
    expect(runResultLabel(result)).toBe(label);
  });

  it.each([
    ["full", "Completa"],
    ["incremental", "Incremental"],
    [null, "—"],
  ] as const)("labels the mode %s as %s", (mode, label) => {
    expect(runModeLabel(mode)).toBe(label);
  });

  it.each([
    ["unavailable", "ERP fora do ar"],
    ["rate-limited", "Limite de uso do ERP"],
    ["authentication", "Chave do ERP recusada"],
    ["not-configured", "Chave do ERP não configurada"],
    ["rejected", "Pedido recusado pelo ERP"],
    ["invalid-response", "Resposta inválida do ERP"],
    ["storage", "Falha no banco do portal"],
    ["brand-new", "Erro desconhecido"],
  ])("labels the error %s as %s", (kind, label) => {
    expect(errorKindLabel(kind)).toBe(label);
  });

  it("gives no error label when there is no error", () => {
    expect(errorKindLabel(null)).toBeNull();
  });

  it("measures the run duration in whole seconds", () => {
    expect(
      runDurationSeconds(
        "2026-11-30T14:45:00.000Z",
        "2026-11-30T14:45:20.400Z",
      ),
    ).toBe(20);
  });
});

describe("getSyncIndicator", () => {
  it("is online with the oldest last success", () => {
    expect(getSyncIndicator(status())).toEqual({
      status: "online",
      syncedAt: "11:50",
    });
  });

  it("is offline with the oldest last success when the ERP is unavailable", () => {
    expect(
      getSyncIndicator(
        status({ oldest: "2026-11-30T12:00:00Z", erpUnavailable: true }),
      ),
    ).toEqual({ status: "offline", syncedAt: "09:00" });
  });

  it.each([false, true])(
    "is pending before the first synchronization (ERP unavailable: %s)",
    (erpUnavailable) => {
      expect(
        getSyncIndicator(status({ oldest: null, erpUnavailable })),
      ).toEqual({ status: "pending" });
    },
  );

  it("is absent without a status", () => {
    expect(getSyncIndicator(undefined)).toBeNull();
  });
});

describe("getStaleWarning", () => {
  it("names one stale resource with its last success", () => {
    expect(
      getStaleWarning(
        status({
          times: { receivables: "2026-11-30T12:00:00Z" },
          stale: ["receivables"],
        }),
        ["customers", "receivables"],
      ),
    ).toBe(
      "Os dados de títulos podem estar desatualizados. Última sincronização às 09:00.",
    );
  });

  it("names several stale resources with the oldest last success", () => {
    expect(
      getStaleWarning(
        status({
          times: {
            customers: "2026-11-30T12:00:00Z",
            receivables: "2026-11-30T11:00:00Z",
          },
          stale: ["customers", "receivables"],
        }),
        ["customers", "receivables"],
      ),
    ).toBe(
      "Os dados de clientes e títulos podem estar desatualizados. Última sincronização às 08:00.",
    );
  });

  it("says a resource was never synchronized", () => {
    expect(
      getStaleWarning(
        status({ times: { customers: null }, stale: ["customers"] }),
        ["customers"],
      ),
    ).toBe("Os dados de clientes ainda não foram sincronizados com o ERP.");
  });

  it("gives no warning when the section's resources are fresh", () => {
    expect(
      getStaleWarning(status({ stale: ["products"] }), ["customers"]),
    ).toBeNull();
  });

  it("gives no warning for a section without ERP resources", () => {
    expect(
      getStaleWarning(
        status({ stale: ["customers", "products", "receivables"] }),
        [],
      ),
    ).toBeNull();
  });

  it("gives no warning without a status", () => {
    expect(getStaleWarning(undefined, ["customers"])).toBeNull();
  });
});
