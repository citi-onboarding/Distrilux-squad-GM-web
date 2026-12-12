import { useRef } from "react";

import { usePauseWhenHidden } from "@/shared/lib/motion/use-pause-when-hidden";

import {
  formatRecifeTime,
  RESOURCE_NAMES,
  runModeLabel,
} from "../lib/format-erp-sync";
import type { ErpSyncRun, ErpSyncStatus } from "../types/erp-sync";

type CableState = "ok" | "stale" | "never" | "down";

/** The prototype's transmission line, drawn on a 600 × 24 box. */
const CABLE_PATH = "M0 12 C150 0 450 24 600 12";

const counts = new Intl.NumberFormat("pt-BR");

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function endText(
  state: CableState,
  lastSuccessAt: string | null,
  syncing: boolean,
): string {
  if (syncing) return "recebendo…";
  const since =
    lastSuccessAt === null ? "" : `dados de ${formatRecifeTime(lastSuccessAt)}`;
  switch (state) {
    case "ok":
      return since;
    case "never":
      return "Nunca sincronizado";
    case "stale":
      return since ? `Desatualizado · ${since}` : "Desatualizado";
    case "down":
      return since ? `ERP indisponível · ${since}` : "ERP indisponível";
  }
}

function TowerIcon() {
  return (
    <svg
      data-node-icon="tower"
      viewBox="0 0 40 48"
      width="34"
      height="40"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M20 3 L10 45 M20 3 L30 45 M6 14 H34 M9 24 H31 M14 14 L26 24 M26 14 L14 24 M12 34 H28 M12 34 L28 45 M28 34 L12 45" />
    </svg>
  );
}

function BoltNodeIcon() {
  return (
    <svg
      data-node-icon="bolt"
      viewBox="0 0 24 24"
      width="28"
      height="28"
      aria-hidden="true"
    >
      <path d="M13.5 2L5 13.5h6L10 22l9-12h-6z" fill="currentColor" />
    </svg>
  );
}

export type SyncCablesProps = {
  status: ErpSyncStatus;
  /** A manual synchronization is running: every line charges. */
  syncing: boolean;
  /** The most recent run, for each line's mode and counts. */
  lastRun?: ErpSyncRun | null;
};

/**
 * The prototype's transmission lines from the ERP to the portal, one per
 * resource (show-sync-cables, matched to the prototype). The drawings are
 * decorative; the text says the state.
 */
export function SyncCables({
  status,
  syncing,
  lastRun = null,
}: SyncCablesProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  usePauseWhenHidden(rootRef);

  const lanes = status.resources.map((entry) => {
    const state: CableState = status.erpUnavailable
      ? "down"
      : entry.lastSuccessAt === null
        ? "never"
        : entry.stale
          ? "stale"
          : "ok";
    const run =
      lastRun?.resources.find((item) => item.resource === entry.resource) ??
      null;
    return { entry, state, run };
  });
  const upToDate = lanes.filter((lane) => lane.state === "ok").length;
  const allUpToDate = upToDate === lanes.length && lanes.length > 0;
  const portalText = syncing
    ? "Recebendo dados…"
    : allUpToDate && status.oldestSuccessAt !== null
      ? `Em dia · às ${formatRecifeTime(status.oldestSuccessAt)}`
      : `${upToDate} de ${lanes.length} em dia`;

  return (
    <section
      ref={rootRef}
      aria-labelledby="sync-cables-title"
      className="ds-card ds-sync-grid border-border relative overflow-hidden rounded-xl border p-5"
    >
      <h2 id="sync-cables-title" className="sr-only">
        Linhas do ERP
      </h2>
      <div className="relative grid items-stretch gap-4 lg:grid-cols-[170px_minmax(0,1fr)_170px] lg:gap-0">
        <div data-sync-node="erp" className="ds-sync-node">
          <span className="ds-sync-node-icon">
            <TowerIcon />
          </span>
          <span className="flex flex-col gap-1">
            <b className="font-display text-ink-strong text-lg">ERP</b>
            <small className="text-ink-muted text-xs leading-snug">
              Fonte de clientes, produtos, preços e títulos
            </small>
          </span>
        </div>
        <ul className="m-0 flex list-none flex-col justify-center gap-3.5 p-0 lg:px-1">
          {lanes.map(({ entry, state, run }, index) => (
            <li
              key={entry.resource}
              data-cable={syncing ? "work" : state}
              className="grid grid-cols-1 items-center gap-x-3 gap-y-1 px-1 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <span className="flex flex-wrap items-baseline gap-2.5 px-3.5 sm:col-span-2">
                <b className="font-display text-ink-strong text-[15px]">
                  {capitalize(RESOURCE_NAMES[entry.resource])}
                </b>
                {run ? (
                  <span className="ds-lane-mode">{runModeLabel(run.mode)}</span>
                ) : null}
                {run ? (
                  <span className="text-ink-muted ml-auto text-[12.5px]">
                    <b className="font-display text-ink tabular-nums">
                      {counts.format(run.read)}
                    </b>{" "}
                    lidos ·{" "}
                    <b className="font-display text-ink tabular-nums">
                      {counts.format(run.changed)}
                    </b>{" "}
                    alterados
                    {run.rejected > 0 ? (
                      <>
                        {" · "}
                        <b className="font-display text-warning tabular-nums">
                          {counts.format(run.rejected)}
                        </b>{" "}
                        rejeitados
                      </>
                    ) : null}
                  </span>
                ) : null}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 600 24"
                preserveAspectRatio="none"
                className="block h-6 w-full overflow-visible"
              >
                <path className="ds-cable-base" d={CABLE_PATH} />
                <path
                  className="ds-cable-hot"
                  d={CABLE_PATH}
                  pathLength={100}
                />
                {syncing || state === "ok" ? (
                  <>
                    <path
                      data-cable-pulse
                      className="ds-cable-pulse"
                      d={CABLE_PATH}
                      pathLength={100}
                      style={{ animationDelay: `${-index * 0.9}s` }}
                    />
                    <path
                      data-cable-pulse
                      className="ds-cable-pulse"
                      d={CABLE_PATH}
                      pathLength={100}
                      style={{ animationDelay: `${-index * 0.9 - 1.6}s` }}
                    />
                  </>
                ) : null}
              </svg>
              <span className="ds-cable-state flex items-center gap-2 px-3.5 text-[12.5px] whitespace-nowrap sm:min-w-[190px] sm:px-0">
                <span aria-hidden="true" className="ds-lane-led" />
                <span>{endText(state, entry.lastSuccessAt, syncing)}</span>
              </span>
            </li>
          ))}
        </ul>
        <div
          data-sync-node="portal"
          data-lit={String(allUpToDate && !syncing)}
          className="ds-sync-node ds-sync-node-portal"
        >
          <span className="ds-sync-node-icon">
            <BoltNodeIcon />
          </span>
          <span className="flex flex-col gap-1">
            <b className="font-display text-ink-strong text-lg">Portal</b>
            <small className="text-ink-muted text-xs leading-snug">
              {portalText}
            </small>
          </span>
        </div>
      </div>
    </section>
  );
}
