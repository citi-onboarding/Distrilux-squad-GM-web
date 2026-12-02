import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
} from "@/features/auth/types/auth";

export type AdminHomePageProps = {
  user: AuthenticatedUser;
};

export function AdminHomePage({ user }: AdminHomePageProps) {
  return (
    <RolePlaceholderPage
      kicker="Governança e operação"
      title="Administração"
      subtitle="Gestão de usuários, vínculos de vendedores no ERP e monitoramento de sincronização."
      userName={user.nome}
      roleLabel={PORTAL_ROLE_LABELS[user.papel]}
      summary="Esta página será substituída pelo console administrativo do portal DistriLux."
      plannedItems={[
        "Gestão de contas internas, papéis de acesso e vínculo com o vendedor no ERP",
        "Histórico e estado das execuções de sincronização incremental e diária do ERP",
        "Auditoria de alertas de configuração e acesso completo às áreas do portal",
      ]}
    />
  );
}
