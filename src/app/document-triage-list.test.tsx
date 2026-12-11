import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";

import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";
import {
  listedTriage,
  orderTriage,
  PDF_BYTES,
} from "./testing/triage-fixtures";

const DRAFTED = listedTriage({
  id: "00000000-0000-4000-8000-0000000000d2",
  fileName: "pedido-antigo.pdf",
  uploadedAt: "2026-12-10T12:00:00.000Z",
  status: { kind: "draft_created", label: "Rascunho criado: pedido 42" },
});
const WAITING = listedTriage({
  kind: "other",
  customer: null,
  fileName: "boleto-ficticio.pdf",
  uploadedBy: {
    id: "00000000-0000-4000-8000-000000000011",
    nome: "Juliana Freitas",
  },
});

function renderList(
  role: UserRole,
  answer: () => Response = () =>
    HttpResponse.json({ documents: [WAITING, DRAFTED] }),
) {
  let listReads = 0;
  const { router } = renderTriageScreen({
    role,
    path: "/importar",
    handlers: [
      http.get(`${API_BASE_URL}/api/v1/documents`, () => {
        listReads += 1;
        return answer();
      }),
      http.post(`${API_BASE_URL}/api/v1/documents`, () =>
        HttpResponse.json(orderTriage(), { status: 201 }),
      ),
    ],
  });
  return { router, listReads: () => listReads };
}

async function findList() {
  return screen.findByRole("table", { name: "Triagens recentes" });
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:pdf-enviado");
  URL.revokeObjectURL = vi.fn();
});

describe("recent triages", () => {
  it("shows a seller's triages in the API's order, with their status", async () => {
    renderList("VENDEDOR");

    const table = await findList();
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toEqual([
      "Documento",
      "Enviado em",
      "Tipo",
      "Cliente",
      "Situação",
    ]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("boleto-ficticio.pdf");
    expect(rows[0]).toHaveTextContent("11/12/2026 às 10:05");
    expect(rows[0]).toHaveTextContent("Outro documento");
    expect(rows[0]).toHaveTextContent("—");
    expect(rows[0]).toHaveTextContent("Aguardando revisão");
    expect(rows[1]).toHaveTextContent("Elétrica Fictícia Um");
    expect(rows[1]).toHaveTextContent("Rascunho criado: pedido 42");
    expect(
      within(rows[1] as HTMLElement).getByRole("link", {
        name: "pedido-antigo.pdf",
      }),
    ).toHaveAttribute("href", "/importar/00000000-0000-4000-8000-0000000000d2");
  });

  it("shows the sender to a manager", async () => {
    renderList("GERENTE");

    const table = await findList();
    expect(
      within(table).getByRole("columnheader", { name: "Enviado por" }),
    ).toBeInTheDocument();
    expect(within(table).getByText("Juliana Freitas")).toBeInTheDocument();
  });

  it("says when nothing was sent yet", async () => {
    renderList("VENDEDOR", () => HttpResponse.json({ documents: [] }));

    expect(
      await screen.findByText("Nenhum documento enviado ainda."),
    ).toBeInTheDocument();
  });

  it("offers to try again when the list fails", async () => {
    let fail = true;
    renderList("VENDEDOR", () =>
      fail
        ? HttpResponse.json({}, { status: 500 })
        : HttpResponse.json({ documents: [WAITING] }),
    );

    expect(
      await screen.findByText("Não foi possível carregar as triagens."),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(await findList()).toBeInTheDocument();
  });

  it("asks for the list again after a new upload", async () => {
    const { router, listReads } = renderList("VENDEDOR");
    await findList();
    const before = listReads();

    await userEvent.upload(
      screen.getByLabelText("Arraste o documento aqui ou clique para escolher"),
      new File([PDF_BYTES], "novo.pdf", { type: "application/pdf" }),
    );
    await screen.findByRole("heading", { name: "Resultado da triagem" });
    await router.navigate("/importar");
    await findList();

    expect(listReads()).toBeGreaterThan(before);
  });
});
