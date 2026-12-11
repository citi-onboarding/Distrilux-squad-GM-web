import { useId, useState } from "react";

import { Button } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";
import { TextareaField } from "@/shared/ui/textarea-field";

import type { NewCall } from "../api/customer-risk-api";
import type { CallResult } from "../api/customer-risk-schemas";
import { CALL_RESULTS, callResultLabel } from "../lib/risk-labels";

/** The API limit of the note. */
const NOTE_MAX_LENGTH = 500;

export type RecordCallDialogProps = {
  customerName: string;
  saving: boolean;
  failed: boolean;
  onSubmit: (call: NewCall) => void;
  onClose: () => void;
};

/** Open while mounted; the page mounts it again for each customer. */
export function RecordCallDialog({
  customerName,
  saving,
  failed,
  onSubmit,
  onClose,
}: RecordCallDialogProps) {
  const [result, setResult] = useState<CallResult | null>(null);
  const [note, setNote] = useState("");
  const name = useId();

  return (
    <Dialog
      open
      onClose={onClose}
      title="Registrar ligação"
      description={`Cliente: ${customerName}`}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            disabled={result === null}
            loading={saving}
            onClick={() => {
              if (result === null || saving) return;
              const trimmed = note.trim();
              onSubmit({ result, note: trimmed === "" ? null : trimmed });
            }}
          >
            Registrar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="text-ink-strong mb-1 text-sm font-semibold">
            Resultado da ligação
          </legend>
          {CALL_RESULTS.map((value) => (
            <label
              key={value}
              className="text-ink flex cursor-pointer items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name={name}
                value={value}
                checked={result === value}
                onChange={() => setResult(value)}
              />
              {callResultLabel(value)}
            </label>
          ))}
        </fieldset>
        <TextareaField
          label="Observação (opcional)"
          value={note}
          onChange={(value) => setNote(value.slice(0, NOTE_MAX_LENGTH))}
          rows={3}
          helperText={`Até ${String(NOTE_MAX_LENGTH)} caracteres.`}
        />
        {failed ? (
          <p role="alert" className="text-danger m-0 text-sm font-medium">
            Não foi possível registrar a ligação. Tente novamente.
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
