import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
} from "@/features/auth/types/auth";

export type SellerHomePageProps = {
  user: AuthenticatedUser;
};

export function SellerHomePage({ user }: SellerHomePageProps) {
  return (
    <RolePlaceholderPage
      kicker="Carteira comercial"
      title="Clientes"
      subtitle="Consulta de carteira, limite disponível e acompanhamento de pedidos."
      userName={user.nome}
      roleLabel={PORTAL_ROLE_LABELS[user.papel]}
      vendedorErp={user.vendedorErp}
      summary="Esta página será substituída pela lista de clientes da carteira sincronizada com o ERP."
      plannedItems={[
        "Busca e filtro de clientes da sua carteira com status e limite disponível",
        "Acesso à ficha completa do cliente, títulos em aberto e envio de pedidos",
        "Visualização da última sincronização bem-sucedida com o ERP",
      ]}
    />
  );
}
