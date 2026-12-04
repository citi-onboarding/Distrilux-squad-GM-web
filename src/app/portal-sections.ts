import type {
  AuthenticatedUser,
  PortalSectionId,
  UserRole,
} from "@/features/auth/types/auth";
import type { ErpSyncResource } from "@/features/erp-sync/types/erp-sync";

/** The ERP resources each section shows, for the outdated-data warning. */
export const PORTAL_SECTION_ERP_RESOURCES: Record<
  PortalSectionId,
  readonly ErpSyncResource[]
> = {
  clientes: ["customers", "receivables"],
  painel: ["customers", "receivables"],
  fila: ["customers", "receivables"],
  pedidos: ["customers", "products"],
  risco: ["customers"],
  contratos: ["customers"],
  importar: [],
  usuarios: [],
  carga: [],
  sync: [],
};

/**
 * Whether a section is real, provisional (it arrives in this sprint), or
 * arrives in Sprint 3, with the sentence of the Sprint 2 plan.
 */
export type PortalSectionAvailability =
  { kind: "provisional" } | { kind: "sprint3"; description: string };

const SPRINT_3_DESCRIPTIONS: Partial<
  Record<PortalSectionId, string | Partial<Record<UserRole, string>>>
> = {
  importar: "O agente lê os PDFs dos clientes.",
  risco: {
    VENDEDOR: "Lista de risco e registro da ligação.",
    GERENTE: "Clientes com risco alto e quem ligou.",
  },
  painel: "Faturamento da semana, atrasos e evolução mensal.",
  contratos: "Contratos e avisos de renovação.",
  fila: "Aprovar ou recusar pedidos barrados.",
  usuarios:
    "Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe.",
  carga:
    "Os dados do histórico já entram no banco; a tela do relatório vem depois.",
};

export function getPortalSectionAvailability(
  sectionId: PortalSectionId,
  role: UserRole,
): PortalSectionAvailability {
  const entry = SPRINT_3_DESCRIPTIONS[sectionId];
  const description = typeof entry === "string" ? entry : entry?.[role];
  return description
    ? { kind: "sprint3", description }
    : { kind: "provisional" };
}

export type PortalSectionCopy = {
  kicker: string;
  title: string;
  subtitle: string;
  summary: string;
  plannedItems: readonly string[];
};

export function getPortalSectionCopy(
  sectionId: PortalSectionId,
  user: AuthenticatedUser,
): PortalSectionCopy {
  const isSeller = user.papel === "VENDEDOR";

  switch (sectionId) {
    case "clientes":
      return {
        kicker: isSeller ? "Área do vendedor" : "Carteira comercial",
        title: "Clientes",
        subtitle: isSeller
          ? "Mostrando só a sua carteira com busca rápida e limite disponível."
          : "Clientes de todas as carteiras com busca por nome, código ou CNPJ.",
        summary:
          "Esta área exibirá a consulta de clientes, ficha completa e limite de crédito calculado a partir do ERP.",
        plannedItems: [
          "Busca por razão social, código interno ou CNPJ (com ou sem pontuação)",
          "Ficha do cliente com limite disponível, títulos vencidos e status no ERP",
          "Atalho para iniciar novo pedido e acompanhar pedidos da carteira",
        ],
      };

    case "risco":
      return {
        kicker: "Retenção de carteira",
        title: "Clientes em risco",
        subtitle: isSeller
          ? "Clientes da sua carteira com risco de deixar de comprar."
          : "Clientes com risco alto e médio de deixar de comprar em todas as carteiras.",
        summary:
          "Esta área apresentará os alertas semanais de risco de perda de clientes e o registro de contato do vendedor.",
        plannedItems: [
          "Classificação por faixa de risco com motivo principal e última compra",
          "Filtros por vendedor e segmento para acompanhamento da gerência",
          "Registro de contato realizado pela equipe comercial",
        ],
      };

    case "importar":
      return {
        kicker: "Agente de triagem",
        title: "Triagem de documentos",
        subtitle:
          "Envie PDFs de pedidos ou contratos para leitura assistida e conferência humana.",
        summary:
          "Esta área concentrará o envio de documentos, a visualização lado a lado do PDF e a conferência antes de salvar.",
        plannedItems: [
          "Classificação automática entre pedido, contrato e outros documentos",
          "Revisão guiada de itens, quantidades e correspondência no catálogo",
          "Confirmação explícita antes de criar rascunho de pedido ou contrato",
        ],
      };

    case "pedidos":
      return {
        kicker: isSeller ? "Área do vendedor" : "Acompanhamento de pedidos",
        title: isSeller ? "Meus pedidos" : "Pedidos",
        subtitle: isSeller
          ? "Os pedidos que você criou, do mais recente para o mais antigo."
          : "Pedidos de todos os vendedores com filtro por cliente, status e carteira.",
        summary:
          "Esta área mostrará o histórico de pedidos do portal, número no ERP e linha do tempo de cada transição de status.",
        plannedItems: [
          "Filtro por cliente, status do pedido e vendedor responsável",
          "Detalhe completo com itens, justificativa e histórico de status",
          "Retomada de rascunhos salvos e reenvio seguro em caso de falha do ERP",
        ],
      };

    case "painel":
      return {
        kicker: "Gestão comercial",
        title: "Painel do comercial",
        subtitle:
          "Acompanhamento semanal de faturamento, clientes em atraso e evolução mensal.",
        summary:
          "Esta área reunirá os indicadores executivos da operação comercial atualizados automaticamente com o ERP.",
        plannedItems: [
          "Faturamento semanal comparado à semana anterior por vendedor e estado",
          "Lista expansível de clientes com títulos vencidos e maior atraso",
          "Série histórica mensal combinando planilhas limpas e títulos do ERP",
        ],
      };

    case "contratos":
      return {
        kicker: "Gestão contratual",
        title: "Contratos e avisos",
        subtitle:
          "Contratos de fornecimento ordenados pela data limite de aviso prévio mais próxima.",
        summary:
          "Esta área controlará vigências, aditivos, renovações automáticas e avisos que pedem ação da gerência.",
        plannedItems: [
          "Cálculo automático da data limite de aviso prévio por contrato",
          "Destaque de avisos próximos do vencimento com marcação de tratado",
          "Atalho para cadastrar novos contratos a partir da triagem de PDFs",
        ],
      };

    case "fila":
      return {
        kicker: "Área financeira",
        title: "Fila do financeiro",
        subtitle:
          "Pedidos barrados por crédito que os vendedores encaminharam para análise.",
        summary:
          "Esta área exibirá a fila de exceções de crédito com visão imediata de limite disponível, excesso e justificativa.",
        plannedItems: [
          "Comparação entre total do pedido, limite disponível e valor excedente",
          "Aprovação com envio direto ao ERP mantendo rastreabilidade",
          "Recusa com motivo obrigatório visível para o vendedor",
        ],
      };

    case "usuarios":
      return {
        kicker: "Administração (TI)",
        title: "Usuários",
        subtitle:
          "Gestão de contas do portal, papéis de acesso e vínculo com o vendedor no ERP.",
        summary:
          "Esta área permitirá cadastrar usuários, atribuir papéis e manter o vínculo de carteira de cada vendedor.",
        plannedItems: [
          "Listagem de usuários ativos, papel atribuído e último acesso",
          "Cadastro sem autocadastro com vínculo obrigatório para vendedores",
          "Controle de sessão segura com senhas armazenadas apenas como hash",
        ],
      };

    case "carga":
      return {
        kicker: "Administração (TI)",
        title: "Carga do histórico",
        subtitle:
          "Relatório de importação das planilhas históricas com correções, descartes e pendências.",
        summary:
          "Esta área apresentará o resultado idempotente da carga de clientes, pedidos e títulos históricos.",
        plannedItems: [
          "Totais de linhas lidas, carregadas, descartadas e pendentes por arquivo",
          "Detalhamento de correções aplicadas automaticamente por tipo de problema",
          "Inspeção das linhas originais pendentes para decisão manual",
        ],
      };

    case "sync":
      return {
        kicker: "Administração (TI)",
        title: "Sincronização com o ERP",
        subtitle:
          "Histórico de sincronizações incrementais e sob demanda com o ERP.",
        summary:
          "Esta área acompanhará a execução horária da integração com o ERP, falhas temporárias e novas tentativas.",
        plannedItems: [
          "Registro de cada sincronização incremental e atualização sob demanda",
          "Visibilidade de falhas de indisponibilidade (503) e limite de uso (429)",
          "Auditoria de registros lidos e alterados mantendo a chave só no servidor",
        ],
      };
  }
}
