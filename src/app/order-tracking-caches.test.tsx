import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { renderOrderScreen } from "./testing/render-order-screen";

const ERROR_MESSAGE =
  "O ERP não confirmou o pedido. Tente de novo: reenviar não cria pedido em dobro.";

describe("one order, several screens", () => {
  it("reads the list again after the order is sent from the builder", async () => {
    const user = userEvent.setup();
    const { api, router } = renderOrderScreen("VENDEDOR", "/pedidos", {
      lines: [{ productCode: "P00047", quantity: 2 }],
    });
    const list = await screen.findByRole("table", { name: /pedidos/i });
    expect(within(list).getByText("Rascunho")).toBeInTheDocument();

    await router.navigate("/pedidos/novo?cliente=C0004");
    await user.click(
      await screen.findByRole("button", { name: "Enviar ao ERP" }),
    );
    await screen.findAllByText("Enviado ao ERP");
    await router.navigate("/pedidos");

    const listAgain = await screen.findByRole("table", { name: /pedidos/i });
    await waitFor(() =>
      expect(within(listAgain).getByText("Enviado ao ERP")).toBeInTheDocument(),
    );
    expect(
      api.requests.filter(
        (request) =>
          request.method === "GET" && request.path === "/api/v1/orders",
      ),
    ).toHaveLength(2);
  });

  it("does not show the builder's old order after trying again from the detail", async () => {
    const user = userEvent.setup();
    const { router } = renderOrderScreen(
      "VENDEDOR",
      "/pedidos/novo?cliente=C0004",
      {
        lines: [{ productCode: "P00047", quantity: 2 }],
        openedOrder: { status: "ERRO_ENVIO", message: ERROR_MESSAGE },
      },
    );
    await screen.findAllByText("Erro de envio");

    await router.navigate("/pedidos/1");
    await screen.findByRole("heading", { level: 1, name: "Pedido #1" });
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await screen.findByText("70001");
    await router.navigate("/pedidos/novo?cliente=C0004");

    // The builder of the customer is on screen again (draft or order view).
    await screen.findByRole("heading", {
      level: 1,
      name: /· Distribuidora Casa Forte EIRELI/,
    });
    expect(screen.queryByText("Erro de envio")).not.toBeInTheDocument();
    expect(screen.queryByText(ERROR_MESSAGE)).not.toBeInTheDocument();
  });
});
