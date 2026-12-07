import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StaleDataWarning } from "../components/stale-data-warning";
import type { ErpSyncStatus } from "../types/erp-sync";

const status: ErpSyncStatus = {
  resources: [
    {
      resource: "customers",
      lastSuccessAt: "2026-11-30T14:50:00.000Z",
      stale: false,
    },
    {
      resource: "products",
      lastSuccessAt: "2026-11-30T14:55:00.000Z",
      stale: false,
    },
    {
      resource: "receivables",
      lastSuccessAt: "2026-11-30T12:00:00.000Z",
      stale: true,
    },
  ],
  oldestSuccessAt: "2026-11-30T12:00:00.000Z",
  lastRun: null,
  erpUnavailable: false,
};

describe("StaleDataWarning", () => {
  it("warns about the section's stale resources", () => {
    render(
      <StaleDataWarning
        status={status}
        resources={["customers", "receivables"]}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Os dados de títulos podem estar desatualizados. Última sincronização às 09:00.",
    );
  });

  it("renders nothing when the section's resources are fresh", () => {
    const { container } = render(
      <StaleDataWarning status={status} resources={["customers"]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing without a status", () => {
    const { container } = render(
      <StaleDataWarning status={undefined} resources={["receivables"]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
