import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EnvironmentStrip } from "./environment-strip";

const STRIP_TEXT =
  "Ambiente de teste · os dados são de avaliação e podem ser apagados.";

describe("EnvironmentStrip", () => {
  it("shows the test environment note for the test environment", () => {
    render(<EnvironmentStrip environment="test" />);

    expect(screen.getByRole("note")).toHaveTextContent(STRIP_TEXT);
  });

  it.each(["development", "production"] as const)(
    "shows nothing for the %s environment",
    (environment) => {
      const { container } = render(
        <EnvironmentStrip environment={environment} />,
      );

      expect(screen.queryByRole("note")).not.toBeInTheDocument();
      expect(container).toBeEmptyDOMElement();
    },
  );
});
