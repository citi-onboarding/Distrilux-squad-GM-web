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
        label="Document number"
        value=""
        onChange={handleChange}
        helperText="Filter by part of the document number, case-insensitive."
      />,
    );

    const input = screen.getByRole("textbox", { name: "Document number" });

    expect(input).toHaveAccessibleDescription(
      "Filter by part of the document number, case-insensitive.",
    );

    await user.type(input, "NF-0912");

    expect(handleChange).toHaveBeenCalled();
  });

  it("marks required fields in the label and exposes validation errors accessibly", () => {
    render(
      <TextField
        label="Email"
        value="invalid"
        onChange={() => undefined}
        required
        error="Enter a valid email address."
      />,
    );

    const input = screen.getByRole("textbox", { name: "Email (required)" });

    expect(input).toBeRequired();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email address.");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a valid email address.",
    );
  });
});
