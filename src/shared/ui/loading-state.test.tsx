import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoadingState } from "./loading-state";

describe("LoadingState", () => {
  it("renders section variant with polite busy status and skeleton rows", () => {
    const { container } = render(
      <LoadingState message="Carregando clientes..." rows={4} />,
    );

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveTextContent("Carregando clientes...");
    expect(container.querySelectorAll(".ds-skeleton")).toHaveLength(4);
  });

  it("renders page variant inside main landmark for route/session loading", () => {
    render(<LoadingState variant="page" message="Verificando sessão..." />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent("Verificando sessão...");
  });

  it("renders inline variant and default Portuguese message", () => {
    render(<LoadingState variant="inline" />);

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent("Carregando...");
  });
});
