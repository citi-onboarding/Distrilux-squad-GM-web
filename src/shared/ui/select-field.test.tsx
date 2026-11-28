import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SelectField } from "./select-field";

describe("SelectField", () => {
  const statusOptions = [
    { value: "ALL", label: "Todas as situações" },
    { value: "OPEN", label: "Em aberto" },
    { value: "OVERDUE", label: "Vencido" },
    { value: "PAID", label: "Pago" },
  ] as const;

  it("exposes the visible label and helper text accessibly and forwards selection", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <SelectField
        label="Situação"
        value="ALL"
        onChange={handleChange}
        options={statusOptions}
        helperText="Filtre os títulos pela situação de pagamento."
      />,
    );

    const select = screen.getByRole("combobox", { name: "Situação" });

    expect(select).toHaveAccessibleDescription(
      "Filtre os títulos pela situação de pagamento.",
    );

    await user.selectOptions(select, "OVERDUE");

    expect(handleChange).toHaveBeenCalledWith("OVERDUE");
  });

  it("exposes error state with aria-invalid and accessible description", () => {
    render(
      <SelectField
        label="Situação"
        value=""
        onChange={() => undefined}
        options={statusOptions}
        required
        error="Selecione a situação do título."
      />,
    );

    const select = screen.getByRole("combobox", {
      name: "Situação (obrigatório)",
    });

    expect(select).toBeRequired();
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription(
      "Selecione a situação do título.",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Selecione a situação do título.",
    );
  });
});
