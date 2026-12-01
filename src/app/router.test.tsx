import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { routes } from "./router";

describe("application router", () => {
  it("renders the home route", () => {
    const router = createMemoryRouter(routes, { initialEntries: ["/"] });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /distrilux/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the customer profile prototype route", () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ["/prototype/customer-profile"],
    });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Mercado Boa Vista" }),
    ).toBeInTheDocument();
  });

  it("renders the design system showcase route", () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ["/prototype/design-system"],
    });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Design system" }),
    ).toBeInTheDocument();
  });

  it("renders the not-found route", () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ["/missing-route"],
    });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeInTheDocument();
  });
});
