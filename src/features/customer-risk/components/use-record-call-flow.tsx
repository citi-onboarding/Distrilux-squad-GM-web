import { useState } from "react";
import type { ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Toast } from "@/shared/ui/toast";

import { useRecordCallMutation } from "../api/customer-risk-queries";
import { RecordCallDialog } from "./record-call-dialog";

export type CallTarget = { code: string; legalName: string };

/**
 * The call record of a page: `open` shows the dialog for one customer;
 * `element` holds the dialog and the "Ligação registrada." notice.
 */
export function useRecordCallFlow(client: ApiClient): {
  open: (customer: CallTarget) => void;
  element: ReactNode;
} {
  const recordCall = useRecordCallMutation(client);
  const [target, setTarget] = useState<CallTarget | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function open(customer: CallTarget) {
    recordCall.reset();
    setTarget(customer);
  }

  const element = (
    <>
      {target ? (
        <RecordCallDialog
          key={target.code}
          customerName={target.legalName}
          saving={recordCall.isPending}
          failed={recordCall.isError}
          onClose={() => setTarget(null)}
          onSubmit={(call) =>
            recordCall.mutate(
              { code: target.code, call },
              {
                onSuccess: () => {
                  setTarget(null);
                  setNotice("Ligação registrada.");
                },
              },
            )
          }
        />
      ) : null}
      <Toast message={notice} onDismiss={() => setNotice(null)} />
    </>
  );

  return { open, element };
}
