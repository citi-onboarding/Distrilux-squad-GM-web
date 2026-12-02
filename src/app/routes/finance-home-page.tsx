import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
} from "@/features/auth/types/auth";

export type FinanceHomePageProps = {
  user: AuthenticatedUser;
};

export function FinanceHomePage({ user }: FinanceHomePageProps) {
  return (
    <RolePlaceholderPage
      kicker="Crédito e aprovações"
      title="Financeiro"
      subtitle="Fila de análise de pedidos bloqueados por crédito e triagem de documentos."
      userName={user.nome}
      roleLabel={PORTAL_ROLE_LABELS[user.papel]}
      summary="Esta página será substituída pela fila de aprovações financeiras e revisão documental."
      plannedItems={[
        "Fila de pedidos aguardando aprovação financeira com justificativa do vendedor",
        "Revisão de documentos triados pelo agente de IA e decisão de aprovação ou recusa",
        "Consulta de títulos vencidos e exposição de crédito por cliente",
      ]}
    />
  );
}
