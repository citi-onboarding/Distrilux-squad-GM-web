import { useId } from "react";

import { Badge } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";

import type { Contract } from "../api/supply-contracts-schemas";
import {
  alertsTitle,
  formatDay,
  MARK_FAILED,
  SITUATION_TONES,
} from "../lib/contract-labels";

export type ContractAlertsProps = {
  alerts: readonly Contract[];
  marking: number | null;
  failed: boolean;
  onMark: (id: number) => void;
};

/** The notice alerts that ask the manager for action (US-022). */
export function ContractAlerts({
  alerts,
  marking,
  failed,
  onMark,
}: ContractAlertsProps) {
  const titleId = useId();
  if (alerts.length === 0) return null;
  return (
    <Card padding="md">
      <section aria-labelledby={titleId} className="flex flex-col gap-3">
        <h2 id={titleId} className="text-ink m-0 text-base font-semibold">
          {alertsTitle(alerts.length)}
        </h2>
        {failed ? (
          <Banner tone="danger" role="alert">
            {MARK_FAILED}
          </Banner>
        ) : null}
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {alerts.map((contract) => (
            <li
              key={contract.id}
              className="flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Badge tone={SITUATION_TONES[contract.situation.kind]}>
                  {contract.situation.label}
                </Badge>
                <span className="text-ink">
                  Contrato <strong>{contract.number}</strong> ·{" "}
                  {contract.customer.legalName} · data limite de aviso{" "}
                  {formatDay(contract.noticeDeadline)}
                </span>
              </div>
              <Button
                size="sm"
                variant="secondary"
                disabled={marking !== null}
                aria-label={`Marcar como tratado: ${contract.number}`}
                onClick={() => onMark(contract.id)}
              >
                Marcar como tratado
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
