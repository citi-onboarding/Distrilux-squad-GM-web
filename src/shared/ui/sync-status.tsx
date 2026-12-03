export type SyncStatusState = "online" | "offline";

export type SyncStatusProps = {
  status: SyncStatusState;
  syncedAt: string;
  className?: string;
};

export function SyncStatus({
  status,
  syncedAt,
  className = "",
}: SyncStatusProps) {
  const isOnline = status === "online";

  return (
    <div
      role="status"
      className={`inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium sm:text-[13px] ${
        isOnline
          ? "bg-success-subtle text-success"
          : "bg-warning-subtle text-warning"
      } ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`ds-live h-2 w-2 flex-none rounded-full ${
          isOnline
            ? "bg-success-dot text-success-dot shadow-[0_0_8px_#34d399]"
            : "bg-warning-dot text-warning-dot shadow-[0_0_8px_#f5a524]"
        }`}
      />
      <span className="min-w-0 break-words">
        {isOnline
          ? `Sincronizado com o ERP às ${syncedAt}`
          : `ERP fora do ar · dados das ${syncedAt}`}
      </span>
    </div>
  );
}
