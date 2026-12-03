import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";

describe("Button", () => {
  it("renders the label and invokes onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button variant="primary" size="lg" onClick={onClick}>
        Novo pedido
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Novo pedido" });
    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables interaction and marks busy state while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button variant="secondary" loading onClick={onClick}>
        Atualizando…
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Atualizando…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("supports ghost, dark, danger variants and fullWidth", () => {
    render(
      <div>
        <Button variant="ghost" size="sm">
          Trocar
        </Button>
        <Button variant="dark" fullWidth>
          Encaminhar ao financeiro
        </Button>
        <Button variant="danger">Recusar pedido</Button>
      </div>,
    );

    expect(screen.getByRole("button", { name: "Trocar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    ).toHaveClass("w-full");
    expect(
      screen.getByRole("button", { name: "Recusar pedido" }),
    ).toBeInTheDocument();
  });
});
