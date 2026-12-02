import { Badge } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";

export type RolePlaceholderPageProps = {
  kicker: string;
  title: string;
  subtitle: string;
  userName: string;
  roleLabel: string;
  vendedorErp?: string | null;
  summary: string;
  plannedItems: readonly string[];
};

export function RolePlaceholderPage({
  kicker,
  title,
  subtitle,
  userName,
  roleLabel,
  vendedorErp,
  summary,
  plannedItems,
}: RolePlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        kicker={kicker}
        title={title}
        subtitle={subtitle}
        badge={<Badge tone="info">Página inicial provisória</Badge>}
      />

      <Banner tone="info" title="Área em construção">
        Você entrou como {userName} ({roleLabel}
        {vendedorErp ? ` · carteira ${vendedorErp}` : ""}). Esta é a página
        inicial provisória deste papel enquanto o módulo completo é construído.
      </Banner>

      <Card
        title="O que entrará nesta área"
        titleStyle="kicker"
        description={summary}
      >
        <ul className="m-0 grid list-none gap-3 p-0">
          {plannedItems.map((item) => (
            <li
              key={item}
              className="border-border-subtle bg-surface-elevated/60 flex items-center gap-3 rounded-md border px-4 py-3 text-sm"
            >
              <span
                aria-hidden="true"
                className="bg-brand h-2 w-2 flex-none rounded-full"
              />
              <span className="text-ink">{item}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
