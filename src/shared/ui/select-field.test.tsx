import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SelectField } from "./select-field";

describe("SelectField", () => {
  const statusOptions = [
    { value: "ALL", label: "All statuses" },
    { value: "OPEN", label: "Open" },
    { value: "OVERDUE", label: "Overdue" },
    { value: "PAID", label: "Paid" },
  ] as const;

  it("exposes the visible label and helper text accessibly and forwards selection", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <SelectField
        label="Status"
        value="ALL"
        onChange={handleChange}
        options={statusOptions}
        helperText="Filter receivables by payment status."
      />,
    );

    const select = screen.getByRole("combobox", { name: "Status" });

    expect(select).toHaveAccessibleDescription(
      "Filter receivables by payment status.",
    );

    await user.selectOptions(select, "OVERDUE");

    expect(handleChange).toHaveBeenCalledWith("OVERDUE");
  });

  it("exposes error state with aria-invalid and accessible description", () => {
    render(
      <SelectField
        label="Status"
        value=""
        onChange={() => undefined}
        options={statusOptions}
        required
        error="Select a receivable status."
      />,
    );

    const select = screen.getByRole("combobox", { name: "Status (required)" });

    expect(select).toBeRequired();
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Select a receivable status.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select a receivable status.",
    );
  });
});
