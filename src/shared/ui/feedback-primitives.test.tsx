import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Badge } from "./badge";
import { Banner } from "./banner";
import { ProgressBar } from "./progress-bar";
import { Spinner } from "./spinner";
import { SyncStatus } from "./sync-status";
import { Toast } from "./toast";

describe("feedback primitives", () => {
  it("renders Badge across all documented semantic tones", () => {
    render(
      <div>
        <Badge tone="neutral">Rascunho</Badge>
        <Badge tone="info">Enviando</Badge>
        <Badge tone="success">Ativo</Badge>
        <Badge tone="warning">Em aberto</Badge>
        <Badge tone="danger">Vencido</Badge>
      </div>,
    );

    expect(screen.getByText("Rascunho")).toBeInTheDocument();
    expect(screen.getByText("Enviando")).toBeInTheDocument();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByText("Em aberto")).toBeInTheDocument();
    expect(screen.getByText("Vencido")).toBeInTheDocument();
  });

  it("uses role alert for danger/warning banners and status for info/success banners", () => {
    render(
      <div>
        <Banner tone="danger" title="Erro de envio.">
          O ERP não respondeu.
        </Banner>
        <Banner tone="success" action={<button type="button">Ver</button>}>
          Sincronização concluída.
        </Banner>
        <Banner tone="info">Itens vindos do documento.</Banner>
      </div>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Erro de envio.O ERP não respondeu.",
    );
    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Ver" })).toBeInTheDocument();
  });

  it("clamps ProgressBar values and exposes ARIA progressbar semantics", () => {
    render(
      <div>
        <ProgressBar
          value={140}
          max={100}
          label="Uso do limite"
          tone="warning"
          size="md"
        />
        <ProgressBar value={-10} max={0} label="Progresso mínimo" />
      </div>,
    );

    const high = screen.getByRole("progressbar", { name: "Uso do limite" });
    expect(high).toHaveAttribute("aria-valuenow", "100");
    expect(high).toHaveAttribute("aria-valuemax", "100");

    const low = screen.getByRole("progressbar", { name: "Progresso mínimo" });
    expect(low).toHaveAttribute("aria-valuenow", "0");
    expect(low).toHaveAttribute("aria-valuemax", "100");
  });

  it("renders Spinner with optional accessible status label", () => {
    const { rerender } = render(<Spinner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    rerender(<Spinner size="md" label="Carregando dados" />);
    expect(
      screen.getByRole("status", { name: "Carregando dados" }),
    ).toBeInTheDocument();
  });

  it("announces online and offline ERP SyncStatus in Portuguese", () => {
    const { rerender } = render(
      <SyncStatus status="online" syncedAt="14:02" />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sincronizado com o ERP às 14:02",
    );

    rerender(<SyncStatus status="offline" syncedAt="13:02" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "ERP fora do ar · dados das 13:02",
    );

    rerender(<SyncStatus status="pending" />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Aguardando a primeira sincronização com o ERP",
    );
  });

  it("renders Toast only when a message exists and supports dismissal", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    const { rerender } = render(<Toast message={null} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    rerender(<Toast message="Pedido salvo." onDismiss={onDismiss} />);
    expect(screen.getByRole("status")).toHaveTextContent("Pedido salvo.");

    await user.click(screen.getByRole("button", { name: "Dispensar aviso" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
