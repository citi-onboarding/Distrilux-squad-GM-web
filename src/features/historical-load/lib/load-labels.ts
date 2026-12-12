import type { LoadProblemKind } from "../api/historical-load-schemas";

/**
 * A short Portuguese label for each rule of the load (pta-api
 * `historical-load-rules.ts`, whose reasons are stored in English).
 */
const RULE_LABELS: Record<string, string> = {
  "blank-row": "Linha em branco",
  "total-row": "Linha de total",
  "duplicate-row": "Linha repetida",
  "order-date-text": "Data do pedido escrita como texto",
  "order-date-unreadable": "Data do pedido ilegível",
  "status-spelling": "Situação escrita de outro jeito",
  "status-unknown": "Situação desconhecida",
  "seller-alias": "Vendedor por apelido ou outra grafia",
  "seller-unknown": "Vendedor desconhecido",
  "customer-cnpj": "CNPJ reescrito com 14 dígitos",
  "customer-cnpj-invalid": "CNPJ ilegível ou com dígito errado",
  "customer-city-state": "Cidade ou UF fora do padrão",
  "customer-city-state-unknown": "Cidade sem UF e fora da referência",
  "customer-credit-limit-unreadable": "Limite de crédito ilegível",
  "customer-status-unconfirmed": "Situação “ok” sem significado (vale o ERP)",
  "customer-duplicate": "Cópia antiga de cliente",
  "customer-code-unreadable": "Código do cliente fora do padrão",
  "customer-date-unreadable": "Data de atualização ilegível",
  "customer-without-code": "Cliente sem código do ERP",
  "order-number-unreadable": "Número do pedido ilegível",
  "order-customer-code": "Código do cliente com espaço ou minúscula",
  "order-customer-by-name": "Cliente pelo nome, ligado ao código",
  "order-customer-unresolved": "Cliente pelo nome sem código seguro",
  "order-product-by-description": "Produto pela descrição, ligado ao código",
  "order-product-unresolved": "Produto sem código seguro",
  "order-quantity-text": "Quantidade escrita como texto",
  "order-quantity-unreadable": "Quantidade ilegível ou em outra unidade",
  "order-unit-price-unreadable": "Preço unitário ilegível",
  "duplicate-item": "Item lançado em dobro",
  "order-quantity-reconciled": "Quantidade corrigida para bater com os títulos",
  "order-total-unreconciled": "Total do pedido diferente dos títulos",
  "receivable-number-unreadable": "Número do título ilegível",
  "receivable-order-unreadable": "Número do pedido do título ilegível",
  "receivable-in-erp": "Título também no ERP (vale o ERP)",
  "receivable-erp-reconciliation":
    "Título de out/2026 em diante ainda não está no ERP",
  "receivable-amount-unreadable": "Valor ilegível",
  "receivable-amount-zero": "Valor zero",
  "receivable-date-unreadable": "Data ilegível",
  "receivable-installment-unreadable": "Parcela ilegível",
  "receivable-customer-code": "Código do cliente com espaço ou minúscula",
  "receivable-customer-from-order": "Cliente tirado do pedido do título",
  "receivable-customer-unresolved": "Cliente vazio e pedido fora do histórico",
  "receivable-amount-version": "Outra versão do título, não carregada",
  "receivable-amount-version-unresolved":
    "Versões do título com valores diferentes",
  "receivable-reversal": "Estorno de título pago",
  "receivable-open-with-payment-date": "Título em aberto com data de pagamento",
  "receivable-overdue": "Título em aberto marcado como vencido",
};

/** The Portuguese label of a rule; an unknown rule keeps its code. */
export function ruleLabel(rule: string): string {
  return RULE_LABELS[rule] ?? `Outro problema (${rule})`;
}

const KIND_LABELS: Record<LoadProblemKind, string> = {
  corrected: "Corrigida",
  discarded: "Descartada",
  pending: "Pendente",
};

export function kindLabel(kind: LoadProblemKind): string {
  return KIND_LABELS[kind];
}

const countFormatter = new Intl.NumberFormat("pt-BR");

/** A count with pt-BR thousands ("15.359"). */
export function formatCount(count: number): string {
  return countFormatter.format(count);
}
