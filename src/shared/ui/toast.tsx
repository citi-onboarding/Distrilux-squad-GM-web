import { BoltIcon } from "./bolt-icon";

export type ToastProps = {
  message: string | null;
  onDismiss?: () => void;
};

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="ds-toast ds-toast-in bg-surface-elevated text-ink-strong border-brand/60 fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-lg border px-4.5 py-3 text-sm"
    >
      <span
        aria-hidden="true"
        className="bg-brand text-ink-inverse flex h-8 w-8 flex-none items-center justify-center rounded-[10px]"
      >
        <BoltIcon size={18} />
      </span>
      <span>{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dispensar aviso"
          className="text-ink-muted hover:text-ink-strong ml-2 cursor-pointer border-0 bg-transparent p-0.5 text-xs font-semibold"
        >
          Fechar
        </button>
      ) : null}
    </div>
  );
}
