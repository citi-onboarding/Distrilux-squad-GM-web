import { BrandMarkPaths } from "@/shared/ui/brand-mark";

/**
 * The sign-in mark (visual v2.2): the plug-and-bolt in a seal that lights up
 * when the first pulse reaches the card. The dim and lit drawings are separate
 * layers swapped by opacity, so the lamp flicker never repaints a filter; the
 * sparks and the halo move only by opacity and transform. Decorative.
 */

export function EnergizedBrandMark() {
  return (
    <span
      aria-hidden="true"
      data-energized-mark=""
      className="ds-mark-seal relative grid h-24 w-24 flex-none place-items-center rounded-[28px]"
    >
      <span className="ds-mark-halo" />
      <span className="relative h-[68px] w-[68px]">
        <svg
          data-mark-layer="dim"
          aria-hidden="true"
          viewBox="0.5 -2 64 64"
          width="68"
          height="68"
          className="ds-mark-dim absolute inset-0"
        >
          <BrandMarkPaths />
        </svg>
        <svg
          data-mark-layer="lit"
          aria-hidden="true"
          viewBox="0.5 -2 64 64"
          width="68"
          height="68"
          className="ds-mark-lit text-brand absolute inset-0"
        >
          <BrandMarkPaths />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          width="68"
          height="68"
          overflow="visible"
          className="ds-mark-sparks text-brand absolute inset-0"
        >
          <g
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M-1 18.5l-4-3M-2 23h-4.5M-1 27.5l-4 3" />
            <path d="M-1 36.5l-4-3M-2 41h-4.5M-1 45.5l-4 3" />
          </g>
        </svg>
      </span>
    </span>
  );
}
