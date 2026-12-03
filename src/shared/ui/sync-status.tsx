export type SyncStatusState = "online" | "offline" | "pending";

export type SyncStatusProps = {
  status: SyncStatusState;
  /** `HH:MM` of the data; not used by the `pending` state. */
  syncedAt?: string;
  className?: string;
};

const stateClasses: Record<SyncStatusState, { pill: string; dot: string }> = {
  online: {
    pill: "bg-success-subtle text-success",
    dot: "bg-success-dot text-success-dot shadow-[0_0_8px_#34d399]",
  },
  offline: {
    pill: "bg-warning-subtle text-warning",
    dot: "bg-warning-dot text-warning-dot shadow-[0_0_8px_#f5a524]",
  },
  pending: {
    pill: "bg-surface-muted text-ink-secondary",
    dot: "bg-ink-muted text-ink-muted",
  },
};

function statusText(status: SyncStatusState, syncedAt: string | undefined) {
  switch (status) {
    case "online":
      return `Sincronizado com o ERP às ${syncedAt ?? ""}`;
    case "offline":
      return `ERP fora do ar · dados das ${syncedAt ?? ""}`;
    case "pending":
      return "Aguardando a primeira sincronização com o ERP";
  }
}

export function SyncStatus({
  status,
  syncedAt,
  className = "",
}: SyncStatusProps) {
  const classes = stateClasses[status];

  return (
    <div
      role="status"
      className={`inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium sm:text-[13px] ${classes.pill} ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`ds-live h-2 w-2 flex-none rounded-full ${classes.dot}`}
      />
      <span className="min-w-0 break-words">
        {statusText(status, syncedAt)}
      </span>
    </div>
  );
}
