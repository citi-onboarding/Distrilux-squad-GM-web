import type { ReactNode } from "react";

export type DescriptionItem = {
  label: string;
  value: ReactNode;
  numeric?: boolean;
  mono?: boolean;
};

export type DescriptionListProps = {
  items: readonly DescriptionItem[];
  columns?: 1 | 2 | 3;
};

const gridClasses: Record<1 | 2 | 3, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
};

export function DescriptionList({ items, columns = 2 }: DescriptionListProps) {
  return (
    <dl className={`grid gap-4 ${gridClasses[columns]}`}>
      {items.map((item) => {
        const displayValue =
          item.value === null || item.value === undefined || item.value === ""
            ? "—"
            : item.value;

        const valueStyle = item.numeric
          ? "font-display text-lg font-bold tabular-nums text-ink-strong"
          : item.mono
            ? "font-mono text-[13px] text-ink"
            : "text-sm font-medium text-ink";

        return (
          <div key={item.label} className="flex flex-col">
            <dt className="text-ink-muted text-[13px] font-semibold">
              {item.label}
            </dt>
            <dd className={`mt-1 ${valueStyle}`}>{displayValue}</dd>
          </div>
        );
      })}
    </dl>
  );
}
