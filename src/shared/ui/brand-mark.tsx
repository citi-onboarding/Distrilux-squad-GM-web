export type BrandMarkProps = {
  subtitle?: string;
  size?: "sm" | "md";
};

/**
 * The official DistriLux mark (visual v2.2): the D is a plug with two pins and
 * the L is a bolt. The view box keeps the prototype's offset for optical
 * centering. Decorative: the name next to it is what assistive tech reads.
 */
/** The mark's drawing, in `currentColor`, for a `0.5 -2 64 64` view box. */
export function BrandMarkPaths() {
  return (
    <>
      <rect x="2" y="20" width="14" height="6" rx="3" fill="currentColor" />
      <rect x="2" y="38" width="14" height="6" rx="3" fill="currentColor" />
      <path d="M14 10h8a22 22 0 0 1 0 44h-8z" fill="currentColor" />
      <rect
        x="19.4"
        y="10"
        width="2.8"
        height="44"
        className="fill-background"
      />
      <path
        d="M55 6l-8 24.5h7.5L48 54h12"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  );
}

function BrandMarkGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0.5 -2 64 64"
      aria-hidden="true"
      className="text-brand flex-none drop-shadow-[0_0_10px_rgba(242,183,5,0.35)]"
    >
      <BrandMarkPaths />
    </svg>
  );
}

export function BrandMark({
  subtitle = "Portal de Pedidos",
  size = "sm",
}: BrandMarkProps) {
  const isMedium = size === "md";

  return (
    <div className="flex items-center gap-2.5">
      <BrandMarkGlyph size={isMedium ? 40 : 34} />
      <div>
        <div
          className={`font-display text-ink-strong font-bold tracking-[0.01em] ${
            isMedium ? "text-xl" : "text-[19px]"
          }`}
        >
          DistriLux
        </div>
        {subtitle ? (
          <div
            className={`text-ink-muted ${
              isMedium ? "text-xs" : "text-[11px] tracking-[0.04em]"
            }`}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
