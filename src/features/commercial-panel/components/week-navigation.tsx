import { Button } from "@/shared/ui/button";

export type WeekNavigationProps = {
  label: string;
  isCurrent: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

export function WeekNavigation({
  label,
  isCurrent,
  onPrevious,
  onNext,
}: WeekNavigationProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm" onClick={onPrevious}>
        <span aria-hidden="true">‹</span>
        Semana anterior
      </Button>
      <p className="text-ink-strong m-0 text-[15px]">
        <b>{label}</b>
        {isCurrent ? (
          <>
            {" "}
            <span className="text-ink-muted text-[13px]">
              (semana atual, até hoje)
            </span>
          </>
        ) : null}
      </p>
      <Button size="sm" onClick={onNext} disabled={isCurrent}>
        Próxima semana
        <span aria-hidden="true">›</span>
      </Button>
    </div>
  );
}
