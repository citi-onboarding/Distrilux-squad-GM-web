export type BrandMarkProps = {
  subtitle?: string;
  size?: "sm" | "md";
};

export function BrandMark({
  subtitle = "Portal de Pedidos",
  size = "sm",
}: BrandMarkProps) {
  const isMedium = size === "md";

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`ds-brand-glow bg-brand text-ink-inverse flex flex-none items-center justify-center ${
          isMedium ? "h-10 w-10 rounded-md" : "h-8.5 w-8.5 rounded-[9px]"
        }`}
      >
        <svg
          width={isMedium ? 22 : 19}
          height={isMedium ? 22 : 19}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
        </svg>
      </div>
      <div>
        <div
          className={`text-ink-strong font-bold tracking-[0.01em] ${
            isMedium ? "text-xl" : "text-[17px]"
          }`}
        >
          DistriLux
        </div>
        {subtitle ? (
          <div
            className={`text-ink-muted ${
              isMedium ? "text-xs" : "text-[11.5px] tracking-[0.04em]"
            }`}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
