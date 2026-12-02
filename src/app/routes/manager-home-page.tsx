import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
} from "@/features/auth/types/auth";

export type ManagerHomePageProps = {
  user: AuthenticatedUser;
};

export function ManagerHomePage({ user }: ManagerHomePageProps) {
  return (
    <RolePlaceholderPage
      kicker="Visão executiva"
      title="Painel gerencial"
      subtitle="Indicadores semanais, inadimplência e alertas de clientes em risco de churn."
      userName={user.nome}
      roleLabel={PORTAL_ROLE_LABELS[user.papel]}
      summary="Esta página será substituída pelo painel gerencial consolidado de vendas e risco."
      plannedItems={[
        "Faturamento semanal e evolução mensal consolidada de toda a carteira",
        "Lista de clientes em atraso e alertas prioritários de risco de abandono",
        "Acompanhamento de pedidos por vendedor e situação financeira",
      ]}
    />
  );
}
