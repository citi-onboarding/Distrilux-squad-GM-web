import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TextareaField } from "./textarea-field";

describe("TextareaField", () => {
  it("exposes visible label, helper text, and forwards typed content", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <TextareaField
        label="Justificativa para o financeiro"
        value=""
        onChange={handleChange}
        helperText="Explique por que o pedido deve ser liberado acima do limite."
      />,
    );

    const textarea = screen.getByRole("textbox", {
      name: "Justificativa para o financeiro",
    });

    expect(textarea).toHaveAccessibleDescription(
      "Explique por que o pedido deve ser liberado acima do limite.",
    );

    await user.type(textarea, "Cliente com obra nova.");
    expect(handleChange).toHaveBeenCalled();
  });

  it("marks required fields and exposes validation errors with aria-invalid", () => {
    render(
      <TextareaField
        label="Motivo da recusa"
        value=""
        onChange={() => undefined}
        required
        error="Escreva o motivo da recusa."
      />,
    );

    const textarea = screen.getByRole("textbox", {
      name: "Motivo da recusa (obrigatório)",
    });

    expect(textarea).toBeRequired();
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).toHaveAccessibleDescription("Escreva o motivo da recusa.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Escreva o motivo da recusa.",
    );
  });
});
