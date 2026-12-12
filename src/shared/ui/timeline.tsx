import type { CSSProperties } from "react";

export type TimelineTone =
  "neutral" | "info" | "success" | "warning" | "danger";

export type TimelineEntry = {
  id: string;
  title: string;
  previousLabel?: string;
  timestamp: string;
  actor?: string;
  note?: string;
  tone?: TimelineTone;
};

export type TimelineProps = {
  items: readonly TimelineEntry[];
  /** Names the list for assistive technology. */
  label?: string;
  className?: string;
};

const dotClasses: Record<TimelineTone, string> = {
  neutral: "bg-ink-muted",
  info: "bg-accent-light",
  success: "bg-success-dot",
  warning: "bg-warning-dot",
  danger: "bg-danger-dot",
};

export function Timeline({ items, label, className = "" }: TimelineProps) {
  return (
    <ol aria-label={label} className={`m-0 list-none p-0 ${className}`.trim()}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const tone = item.tone ?? "neutral";

        return (
          <li
            key={item.id}
            style={{ "--i": String(index) } as CSSProperties}
            className={`ds-trail-in relative pl-7 ${isLast ? "pb-1" : "pb-5"}`}
          >
            {!isLast ? (
              <span
                aria-hidden="true"
                className="ds-timeline-line absolute top-4 bottom-0 left-1.5 w-0.5"
              />
            ) : null}
            <span
              aria-hidden="true"
              className={`ds-timeline-dot absolute top-0.5 left-0 h-3.5 w-3.5 rounded-full ${dotClasses[tone]}`}
            />
            <div className="text-ink-strong text-sm font-bold">
              {item.title}
              {item.previousLabel ? (
                <span className="text-ink-muted ml-1.5 text-[13px] font-normal">
                  {item.previousLabel}
                </span>
              ) : null}
            </div>
            <div className="text-ink-muted text-[13px]">
              {item.timestamp}
              {item.actor ? ` · ${item.actor}` : ""}
            </div>
            {item.note ? (
              <p className="text-ink-secondary mt-1 text-[13px]">{item.note}</p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
