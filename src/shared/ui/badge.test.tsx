import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./badge";

describe("Badge (visual v2)", () => {
  it.each(["neutral", "info", "success", "warning", "danger"] as const)(
    "shows a lit dot hidden from assistive technologies before the %s text",
    (tone) => {
      render(<Badge tone={tone}>Enviado ao ERP</Badge>);

      const badge = screen.getByText("Enviado ao ERP");
      const dot = badge.firstElementChild;
      expect(dot).not.toBeNull();
      expect(dot).toHaveAttribute("aria-hidden", "true");
      expect(dot).toHaveAttribute("data-led", "true");
      expect(badge).toHaveTextContent(/^Enviado ao ERP$/);
    },
  );
});
