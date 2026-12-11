import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";

import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";
import {
  CONTRACT_ID,
  contractTriage,
  listedTriage,
  OTHER_ID,
  otherTriage,
} from "./testing/triage-fixtures";

const LABELS = {
  FINANCEIRO: "Encaminhado para o financeiro",
  GERENTE: "Encaminhado para a gerente",
} as const;

function renderAt(
  role: UserRole,
  {
    path,
    triage,
    forward = (to: "FINANCEIRO" | "GERENTE", id: string) =>
      HttpResponse.json({
        id,
        status: { kind: "forwarded", label: LABELS[to] },
      }),
  }: {
    path: string;
    triage: object;
    forward?: (to: "FINANCEIRO" | "GERENTE", id: string) => Response;
  },
) {
  const forwards: { id: string; body: unknown }[] = [];
  let listReads = 0;
  const { router } = renderTriageScreen({
    role,
    path,
    handlers: [
      http.get(`${API_BASE_URL}/api/v1/documents`, () => {
        listReads += 1;
        return HttpResponse.json({
          documents: [listedTriage({ id: OTHER_ID, kind: "other" })],
        });
      }),
      http.get(`${API_BASE_URL}/api/v1/documents/:id`, () =>
        HttpResponse.json(triage),
      ),
      http.post(
        `${API_BASE_URL}/api/v1/documents/:id/forward`,
        async ({ request, params }) => {
          const body = (await request.json()) as {
            to: "FINANCEIRO" | "GERENTE";
          };
          forwards.push({ id: String(params.id), body });
          return forward(body.to, String(params.id));
        },
      ),
    ],
  });
  return { router, forwards, listReads: () => listReads };
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:pdf-enviado");
  URL.revokeObjectURL = vi.fn();
});

describe("contract", () => {
  it("shows the proposal and lets a seller forward it to the manager", async () => {
    const { forwards } = renderAt("VENDEDOR", {
      path: `/importar/${CONTRACT_ID}`,
      triage: contractTriage(),
    });

    expect(
      await screen.findByText(
        "Proposta do agente: cadastrar o contrato CF-2025-011",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Início: 01/11/2025")).toBeInTheDocument();
    expect(screen.getByText("Fim: 31/10/2026")).toBeInTheDocument();
    expect(screen.getByText("Aviso prévio: 30 dias")).toBeInTheDocument();
    expect(screen.getByText("Prazo de aviso: 01/10/2026")).toBeInTheDocument();
    expect(
      screen.getByText("Quem cadastra contratos é a gerente comercial."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Conferir o cadastro" }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Encaminhar para a gerente" }),
    );

    expect(
      await screen.findByText("Encaminhado para a gerente"),
    ).toBeInTheDocument();
    expect(forwards).toEqual([{ id: CONTRACT_ID, body: { to: "GERENTE" } }]);
  });

  it("lets a manager open the check of the registration", async () => {
    renderAt("GERENTE", {
      path: `/importar/${CONTRACT_ID}`,
      triage: contractTriage(),
    });

    expect(
      await screen.findByRole("link", { name: "Conferir o cadastro" }),
    ).toHaveAttribute("href", `/contratos/conferir/${CONTRACT_ID}`);
    expect(
      screen.queryByRole("button", { name: "Encaminhar para a gerente" }),
    ).not.toBeInTheDocument();
  });
});

describe("other document", () => {
  it("shows the summary and forwards to the suggested destination", async () => {
    const { forwards } = renderAt("VENDEDOR", {
      path: `/importar/${OTHER_ID}`,
      triage: otherTriage(),
    });

    const summary = await screen.findByRole("list", { name: "Resumo" });
    expect(summary).toHaveTextContent("Boleto de R$ 1.200,00.");
    expect(summary).toHaveTextContent("Vence em 20/12/2026.");
    expect(summary).toHaveTextContent("Emitido para a Elétrica Fictícia Um.");
    expect(
      screen.getByText("Sugestão do agente: encaminhar para o financeiro"),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Financeiro" })).toBeChecked();

    await userEvent.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(
      await screen.findByText("Encaminhado para o financeiro"),
    ).toBeInTheDocument();
    expect(forwards).toEqual([{ id: OTHER_ID, body: { to: "FINANCEIRO" } }]);
  });

  it("forwards to the manager when the person chooses it", async () => {
    const { forwards } = renderAt("VENDEDOR", {
      path: `/importar/${OTHER_ID}`,
      triage: otherTriage(),
    });

    await userEvent.click(
      await screen.findByRole("radio", { name: "Gerente comercial" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Encaminhar" }));

    expect(
      await screen.findByText("Encaminhado para a gerente"),
    ).toBeInTheDocument();
    expect(forwards[0]?.body).toEqual({ to: "GERENTE" });
  });

  it("says when the forward fails", async () => {
    renderAt("VENDEDOR", {
      path: `/importar/${OTHER_ID}`,
      triage: otherTriage(),
      forward: () => HttpResponse.json({}, { status: 500 }),
    });

    await userEvent.click(
      await screen.findByRole("button", { name: "Encaminhar" }),
    );

    expect(
      await screen.findByText("Não foi possível encaminhar. Tente novamente."),
    ).toBeInTheDocument();
  });

  it("asks for the list again after a forward", async () => {
    const { router, listReads } = renderAt("VENDEDOR", {
      path: "/importar",
      triage: otherTriage(),
    });
    await userEvent.click(
      await screen.findByRole("link", { name: "pedido-ficticio.pdf" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Encaminhar" }),
    );
    await screen.findByText("Encaminhado para o financeiro");
    const before = listReads();

    await router.navigate("/importar");
    await screen.findByRole("table", { name: "Triagens recentes" });

    expect(listReads()).toBeGreaterThan(before);
  });
});
