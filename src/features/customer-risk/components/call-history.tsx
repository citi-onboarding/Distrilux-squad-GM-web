import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";

import type { CustomerCall } from "../api/customer-risk-schemas";
import { formatCallLine } from "../lib/risk-labels";

export type CallHistoryProps = {
  calls: readonly CustomerCall[] | undefined;
  failed: boolean;
  /** Sellers of the portfolio and managers record calls; finance only reads. */
  canRecord: boolean;
  onRecord: () => void;
};

export function CallHistory({
  calls,
  failed,
  canRecord,
  onRecord,
}: CallHistoryProps) {
  let content;
  if (failed) {
    content = (
      <p className="text-danger m-0 text-sm">
        Não foi possível carregar as ligações.
      </p>
    );
  } else if (calls === undefined) {
    content = <p className="text-ink-muted m-0 text-sm">Carregando...</p>;
  } else if (calls.length === 0) {
    content = (
      <p className="text-ink-muted m-0 text-sm">Nenhuma ligação registrada.</p>
    );
  } else {
    content = (
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {calls.map((call) => (
          <li key={call.id} className="flex flex-col gap-0.5 text-sm">
            <p className="text-ink m-0">{formatCallLine(call)}</p>
            {call.note === null ? null : (
              <p className="text-ink-muted m-0 break-words">{call.note}</p>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Card title="Ligações" titleStyle="kicker">
      <div className="flex flex-col items-start gap-3">
        {content}
        {canRecord ? (
          <Button size="sm" onClick={onRecord}>
            Registrar ligação
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
