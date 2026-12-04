import { Badge, type BadgeTone } from "@/shared/ui/badge";

const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  ATIVO: { label: "Ativo", tone: "success" },
  BLOQUEADO: { label: "Bloqueado", tone: "danger" },
  INATIVO: { label: "Inativo", tone: "neutral" },
};

/** The ERP status in text; an unknown status is shown as the ERP sends it. */
export function CustomerStatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, tone: "neutral" };

  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
