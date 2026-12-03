import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TextField } from "./text-field";

describe("TextField", () => {
  it("exposes the visible label as the input accessible name and forwards typed text", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <TextField
        label="Número do título"
        value=""
        onChange={handleChange}
        helperText="Filtre por parte do número do título, sem diferenciar maiúsculas de minúsculas."
      />,
    );

    const input = screen.getByRole("textbox", { name: "Número do título" });

    expect(input).toHaveAccessibleDescription(
      "Filtre por parte do número do título, sem diferenciar maiúsculas de minúsculas.",
    );

    await user.type(input, "NF-0912");

    expect(handleChange).toHaveBeenCalled();
  });

  it("marks required fields in the label and exposes validation errors accessibly", () => {
    render(
      <TextField
        label="E-mail"
        value="invalido"
        onChange={() => undefined}
        required
        error="Informe um e-mail válido."
      />,
    );

    const input = screen.getByRole("textbox", {
      name: "E-mail (obrigatório)",
    });

    expect(input).toBeRequired();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Informe um e-mail válido.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Informe um e-mail válido.",
    );
  });

  it("renders an interactive trailingAction inside the field container", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();

    render(
      <TextField
        label="Senha"
        type="password"
        value="segredo"
        onChange={() => undefined}
        trailingAction={
          <button type="button" onClick={onToggle}>
            Mostrar senha
          </button>
        }
      />,
    );

    const toggleButton = screen.getByRole("button", { name: "Mostrar senha" });
    await user.click(toggleButton);

    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
