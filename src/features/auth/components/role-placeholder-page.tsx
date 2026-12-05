import { Badge } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";

export type RolePlaceholderPageProps = {
  kicker: string;
  title: string;
  subtitle: string;
  badgeLabel?: string;
  userName: string;
  roleLabel: string;
  vendedorErp?: string | null;
  summary: string;
  plannedItems: readonly string[];
  /** For an area that arrives in Sprint 3: what it will do. */
  upcoming?: string;
};

export function RolePlaceholderPage({
  kicker,
  title,
  subtitle,
  badgeLabel = "Área provisória",
  userName,
  roleLabel,
  vendedorErp,
  summary,
  plannedItems,
  upcoming,
}: RolePlaceholderPageProps) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        kicker={kicker}
        title={title}
        subtitle={subtitle}
        badge={<Badge tone="info">{badgeLabel}</Badge>}
      />

      {upcoming ? (
        <Banner tone="info" title="Chega na Sprint 3">
          <p className="m-0">{upcoming}</p>
          <p className="m-0 mt-1">
            Esta área já aparece no menu para você conhecer o portal inteiro.
          </p>
        </Banner>
      ) : (
        <Banner tone="info" title="Área em construção">
          Você entrou como {userName} ({roleLabel}
          {vendedorErp ? ` · carteira ${vendedorErp}` : ""}). Esta tela
          provisória representa a área deste menu enquanto o módulo completo é
          construído.
        </Banner>
      )}

      <Card
        title="O que entrará nesta área"
        titleStyle="kicker"
        description={summary}
      >
        <ul className="m-0 grid list-none gap-3 p-0">
          {plannedItems.map((item) => (
            <li
              key={item}
              className="border-border-subtle bg-surface-elevated/60 flex min-w-0 items-center gap-3 rounded-md border px-4 py-3 text-sm"
            >
              <span
                aria-hidden="true"
                className="bg-brand h-2 w-2 flex-none rounded-full"
              />
              <span className="text-ink min-w-0 break-words">{item}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
