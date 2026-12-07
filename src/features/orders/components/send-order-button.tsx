import { Button } from "@/shared/ui/button";

import type { Draft } from "../api/orders-schemas";

/**
 * Asks to send the draft; the page sends the total of the saved draft (RN-05).
 * A total above the synchronized credit does not disable it: the API checks
 * the ERP's current credit.
 */
export function SendOrderButton({
  draft,
  sending,
  busy,
  onSend,
}: {
  draft: Draft;
  sending: boolean;
  /** A change or a sending is being saved. */
  busy: boolean;
  onSend: () => void;
}) {
  const canSend = draft.items.length > 0 && draft.credit.canOrder && !busy;
  return (
    <Button
      variant="primary"
      loading={sending}
      disabled={!canSend}
      onClick={onSend}
    >
      {sending ? "Enviando ao ERP..." : "Enviar ao ERP"}
    </Button>
  );
}
