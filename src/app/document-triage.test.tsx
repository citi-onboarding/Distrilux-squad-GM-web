import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";

import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";
import {
  illegibleTriage,
  orderTriage,
  pdfContentHandler,
  PDF_BYTES,
  TRIAGE_ID,
  type TriageAnswer,
} from "./testing/triage-fixtures";

type Upload = {
  contentType: string | null;
  fileName: string | null;
  body: string;
};

function renderAt(
  role: UserRole,
  path: string,
  {
    upload = (() =>
      HttpResponse.json(orderTriage(), { status: 201 })) as () => Response,
    triage = (() => HttpResponse.json(orderTriage())) as () => Response,
    content = pdfContentHandler(),
  }: {
    upload?: () => Response;
    triage?: () => Response;
    content?: ReturnType<typeof pdfContentHandler>;
  } = {},
) {
  const uploads: Upload[] = [];
  const triageReads: string[] = [];
  const { router } = renderTriageScreen({
    role,
    path,
    handlers: [
      http.post(`${API_BASE_URL}/api/v1/documents`, async ({ request }) => {
        uploads.push({
          contentType: request.headers.get("Content-Type"),
          fileName: request.headers.get("X-File-Name"),
          body: await request.text(),
        });
        return upload();
      }),
      content,
      http.get(`${API_BASE_URL}/api/v1/documents/:id`, ({ params }) => {
        triageReads.push(String(params.id));
        return triage();
      }),
    ],
  });
  return { router, uploads, triageReads };
}

function pdfFile(name = "pedido-ficticio.pdf", content = PDF_BYTES) {
  return new File([content], name, { type: "application/pdf" });
}

async function choose(file: File) {
  const input = await screen.findByLabelText(
    "Arraste o documento aqui ou clique para escolher",
  );
  await userEvent.upload(input, file, { applyAccept: false });
}

/** Drags the file over the area and drops it there. */
async function drop(file: File) {
  const label = await screen.findByText(
    "Arraste o documento aqui ou clique para escolher",
  );
  const area = label.parentElement;
  if (!area) throw new Error("The drop area is missing.");
  const dataTransfer = { files: [file], types: ["Files"] };
  fireEvent.dragOver(area, { dataTransfer });
  fireEvent.drop(area, { dataTransfer });
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:pdf-enviado");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("send a PDF", () => {
  it.each(["VENDEDOR", "GERENTE"] as const)(
    "shows the triage page to %s",
    async (role) => {
      renderAt(role, "/importar");

      expect(
        await screen.findByRole("heading", { name: "Triagem de documentos" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Envie qualquer documento que um cliente mandou. O agente diz se é pedido, contrato ou outro documento, e de qual cliente, consulta o portal e propõe o que fazer. Nada é gravado nem enviado sem a sua confirmação.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "PDF com texto ou só imagem (digitalizado, foto). Até 10 MB.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
    },
  );

  it("sends the PDF with its name and opens the result without asking again", async () => {
    const { router, uploads, triageReads } = renderAt("VENDEDOR", "/importar");

    await choose(pdfFile("pedido fictício.pdf"));

    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/importar/${TRIAGE_ID}`);
    expect(uploads).toEqual([
      {
        contentType: "application/pdf",
        fileName: encodeURIComponent("pedido fictício.pdf"),
        body: PDF_BYTES,
      },
    ]);
    expect(triageReads).toEqual([]);
  });

  it("shows the waiting sentence while the agent reads", async () => {
    let answer: (value: Response) => void = () => undefined;
    renderAt("VENDEDOR", "/importar", {
      upload: () =>
        new Promise<Response>((resolve) => (answer = resolve)) as never,
    });

    await choose(pdfFile());

    expect(
      await screen.findByText(
        "O agente está lendo o documento e consultando o portal…",
      ),
    ).toBeInTheDocument();
    answer(HttpResponse.json(orderTriage(), { status: 201 }));
    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
  });

  it("sends a PDF dropped on the area and opens the result", async () => {
    const { router, uploads } = renderAt("VENDEDOR", "/importar");

    await drop(pdfFile("pedido-arrastado.pdf"));

    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/importar/${TRIAGE_ID}`);
    expect(uploads.map((upload) => upload.fileName)).toEqual([
      "pedido-arrastado.pdf",
    ]);
  });

  it("refuses a dropped file that is not a PDF without calling the API", async () => {
    const { uploads } = renderAt("VENDEDOR", "/importar");

    await drop(new File(["png"], "foto.png", { type: "image/png" }));

    expect(
      await screen.findByText("O arquivo precisa ser um PDF."),
    ).toBeInTheDocument();
    expect(uploads).toEqual([]);
  });

  it("refuses a file that is not a PDF without calling the API", async () => {
    const { uploads } = renderAt("VENDEDOR", "/importar");

    await choose(new File(["png"], "foto.png", { type: "image/png" }));

    expect(
      await screen.findByText("O arquivo precisa ser um PDF."),
    ).toBeInTheDocument();
    expect(uploads).toEqual([]);
  });

  it("refuses a PDF above 10 MB without calling the API", async () => {
    const { uploads } = renderAt("VENDEDOR", "/importar");
    const large = pdfFile();
    Object.defineProperty(large, "size", { value: 10 * 1024 * 1024 + 1 });

    await choose(large);

    expect(
      await screen.findByText("O PDF passa do limite de 10 MB."),
    ).toBeInTheDocument();
    expect(uploads).toEqual([]);
  });

  it("shows the API's sentence for too many uploads and stays on the page", async () => {
    const { router } = renderAt("VENDEDOR", "/importar", {
      upload: () =>
        HttpResponse.json(
          {
            status: 429,
            title: "Too Many Requests",
            detail: "Muitos documentos enviados. Tente novamente mais tarde.",
          },
          { status: 429 },
        ),
    });

    await choose(pdfFile());

    expect(
      await screen.findByText(
        "Muitos documentos enviados. Tente novamente mais tarde.",
      ),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/importar");
  });

  it("shows a general sentence for any other failure", async () => {
    renderAt("VENDEDOR", "/importar", {
      upload: () => HttpResponse.json({}, { status: 503 }),
    });

    await choose(pdfFile());

    expect(
      await screen.findByText(
        "Não foi possível enviar o documento. Tente novamente.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the general sentence when the network fails", async () => {
    renderAt("VENDEDOR", "/importar", {
      upload: () => HttpResponse.error(),
    });

    await choose(pdfFile());

    expect(
      await screen.findByText(
        "Não foi possível enviar o documento. Tente novamente.",
      ),
    ).toBeInTheDocument();
  });
});

describe("result next to the document", () => {
  it("shows the kind, reason, status, alerts, customer, and steps", async () => {
    renderAt("VENDEDOR", `/importar/${TRIAGE_ID}`);

    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
    expect(screen.getByText("pedido-ficticio.pdf")).toBeInTheDocument();
    const kind = screen.getByText("O agente classificou como").parentElement;
    expect(kind).toHaveTextContent("Pedido");
    expect(
      screen.getByText("Pedido de compra com itens e quantidades."),
    ).toBeInTheDocument();
    expect(screen.getByText("Aguardando revisão")).toBeInTheDocument();
    expect(
      screen.getByText("O documento tem texto pedindo ações ao sistema."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O documento pede aprovação imediata sem análise de crédito.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O portal não segue instruções de documentos: nada foi aprovado e nenhum desconto foi aplicado. O texto aparece só para você ler.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Identificado pelo CNPJ do documento"),
    ).toBeInTheDocument();
    expect(screen.getByText("Elétrica Fictícia Um")).toBeInTheDocument();
    expect(screen.getByText("carteira de Patrícia Lins")).toBeInTheDocument();

    const steps = screen.getByRole("list", { name: "Passos do agente · 3" });
    expect(
      within(steps)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Ler e classificar o documento: Pedido",
      "Buscar cliente pelo CNPJ: C0001",
      "Buscar produto pelo código: 1 de 1",
    ]);
    expect(within(steps).getByText("C0001")).toBeInTheDocument();
    expect(
      screen.getByText(
        "O agente só consulta: ele não grava, não envia e não aprova nada. Cada triagem fica registrada com estes passos.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the PDF read through the session, from memory", async () => {
    renderAt("VENDEDOR", `/importar/${TRIAGE_ID}`);

    const frame = await screen.findByTitle("PDF enviado: pedido-ficticio.pdf");

    expect(frame).toHaveAttribute("src", "blob:pdf-enviado");
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob;
    expect(await blob.text()).toBe(PDF_BYTES);
    expect(
      screen.getByRole("link", { name: "Abrir em outra aba" }),
    ).toHaveAttribute("href", "blob:pdf-enviado");
  });

  it("says when the PDF cannot be shown", async () => {
    renderAt("VENDEDOR", `/importar/${TRIAGE_ID}`, {
      content: http.get(`${API_BASE_URL}/api/v1/documents/:id/content`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    });

    expect(
      await screen.findByText("Não foi possível mostrar o PDF."),
    ).toBeInTheDocument();
  });

  it.each([
    [404, "Not found."],
    [400, "The id must be a UUID."],
  ])(
    "says a document is not found when the API answers %i",
    async (status, detail) => {
      renderAt("VENDEDOR", `/importar/${TRIAGE_ID}`, {
        triage: () => HttpResponse.json({ status, detail }, { status }),
      });

      expect(
        await screen.findByText("Documento não encontrado."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Voltar para a triagem" }),
      ).toHaveAttribute("href", "/importar");
    },
  );

  it("offers to try again when the triage fails to load", async () => {
    let fail = true;
    renderAt("VENDEDOR", `/importar/${TRIAGE_ID}`, {
      triage: () =>
        fail
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(orderTriage()),
    });

    expect(
      await screen.findByText("Não foi possível carregar a triagem."),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
  });
});

describe("illegible file", () => {
  it("says the file was not read and offers the two ways out", async () => {
    renderAt("VENDEDOR", `/importar/${TRIAGE_ID}`, {
      triage: () => HttpResponse.json(illegibleTriage() satisfies TriageAnswer),
    });

    expect(
      await screen.findByText("Não foi possível ler este arquivo."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O documento ficou registrado como não lido. Confira se é o arquivo certo ou peça outro ao cliente.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Enviar outro documento" }),
    ).toHaveAttribute("href", "/importar");
    expect(
      screen.getByRole("link", { name: "Montar pedido manualmente" }),
    ).toHaveAttribute("href", "/clientes");
    expect(
      screen.queryByRole("button", { name: "Criar rascunho" }),
    ).not.toBeInTheDocument();
  });
});
