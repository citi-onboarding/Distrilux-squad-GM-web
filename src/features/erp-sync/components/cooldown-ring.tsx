import { useEffect, useState } from "react";

export type CooldownRingProps = {
  /** When the cooldown started (the 429 answer), in ms since the epoch. */
  startedAt: number;
  /** When a manual run is allowed again, in ms since the epoch. */
  endsAt: number;
  onDone: () => void;
};

/**
 * A ring that empties until a manual run is allowed again (show-sync-cables).
 * It updates `stroke-dashoffset` at most once per second: a repaint, no layout.
 */
export function CooldownRing({ startedAt, endsAt, onDone }: CooldownRingProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (now >= endsAt) onDone();
  }, [now, endsAt, onDone]);

  const total = Math.max(1, endsAt - startedAt);
  const elapsed = Math.min(total, Math.max(0, now - startedAt));
  // 0 is a full ring, 100 an empty one (pathLength 100).
  const offset = (elapsed / total) * 100;

  return (
    <svg
      data-cooldown-ring
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-5 w-5 flex-none -rotate-90"
    >
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="3"
        className="stroke-surface-track"
      />
      <circle
        data-arc
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={offset}
        className="stroke-brand"
      />
    </svg>
  );
}
