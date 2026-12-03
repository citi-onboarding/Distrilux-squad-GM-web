import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { AppShell } from "./app-shell";
import { BrandMark } from "./brand-mark";
import { Card } from "./card";
import { DescriptionList } from "./description-list";
import { Dialog } from "./dialog";
import { KpiCard } from "./kpi-card";
import { PageHeader } from "./page-header";
import { SegmentedControl } from "./segmented-control";
import { Tabs } from "./tabs";
import { Timeline } from "./timeline";

describe("layout, navigation, and overlay primitives", () => {
  it("switches Tabs by click and keyboard arrow keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const items = [
      { id: "week", label: "Semana", content: <p>Conteúdo semana</p> },
      { id: "overdue", label: "Clientes em atraso", content: <p>Atrasos</p> },
      { id: "monthly", label: "Evolução mensal", content: <p>Mensal</p> },
    ] as const;

    render(
      <Tabs
        ariaLabel="Visões do painel"
        items={items}
        activeId="week"
        onChange={onChange}
      />,
    );

    const weekTab = screen.getByRole("tab", { name: "Semana" });
    expect(weekTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Conteúdo semana");

    await user.click(screen.getByRole("tab", { name: "Clientes em atraso" }));
    expect(onChange).toHaveBeenCalledWith("overdue");

    weekTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("overdue");

    await user.keyboard("{End}");
    expect(onChange).toHaveBeenCalledWith("monthly");

    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenCalledWith("week");

    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenCalledWith("monthly");
  });

  it("updates SegmentedControl pressed state and forwards selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SegmentedControl
        ariaLabel="Estado do ERP"
        value="online"
        onChange={onChange}
        options={[
          { value: "online", label: "No ar" },
          { value: "offline", label: "Fora do ar" },
        ]}
      />,
    );

    expect(screen.getByRole("button", { name: "No ar" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Fora do ar" }));
    expect(onChange).toHaveBeenCalledWith("offline");
  });

  it("opens Dialog with modal semantics and closes via Escape, button, or overlay", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <Dialog open={false} onClose={onClose} title="Recusar pedido">
        <p>Corpo</p>
      </Dialog>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <Dialog
        open
        onClose={onClose}
        title="Recusar pedido"
        description="O vendedor vai ver o motivo."
        footer={<button type="button">Confirmar</button>}
      >
        <p>Corpo do diálogo</p>
      </Dialog>,
    );

    const dialog = screen.getByRole("dialog", { name: "Recusar pedido" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("O vendedor vai ver o motivo.");

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Fechar janela" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("moves focus into Dialog on open and restores focus to trigger on close", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <div>
        <button type="button">Abrir modal</button>
        <Dialog open={false} onClose={() => undefined} title="Confirmar envio">
          <p>Conteúdo</p>
        </Dialog>
      </div>,
    );

    const trigger = screen.getByRole("button", { name: "Abrir modal" });
    trigger.focus();
    expect(trigger).toHaveFocus();

    rerender(
      <div>
        <button type="button">Abrir modal</button>
        <Dialog open onClose={() => undefined} title="Confirmar envio">
          <p>Conteúdo</p>
        </Dialog>
      </div>,
    );

    const dialog = screen.getByRole("dialog", { name: "Confirmar envio" });
    expect(dialog).toHaveFocus();

    await user.keyboard("{Escape}");

    rerender(
      <div>
        <button type="button">Abrir modal</button>
        <Dialog open={false} onClose={() => undefined} title="Confirmar envio">
          <p>Conteúdo</p>
        </Dialog>
      </div>,
    );

    expect(trigger).toHaveFocus();
  });

  it("keeps focus inside a controlled input in Dialog when parent re-renders with inline onClose", async () => {
    const user = userEvent.setup();

    function ControlledDialogHarness() {
      const [open, setOpen] = useState(true);
      const [reason, setReason] = useState("");

      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Abrir recusa
          </button>
          <Dialog
            open={open}
            onClose={() => setOpen(false)}
            title="Recusar pedido"
          >
            <label htmlFor="refusal-reason">Motivo da recusa</label>
            <input
              id="refusal-reason"
              type="text"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Dialog>
        </div>
      );
    }

    render(<ControlledDialogHarness />);

    const input = screen.getByLabelText("Motivo da recusa");
    await user.click(input);
    await user.type(input, "abc");

    expect(input).toHaveValue("abc");
    expect(input).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("traps Tab and Shift+Tab focus within Dialog", async () => {
    const user = userEvent.setup();

    render(
      <div>
        <button type="button">Ação externa</button>
        <Dialog
          open
          onClose={() => undefined}
          title="Justificativa"
          footer={
            <>
              <button type="button">Cancelar</button>
              <button type="button">Confirmar</button>
            </>
          }
        >
          <label htmlFor="dialog-note">Observação</label>
          <input id="dialog-note" type="text" />
        </Dialog>
      </div>,
    );

    const dialog = screen.getByRole("dialog", { name: "Justificativa" });
    const closeButton = screen.getByRole("button", { name: "Fechar janela" });
    const noteInput = screen.getByLabelText("Observação");
    const cancelButton = screen.getByRole("button", { name: "Cancelar" });
    const confirmButton = screen.getByRole("button", { name: "Confirmar" });

    expect(dialog).toHaveFocus();

    await user.tab({ shift: true });
    expect(confirmButton).toHaveFocus();

    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(confirmButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(cancelButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(noteInput).toHaveFocus();

    await user.tab({ shift: true });
    expect(closeButton).toHaveFocus();
  });

  it("renders Timeline entries with transitions, timestamps, and optional notes", () => {
    render(
      <Timeline
        items={[
          {
            id: "1",
            title: "Enviado ao ERP",
            previousLabel: "de Rascunho",
            timestamp: "19/11/2026 14:02",
            actor: "Sistema",
            note: "Nº ERP 40182",
            tone: "success",
          },
          {
            id: "2",
            title: "Rascunho",
            timestamp: "19/11/2026 13:50",
            actor: "Patrícia Lins",
          },
        ]}
      />,
    );

    expect(screen.getByText("Enviado ao ERP")).toBeInTheDocument();
    expect(screen.getByText("de Rascunho")).toBeInTheDocument();
    expect(screen.getByText("Nº ERP 40182")).toBeInTheDocument();
    expect(
      screen.getByText("19/11/2026 13:50 · Patrícia Lins"),
    ).toBeInTheDocument();
  });

  it("renders KpiCard statically, featured, and as an interactive button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <div>
        <KpiCard
          label="Faturamento da semana"
          value="R$ 420.000"
          supportingText="Títulos emitidos"
          featured
        />
        <KpiCard
          label="Clientes em atraso"
          value="7"
          supportingText="Ver a lista"
          supportingTone="info"
          onClick={onClick}
        />
      </div>,
    );

    expect(screen.getByText("R$ 420.000")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Clientes em atraso/i }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders Card variants, DescriptionList em-dash fallback, BrandMark, and PageHeader", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();

    render(
      <MemoryRouter>
        <BrandMark size="md" subtitle="Distribuidora de materiais elétricos" />
        <PageHeader
          kicker="Ficha"
          title="Elétrica Suape"
          subtitle="Recife / PE"
          backLabel="Clientes"
          onBack={onBack}
          actions={<button type="button">Atualizar</button>}
        />
        <Card
          title="Resumo"
          titleStyle="kicker"
          description="Dados do ERP"
          variant="elevated"
        >
          <DescriptionList
            columns={2}
            items={[
              { label: "Código", value: "C0001", mono: true },
              { label: "Observação", value: "" },
              { label: "Limite", value: "R$ 97.000,00", numeric: true },
            ]}
          />
        </Card>
        <Card variant="warning" padding="none">
          <p>Aviso sem título</p>
        </Card>
      </MemoryRouter>,
    );

    expect(screen.getByText("DistriLux")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Elétrica Suape" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Resumo" })).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clientes" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("renders AppShell navigation, offline banner, and sign-out action", async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();
    const onActionClick = vi.fn();

    render(
      <MemoryRouter>
        <AppShell
          dateLabel="Terça-feira, 1 de dezembro de 2026"
          syncStatus="offline"
          syncedAt="13:02"
          offlineNotice="O ERP está fora do ar. Exibindo dados sincronizados."
          navItems={[
            { id: "home", label: "Início", to: "/", active: true },
            {
              id: "queue",
              label: "Fila do financeiro",
              badge: "3",
              onClick: onActionClick,
            },
          ]}
          user={{
            name: "Patrícia Lins",
            role: "Vendedora",
            initials: "PL",
            onSignOut,
          }}
        >
          <h1>Conteúdo principal</h1>
        </AppShell>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", { name: "Menu principal" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "O ERP está fora do ar.",
    );

    await user.click(
      screen.getByRole("button", { name: /Fila do financeiro/i }),
    );
    expect(onActionClick).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Sair" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("disables the AppShell Sair button while sign-out is in flight", () => {
    render(
      <MemoryRouter>
        <AppShell
          navItems={[{ id: "clientes", label: "Clientes", to: "/clientes" }]}
          user={{
            name: "Patrícia Lins",
            role: "Vendedor",
            initials: "PL",
            onSignOut: () => undefined,
            signOutDisabled: true,
          }}
        >
          <h1>Clientes</h1>
        </AppShell>
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Sair" })).toBeDisabled();
    const mobileSelect = screen.getByRole("combobox", {
      name: "Navegação do portal",
    });
    const signOutOption = mobileSelect.querySelector(
      'option[value="__sign_out__"]',
    );
    expect(signOutOption).toBeDisabled();
  });

  it("navigates routes, triggers callbacks, and signs out from the 390px mobile navigation selector", async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();
    const onActionClick = vi.fn();

    render(
      <MemoryRouter initialEntries={["/clientes"]}>
        <Routes>
          <Route
            path="/clientes"
            element={
              <AppShell
                syncedAt="14:02"
                navItems={[
                  {
                    id: "clientes",
                    label: "Clientes",
                    to: "/clientes",
                    active: true,
                  },
                  {
                    id: "pedidos",
                    label: "Meus pedidos",
                    to: "/pedidos",
                  },
                  {
                    id: "acao",
                    label: "Ação rápida",
                    onClick: onActionClick,
                  },
                ]}
                user={{
                  name: "Patrícia Lins",
                  role: "Vendedor",
                  initials: "PL",
                  onSignOut,
                }}
              >
                <h1>Lista de clientes</h1>
              </AppShell>
            }
          />
          <Route path="/pedidos" element={<h1>Tela de pedidos</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const mobileSelect = screen.getByRole("combobox", {
      name: "Navegação do portal",
    });
    expect(mobileSelect).toHaveValue("clientes");

    const optionLabels = Array.from(
      mobileSelect.querySelectorAll("option"),
    ).map((option) => option.textContent);
    expect(optionLabels).toEqual([
      "Clientes",
      "Meus pedidos",
      "Ação rápida",
      "Sair",
    ]);

    await user.selectOptions(mobileSelect, "acao");
    expect(onActionClick).toHaveBeenCalledTimes(1);

    await user.selectOptions(mobileSelect, "__sign_out__");
    expect(onSignOut).toHaveBeenCalledTimes(1);

    await user.selectOptions(mobileSelect, "pedidos");
    expect(
      screen.getByRole("heading", { level: 1, name: "Tela de pedidos" }),
    ).toBeInTheDocument();
  });

  it("includes a placeholder option in the mobile navigation selector when no item is active", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/nao-encontrada"]}>
        <Routes>
          <Route
            path="/nao-encontrada"
            element={
              <AppShell
                navItems={[
                  { id: "clientes", label: "Clientes", to: "/clientes" },
                ]}
              >
                <h1>Página não encontrada</h1>
              </AppShell>
            }
          />
          <Route path="/clientes" element={<h1>Clientes destino</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const mobileSelect = screen.getByRole("combobox", {
      name: "Navegação do portal",
    });
    expect(mobileSelect).toHaveValue("");

    await user.selectOptions(mobileSelect, "clientes");
    expect(
      screen.getByRole("heading", { level: 1, name: "Clientes destino" }),
    ).toBeInTheDocument();
  });
});
