import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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

const BREAKERS = [
  "Lendo o PDF",
  "Classificando",
  "Procurando o cliente",
  "Casando os produtos",
];

function breakerStates() {
  const board = screen.getByRole("group", { name: "Quadro de triagem" });
  return within(board)
    .getAllByRole("listitem")
    .map((item) => item.querySelector("[data-breaker]")?.textContent);
}

function pendingUpload() {
  let answer: (value: Response) => void = () => undefined;
  const upload = () =>
    new Promise<Response>((resolve) => (answer = resolve)) as never;
  return { upload, answer: (value: Response) => answer(value) };
}

describe("triage breaker board", () => {
  it("shows the board, with every breaker working, while the agent reads", async () => {
    const pending = pendingUpload();
    renderAt("VENDEDOR", "/importar", { upload: pending.upload });

    await choose(pdfFile("pedido-ficticio.pdf"));

    const board = await screen.findByRole("group", {
      name: "Quadro de triagem",
    });
    expect(within(board).getByText("pedido-ficticio.pdf")).toBeInTheDocument();
    expect(breakerStates()).toEqual(
      BREAKERS.map((name) => `${name}: em andamento`),
    );
    expect(within(board).getByText("00:00")).toBeInTheDocument();
    expect(
      screen.getByText(
        "O agente está lendo o documento e consultando o portal…",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Arraste o documento aqui ou clique para escolher"),
    ).not.toBeInTheDocument();
    pending.answer(HttpResponse.json(orderTriage(), { status: 201 }));
    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
  });

  it("adds the reassuring sentence from 30 seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const pending = pendingUpload();
      renderAt("VENDEDOR", "/importar", { upload: pending.upload });
      await choose(pdfFile());
      await screen.findByRole("group", { name: "Quadro de triagem" });
      const calm =
        "Documentos com muitas páginas demoram um pouco mais. Pode esperar com calma: nada é gravado nem enviado sem você conferir.";

      await act(() => vi.advanceTimersByTimeAsync(29_000));
      expect(screen.queryByText(calm)).not.toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(screen.getByText("00:30")).toBeInTheDocument();
      expect(screen.getByText(calm)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("trips the board on a failure and offers two ways forward", async () => {
    renderAt("VENDEDOR", "/importar", {
      upload: () => HttpResponse.json({}, { status: 503 }),
    });

    await choose(pdfFile());

    expect(
      await screen.findByRole("heading", {
        name: "Não foi possível ler o documento",
      }),
    ).toBeInTheDocument();
    expect(breakerStates()).toEqual(
      BREAKERS.map((name) => `${name}: desarmou`),
    );
    expect(screen.getByText("Disjuntor desarmou")).toBeInTheDocument();
    expect(
      screen.getByText("Não foi possível enviar o documento. Tente novamente."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar de novo" }),
    ).toHaveFocus();
    expect(
      screen.getByRole("link", { name: "Montar o pedido à mão" }),
    ).toHaveAttribute("href", "/pedidos/novo");
  });

  it("sends the same file again on Tentar de novo", async () => {
    let calls = 0;
    const { router, uploads } = renderAt("VENDEDOR", "/importar", {
      upload: () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({}, { status: 503 })
          : HttpResponse.json(orderTriage(), { status: 201 });
      },
    });
    await choose(pdfFile("pedido-de-novo.pdf"));
    const retry = await screen.findByRole("button", { name: "Tentar de novo" });

    await userEvent.click(retry);

    expect(
      await screen.findByRole("heading", { name: "Resultado da triagem" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/importar/${TRIAGE_ID}`);
    expect(uploads.map((upload) => upload.fileName)).toEqual([
      "pedido-de-novo.pdf",
      "pedido-de-novo.pdf",
    ]);
  });

  it("starts the timer again at 00:00 on Tentar de novo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      let calls = 0;
      let fail: (value: Response) => void = () => undefined;
      renderAt("VENDEDOR", "/importar", {
        upload: () => {
          calls += 1;
          return (
            calls === 1
              ? new Promise<Response>((resolve) => (fail = resolve))
              : new Promise<Response>(() => undefined)
          ) as never;
        },
      });
      await choose(pdfFile());
      await screen.findByRole("group", { name: "Quadro de triagem" });
      await act(() => vi.advanceTimersByTimeAsync(5_000));
      expect(screen.getByText("00:05")).toBeInTheDocument();
      fail(HttpResponse.json({}, { status: 503 }));
      const retry = await screen.findByRole("button", {
        name: "Tentar de novo",
      });

      await userEvent.click(retry);

      expect(await screen.findByText("00:00")).toBeInTheDocument();
      expect(breakerStates()).toEqual(
        BREAKERS.map((name) => `${name}: em andamento`),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes back to the drop area to choose another file", async () => {
    const { uploads } = renderAt("VENDEDOR", "/importar", {
      upload: () =>
        HttpResponse.json(
          {
            status: 415,
            title: "Unsupported Media Type",
            detail: "O arquivo enviado não é um PDF válido.",
          },
          { status: 415 },
        ),
    });
    await choose(pdfFile("quebrado.pdf"));
    await screen.findByRole("button", { name: "Tentar de novo" });

    await userEvent.click(
      screen.getByRole("button", { name: "Escolher outro arquivo" }),
    );

    expect(
      screen.queryByRole("group", { name: "Quadro de triagem" }),
    ).not.toBeInTheDocument();
    await choose(pdfFile("outro.pdf"));
    await waitFor(() =>
      expect(uploads.map((upload) => upload.fileName)).toEqual([
        "quebrado.pdf",
        "outro.pdf",
      ]),
    );
  });

  it("keeps the drop area, without a board, for a refused file", async () => {
    renderAt("VENDEDOR", "/importar");

    await choose(new File(["png"], "foto.png", { type: "image/png" }));

    expect(
      await screen.findByText("O arquivo precisa ser um PDF."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Quadro de triagem" }),
    ).not.toBeInTheDocument();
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
