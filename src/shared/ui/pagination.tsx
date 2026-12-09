import { Button } from "./button";

export type PaginationProps = {
  /** Names the navigation, e.g. "Páginas de pedidos". */
  label: string;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

/** "Página N de M" with Anterior and Próxima; hidden when there is one page. */
export function Pagination({
  label,
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-ink-muted text-[13px] font-medium">
        Página {page} de {totalPages}
      </p>
      <div className="flex gap-2">
        <Button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Anterior
        </Button>
        <Button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Próxima
        </Button>
      </div>
    </nav>
  );
}
