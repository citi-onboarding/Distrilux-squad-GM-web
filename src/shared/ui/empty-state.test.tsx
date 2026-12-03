import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";
import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("renders card variant with title, description, icon, and operable action", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <EmptyState
        title="Nenhum pedido aguardando decisão"
        description="Quando um vendedor encaminhar um pedido barrado por crédito, ele aparece aqui."
        icon={<svg data-testid="empty-icon" />}
        action={
          <Button variant="primary" onClick={onAction}>
            Atualizar fila
          </Button>
        }
      />,
    );

    expect(
      screen.getByText("Nenhum pedido aguardando decisão"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Quando um vendedor encaminhar um pedido barrado por crédito, ele aparece aqui.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("empty-icon")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Atualizar fila" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("renders inline variant without optional title or action", () => {
    render(
      <EmptyState
        variant="inline"
        description="Nenhum título encontrado para os filtros selecionados."
      />,
    );

    expect(
      screen.getByText(
        "Nenhum título encontrado para os filtros selecionados.",
      ),
    ).toBeInTheDocument();
  });
});
