import { useRef } from "react";

import { usePauseWhenHidden } from "@/shared/lib/motion/use-pause-when-hidden";

import { formatRecifeTime, RESOURCE_NAMES } from "../lib/format-erp-sync";
import type { ErpSyncStatus } from "../types/erp-sync";

type CableState = "ok" | "stale" | "never" | "down";

const STATE_TEXT: Record<CableState, string> = {
  ok: "Em dia",
  stale: "Desatualizado",
  never: "Nunca sincronizado",
  down: "ERP indisponível",
};

const CABLE_PATH = "M2 14 C 30 4, 70 4, 98 14";

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type SyncCablesProps = {
  status: ErpSyncStatus;
  /** A manual synchronization is running: every cable carries a pulse. */
  syncing: boolean;
};

/**
 * One transmission cable per ERP resource, between the ERP and the portal
 * (show-sync-cables). The drawing is decorative; the text says the state.
 */
export function SyncCables({ status, syncing }: SyncCablesProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  usePauseWhenHidden(rootRef);

  return (
    <section
      ref={rootRef}
      aria-labelledby="sync-cables-title"
      className="border-border bg-surface rounded-xl border p-5"
    >
      <h2
        id="sync-cables-title"
        className="text-ink-muted m-0 mb-4 text-[13px] font-semibold tracking-wide uppercase"
      >
        Linhas do ERP
      </h2>
      <div className="grid items-center gap-4 md:grid-cols-[120px_minmax(0,1fr)_120px]">
        <div aria-hidden="true" className="ds-sync-node max-md:hidden">
          ERP
        </div>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {status.resources.map((entry) => {
            const state: CableState = status.erpUnavailable
              ? "down"
              : entry.lastSuccessAt === null
                ? "never"
                : entry.stale
                  ? "stale"
                  : "ok";
            return (
              <li
                key={entry.resource}
                data-cable={state}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3"
              >
                <span className="text-ink-strong font-display text-[15px] font-bold">
                  {capitalize(RESOURCE_NAMES[entry.resource])}
                </span>
                <span className="ds-cable-state text-[13px] font-semibold">
                  {STATE_TEXT[state]}
                  {entry.lastSuccessAt === null
                    ? ""
                    : ` · ${formatRecifeTime(entry.lastSuccessAt)}`}
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 20"
                  preserveAspectRatio="none"
                  className="col-span-2 h-5 w-full overflow-visible"
                >
                  <path className="ds-cable-base" d={CABLE_PATH} />
                  <path
                    className="ds-cable-hot"
                    d={CABLE_PATH}
                    pathLength={100}
                  />
                  {syncing ? (
                    <path
                      data-cable-pulse
                      className="ds-cable-pulse"
                      d={CABLE_PATH}
                      pathLength={100}
                    />
                  ) : null}
                </svg>
              </li>
            );
          })}
        </ul>
        <div
          aria-hidden="true"
          className="ds-sync-node ds-sync-node-portal max-md:hidden"
        >
          Portal
        </div>
      </div>
    </section>
  );
}
