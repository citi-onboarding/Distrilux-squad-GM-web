import { useState } from "react";

import { PortalShell } from "@/app/portal-shell";
import { Badge } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";
import { DescriptionList } from "@/shared/ui/description-list";
import { Dialog } from "@/shared/ui/dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { KpiCard } from "@/shared/ui/kpi-card";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { SegmentedControl } from "@/shared/ui/segmented-control";
import { SelectField } from "@/shared/ui/select-field";
import type { SyncStatusState } from "@/shared/ui/sync-status";
import { Tabs } from "@/shared/ui/tabs";
import { TextField } from "@/shared/ui/text-field";
import { TextareaField } from "@/shared/ui/textarea-field";
import { Timeline } from "@/shared/ui/timeline";
import { Toast } from "@/shared/ui/toast";

const swatches = [
  { name: "background", hex: "#081428", className: "bg-background" },
  { name: "background-deep", hex: "#050C18", className: "bg-background-deep" },
  { name: "surface", hex: "#0B1C35", className: "bg-surface" },
  {
    name: "surface-elevated",
    hex: "#0E213D",
    className: "bg-surface-elevated",
  },
  { name: "surface-muted", hex: "#12294A", className: "bg-surface-muted" },
  { name: "brand", hex: "#F2B705", className: "bg-brand" },
  { name: "accent", hex: "#3D7BE0", className: "bg-accent" },
  { name: "success", hex: "#6EE7B0", className: "bg-success" },
  { name: "warning", hex: "#FFC94D", className: "bg-warning" },
  { name: "danger", hex: "#FF9A8F", className: "bg-danger" },
] as const;

type ShowcaseCustomerRow = {
  id: string;
  code: string;
  name: string;
  city: string;
  available: string;
  status: string;
  tone: "success" | "warning" | "danger";
};

const showcaseRows: readonly ShowcaseCustomerRow[] = [
  {
    id: "C0001",
    code: "C0001",
    name: "Elétrica Suape S.A.",
    city: "Feira de Santana / BA",
    available: "R$ 58.143,31",
    status: "Ativo",
    tone: "success",
  },
  {
    id: "C0031",
    code: "C0031",
    name: "Elétrica Arcoverde ME",
    city: "Recife / PE",
    available: "R$ 245.407,75",
    status: "Com vencidos",
    tone: "warning",
  },
  {
    id: "C0006",
    code: "C0006",
    name: "Distribuidora Afogados EIRELI",
    city: "Recife / PE",
    available: "R$ 0,00",
    status: "Bloqueado",
    tone: "danger",
  },
];

const showcaseColumns: readonly DataTableColumn<ShowcaseCustomerRow>[] = [
  { id: "code", header: "Código", tone: "mono", render: (row) => row.code },
  { id: "name", header: "Cliente", render: (row) => row.name },
  { id: "city", header: "Cidade / UF", render: (row) => row.city },
  {
    id: "status",
    header: "Situação",
    render: (row) => <Badge tone={row.tone}>{row.status}</Badge>,
  },
  {
    id: "available",
    header: "Limite disponível",
    align: "right",
    tone: "numeric",
    render: (row) => row.available,
  },
];

export function DesignSystemShowcasePage() {
  const [syncState, setSyncState] = useState<SyncStatusState>("online");
  const [tableState, setTableState] = useState<"data" | "loading" | "empty">(
    "data",
  );
  const [activeTab, setActiveTab] = useState("components");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [note, setNote] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  return (
    <PortalShell
      syncStatus={syncState}
      syncedAt={syncState === "online" ? "14:02" : "13:02"}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          kicker="Padrão visual DistriLux"
          title="Design system"
          subtitle="Paleta dark navy e dourado elétrico, tipografia Barlow + Barlow Semi Condensed e catálogo completo de componentes acessíveis."
          backLabel="Início"
          backTo="/"
          actions={
            <SegmentedControl
              ariaLabel="Simular estado do ERP"
              value={syncState}
              onChange={(value) => {
                if (value === "online" || value === "offline") {
                  setSyncState(value);
                }
              }}
              options={[
                { value: "online", label: "ERP no ar" },
                { value: "offline", label: "ERP fora do ar" },
              ]}
            />
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Faturamento da semana"
            value="R$ 418.900"
            supportingText="Títulos emitidos na semana"
            featured
          />
          <KpiCard
            label="Semana anterior"
            value="R$ 372.400"
            supportingText="▲ 12,5% · +R$ 46.500"
            supportingTone="success"
          />
          <KpiCard
            label="Clientes em atraso"
            value="7"
            supportingText="Ver a lista"
            supportingTone="info"
            onClick={() =>
              setToastMessage("Lista de clientes em atraso selecionada.")
            }
          />
          <KpiCard
            label="Clientes em risco alto"
            value="3"
            supportingText="7 entre alto e médio"
            supportingTone="info"
          />
        </div>

        <Tabs
          ariaLabel="Seções do design system"
          activeId={activeTab}
          onChange={setActiveTab}
          items={[
            {
              id: "components",
              label: "Componentes e ações",
              content: (
                <div className="grid gap-6">
                  <Card title="Botões e ações" titleStyle="kicker">
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        variant="primary"
                        onClick={() => setDialogOpen(true)}
                      >
                        Abrir diálogo modal
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setToastMessage(
                            "Ação registrada com sucesso no portal.",
                          )
                        }
                      >
                        Mostrar aviso flutuante
                      </Button>
                      <Button variant="dark">Encaminhar ao financeiro</Button>
                      <Button variant="ghost">Ação discreta</Button>
                      <Button variant="danger">Recusar pedido</Button>
                      <Button variant="primary" loading>
                        Enviando ao ERP…
                      </Button>
                    </div>
                  </Card>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Card title="Badges e banners" titleStyle="kicker">
                      <div className="mb-4 flex flex-wrap gap-2">
                        <Badge tone="success">Ativo</Badge>
                        <Badge tone="warning">Aguardando financeiro</Badge>
                        <Badge tone="danger">Vencido</Badge>
                        <Badge tone="info">Enviando</Badge>
                        <Badge tone="neutral">Rascunho</Badge>
                      </div>
                      <div className="grid gap-3">
                        <Banner tone="info" title="Triagem concluída.">
                          Os itens do PDF foram conciliados com o catálogo.
                        </Banner>
                        <Banner tone="warning" title="Acima do limite.">
                          Encaminhe ao financeiro com uma justificativa.
                        </Banner>
                        <Banner tone="danger" title="Recusado pelo financeiro.">
                          Cliente possui títulos vencidos há mais de 20 dias.
                        </Banner>
                      </div>
                    </Card>

                    <Card title="Histórico de status" titleStyle="kicker">
                      <Timeline
                        items={[
                          {
                            id: "sent",
                            title: "Enviado ao ERP",
                            previousLabel: "de Aprovado",
                            timestamp: "19/11/2026 14:02",
                            actor: "Sistema",
                            note: "Nº ERP 40182",
                            tone: "success",
                          },
                          {
                            id: "finance",
                            title: "Aguardando financeiro",
                            previousLabel: "de Bloqueado por crédito",
                            timestamp: "19/11/2026 11:20",
                            actor: "Patrícia Lins",
                            note: "Justificativa: obra nova com pagamento garantido em 30 dias.",
                            tone: "warning",
                          },
                          {
                            id: "draft",
                            title: "Rascunho",
                            timestamp: "19/11/2026 11:05",
                            actor: "Patrícia Lins",
                            tone: "neutral",
                          },
                        ]}
                      />
                    </Card>
                  </div>

                  <Card
                    title="Formulários e barras de progresso"
                    titleStyle="kicker"
                  >
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <TextField
                        label="Buscar produto"
                        value={query}
                        onChange={setQuery}
                        placeholder="Ex.: Disjuntor DIN, P00014"
                        helperText="Digite o código ou descrição do produto ativo."
                      />
                      <SelectField
                        label="Status do pedido"
                        value={status}
                        onChange={setStatus}
                        options={[
                          { value: "ALL", label: "Todos os status" },
                          { value: "OPEN", label: "Em aberto" },
                          { value: "SENT", label: "Enviado ao ERP" },
                        ]}
                      />
                    </div>
                    <div className="mt-4">
                      <TextareaField
                        label="Justificativa"
                        value={note}
                        onChange={setNote}
                        placeholder="Descreva o contexto comercial para o financeiro"
                        required
                      />
                    </div>
                    <div className="mt-5 grid gap-3">
                      <ProgressBar
                        value={68}
                        label="Uso normal de crédito"
                        tone="accent"
                        size="md"
                      />
                      <ProgressBar
                        value={94}
                        label="Uso crítico de crédito"
                        tone="warning"
                        size="md"
                      />
                    </div>
                  </Card>

                  <Card
                    title="Tabela, estado vazio e estado de carregamento"
                    titleStyle="kicker"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <SegmentedControl
                        ariaLabel="Estado da tabela de exemplo"
                        value={tableState}
                        onChange={(value) => {
                          if (
                            value === "data" ||
                            value === "loading" ||
                            value === "empty"
                          ) {
                            setTableState(value);
                          }
                        }}
                        options={[
                          { value: "data", label: "Com dados" },
                          { value: "loading", label: "Carregando" },
                          { value: "empty", label: "Vazio" },
                        ]}
                      />
                      <LoadingState
                        variant="inline"
                        message="Exemplo de indicador em linha..."
                      />
                    </div>

                    <DataTable
                      caption="Clientes de exemplo do design system"
                      columns={showcaseColumns}
                      rows={tableState === "data" ? showcaseRows : []}
                      getRowKey={(row) => row.id}
                      onRowClick={(row) =>
                        setToastMessage(`Cliente ${row.name} selecionado.`)
                      }
                      getRowAriaLabel={(row) => `Abrir ${row.name}`}
                      countLabel={
                        tableState === "data"
                          ? `${showcaseRows.length} clientes`
                          : "0 clientes"
                      }
                      loading={tableState === "loading"}
                      loadingMessage="Carregando clientes do ERP..."
                      emptyTitle="Nenhum cliente encontrado"
                      emptyDescription="Ajuste os filtros ou aguarde a próxima sincronização com o ERP."
                      emptyAction={
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setTableState("data")}
                        >
                          Restaurar exemplo
                        </Button>
                      }
                    />

                    <div className="mt-6">
                      <EmptyState
                        title="Fila do financeiro vazia"
                        description="Quando um vendedor encaminhar um pedido barrado por crédito, ele aparecerá aqui."
                      />
                    </div>
                  </Card>
                </div>
              ),
            },
            {
              id: "tokens",
              label: "Tokens e tipografia",
              content: (
                <div className="grid gap-6">
                  <Card title="Paleta de cores" titleStyle="kicker">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {swatches.map((swatch) => (
                        <div
                          key={swatch.name}
                          className="border-border bg-surface-elevated rounded-md border p-3"
                        >
                          <div
                            className={`border-border h-10 w-full rounded-sm border ${swatch.className}`}
                          />
                          <div className="text-ink mt-2 text-xs font-semibold">
                            {swatch.name}
                          </div>
                          <div className="text-ink-muted font-mono text-xs">
                            {swatch.hex}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card title="Escala de dados e leitura" titleStyle="kicker">
                    <DescriptionList
                      columns={3}
                      items={[
                        { label: "Fonte UI", value: "Barlow (400–700)" },
                        {
                          label: "Fonte Display / Numérica",
                          value: "Barlow Semi Condensed (500–700)",
                        },
                        {
                          label: "Identificador Monospace",
                          value: "C0031 · 11.861.671/0001-63",
                          mono: true,
                        },
                      ]}
                    />
                  </Card>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Confirmar ação no portal"
        description="Exemplo de janela modal com desfoque de fundo e fechamento por tecla Esc."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setDialogOpen(false);
                setToastMessage("Ação confirmada no diálogo.");
              }}
            >
              Confirmar
            </Button>
          </>
        }
      >
        <p className="text-ink-secondary text-sm leading-relaxed">
          Todos os diálogos do design system mantêm alto contraste AA, borda
          elevada e suporte completo à navegação por teclado.
        </p>
      </Dialog>

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </PortalShell>
  );
}
