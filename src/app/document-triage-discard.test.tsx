import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";

import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";
import {
  illegibleTriage,
  listedTriage,
  OTHER_ID,
  orderTriage,
  otherTriage,
  TRIAGE_ID,
} from "./testing/triage-fixtures";

const DISCARDED = {
  kind: "discarded",
  label: "Descartado",
  discardedAt: "2026-12-11T20:00:00.000Z",
  discardedBy: "Patrícia Lins",
};

const CONFIRM_TEXT =
  "O documento sai da lista de triagens e nenhuma ação fica disponível. Quem descartou e quando ficam registrados.";

/**
 * The triage screen with a fake API that keeps the document: the discard
 * turns it into a discarded one and takes it out of the list.
 */
function renderAt(
  role: UserRole,
  {
    path = `/importar/${OTHER_ID}`,
    triage = otherTriage() as Record<string, unknown>,
    discard,
  }: {
    path?: string;
    triage?: Record<string, unknown>;
    discard?: () => Response;
  } = {},
) {
  let current = triage;
  let listed = true;
  const discards: string[] = [];
  const { router } = renderTriageScreen({
    role,
    path,
    handlers: [
      http.get(`${API_BASE_URL}/api/v1/documents`, () =>
        HttpResponse.json({
          documents: listed
            ? [
                listedTriage({
                  id: current.id,
                  fileName: current.fileName,
                  kind: current.kind,
                  status: current.status,
                }),
              ]
            : [],
        }),
      ),
      http.get(`${API_BASE_URL}/api/v1/documents/:id`, () =>
        HttpResponse.json(current),
      ),
      http.post(
        `${API_BASE_URL}/api/v1/documents/:id/discard`,
        ({ params }) => {
          discards.push(String(params.id));
          if (discard) return discard();
          current = { ...current, status: DISCARDED };
          listed = false;
          return HttpResponse.json({
            id: String(params.id),
            status: DISCARDED,
          });
        },
      ),
    ],
  });
  return { router, discards };
}

function discardedOther() {
  return { ...otherTriage(), status: DISCARDED };
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:pdf-enviado");
  URL.revokeObjectURL = vi.fn();
});

describe("discarding a document", () => {
  it("discards a document waiting for review after the confirmation, and takes it out of the list", async () => {
    const { discards } = renderAt("VENDEDOR", { path: "/importar" });
    await userEvent.click(
      await screen.findByRole("link", { name: "boleto-ficticio.pdf" }),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: "Descartar documento" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Descartar este documento?",
    });
    expect(dialog).toHaveTextContent(CONFIRM_TEXT);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Descartar" }),
    );

    expect(
      await screen.findByText(
        "Descartado por Patrícia Lins em 11/12/2026 às 17:00.",
      ),
    ).toBeInTheDocument();
    expect(discards).toEqual([OTHER_ID]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Encaminhar" }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("link", { name: "Voltar para a triagem" }),
    );
    expect(
      await screen.findByText("Nenhum documento enviado ainda."),
    ).toBeInTheDocument();
  });

  it("lets the manager discard too", async () => {
    const { discards } = renderAt("GERENTE");

    await userEvent.click(
      await screen.findByRole("button", { name: "Descartar documento" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Descartar",
      }),
    );

    expect(
      await screen.findByText(
        "Descartado por Patrícia Lins em 11/12/2026 às 17:00.",
      ),
    ).toBeInTheDocument();
    expect(discards).toEqual([OTHER_ID]);
  });

  it("sends nothing when the person cancels", async () => {
    const { discards } = renderAt("VENDEDOR");

    await userEvent.click(
      await screen.findByRole("button", { name: "Descartar documento" }),
    );
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Cancelar",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(discards).toEqual([]);
    expect(screen.getByRole("button", { name: "Encaminhar" })).toBeEnabled();
  });

  it.each([
    ["an illegible file", illegibleTriage()],
    [
      "a forwarded document",
      {
        ...otherTriage(),
        status: { kind: "forwarded", label: "Encaminhado para o financeiro" },
      },
    ],
  ])("offers the discard for %s", async (_name, triage) => {
    renderAt("VENDEDOR", {
      path: `/importar/${String(triage.id)}`,
      triage,
    });

    expect(
      await screen.findByRole("button", { name: "Descartar documento" }),
    ).toBeInTheDocument();
  });

  it.each([
    [
      "a draft",
      orderTriage({
        status: { kind: "draft_created", label: "Rascunho criado: pedido 42" },
      }),
      "Rascunho criado: pedido 42",
    ],
    [
      "a registered contract",
      {
        ...otherTriage(),
        status: { kind: "contract_registered", label: "Contrato cadastrado" },
      },
      "Contrato cadastrado",
    ],
  ])("offers no discard for %s", async (_name, triage, label) => {
    renderAt("VENDEDOR", {
      path: `/importar/${String(triage.id)}`,
      triage,
    });

    expect(await screen.findByText(label)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Descartar documento" }),
    ).not.toBeInTheDocument();
  });

  it("shows the API's sentence when it refuses the discard", async () => {
    renderAt("VENDEDOR", {
      discard: () =>
        HttpResponse.json(
          {
            status: 409,
            detail:
              "Este documento já virou rascunho ou contrato e não pode ser descartado.",
          },
          { status: 409 },
        ),
    });

    await userEvent.click(
      await screen.findByRole("button", { name: "Descartar documento" }),
    );
    const dialog = screen.getByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Descartar" }),
    );

    expect(
      await within(dialog).findByText(
        "Este documento já virou rascunho ou contrato e não pode ser descartado.",
      ),
    ).toBeInTheDocument();
  });

  it("says when the discard fails, without the sentence of other errors", async () => {
    renderAt("VENDEDOR", {
      discard: () =>
        HttpResponse.json(
          { status: 500, detail: "Erro interno do servidor." },
          { status: 500 },
        ),
    });

    await userEvent.click(
      await screen.findByRole("button", { name: "Descartar documento" }),
    );
    const dialog = screen.getByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Descartar" }),
    );

    expect(
      await within(dialog).findByText(
        "Não foi possível descartar. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText("Erro interno do servidor."),
    ).not.toBeInTheDocument();
  });
});

describe("a discarded document", () => {
  it("shows who discarded it and when, with no action", async () => {
    renderAt("VENDEDOR", { triage: discardedOther() });

    expect(
      await screen.findByText(
        "Descartado por Patrícia Lins em 11/12/2026 às 17:00.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Descartado")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar para a triagem" }),
    ).toHaveAttribute("href", "/importar");
    expect(
      screen.queryByRole("button", { name: "Encaminhar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Descartar documento" }),
    ).not.toBeInTheDocument();
  });

  it("shows no draft for a discarded order", async () => {
    renderAt("VENDEDOR", {
      path: `/importar/${TRIAGE_ID}`,
      triage: orderTriage({ status: DISCARDED }),
    });

    await screen.findByText(
      "Descartado por Patrícia Lins em 11/12/2026 às 17:00.",
    );
    expect(
      screen.queryByRole("button", { name: "Criar rascunho" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("table", { name: /Itens lidos/ }),
    ).not.toBeInTheDocument();
  });

  it("shows no link of an illegible file once discarded", async () => {
    renderAt("VENDEDOR", {
      path: `/importar/${TRIAGE_ID}`,
      triage: { ...illegibleTriage(), status: DISCARDED },
    });

    await screen.findByText(
      "Descartado por Patrícia Lins em 11/12/2026 às 17:00.",
    );
    expect(
      screen.queryByRole("link", { name: "Enviar outro documento" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Montar pedido manualmente" }),
    ).not.toBeInTheDocument();
  });

  it("leaves out the name when that user no longer exists", async () => {
    renderAt("VENDEDOR", {
      triage: {
        ...otherTriage(),
        status: { ...DISCARDED, discardedBy: null },
      },
    });

    expect(
      await screen.findByText("Descartado em 11/12/2026 às 17:00."),
    ).toBeInTheDocument();
  });
});
