import { useState, type FormEvent } from "react";

import { Button } from "@/shared/ui/button";
import { TextareaField } from "@/shared/ui/textarea-field";

const JUSTIFICATION_MISSING = "Escreva a justificativa para encaminhar.";

export type ForwardToFinanceProps = {
  /** A forward is being sent. */
  busy: boolean;
  /** Called with the trimmed justification; never with an empty one. */
  onForward: (justification: string) => void;
};

/** **Encaminhar ao financeiro** with a required justification (S3-14). */
export function ForwardToFinance({ busy, onForward }: ForwardToFinanceProps) {
  const [justification, setJustification] = useState("");
  const [missing, setMissing] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = justification.trim();
    if (text === "") {
      setMissing(true);
      return;
    }
    onForward(text);
  }

  return (
    <form className="grid gap-3" onSubmit={submit} noValidate>
      <TextareaField
        label="Justificativa para o financeiro"
        value={justification}
        onChange={(value) => {
          setJustification(value);
          setMissing(false);
        }}
        rows={2}
        error={missing ? JUSTIFICATION_MISSING : undefined}
      />
      <div>
        <Button type="submit" variant="primary" loading={busy}>
          Encaminhar ao financeiro
        </Button>
      </div>
    </form>
  );
}
