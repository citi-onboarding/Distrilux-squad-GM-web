import { useId, useState, type DragEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Spinner } from "@/shared/ui/spinner";

import { fileRefusal } from "../lib/triage-upload";

export type UploadAreaProps = {
  sending: boolean;
  /** A refusal of the API, in Portuguese. */
  failure: string | null;
  onSend: (file: File) => void;
};

/** Drag or choose a PDF; a file the API would refuse is never sent. */
export function UploadArea({ sending, failure, onSend }: UploadAreaProps) {
  const inputId = useId();
  const hintId = useId();
  const [refusal, setRefusal] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function take(file: File | undefined) {
    if (!file || sending) return;
    const reason = fileRefusal(file);
    setRefusal(reason);
    if (!reason) onSend(file);
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    take(event.dataTransfer.files[0]);
  }

  const message = refusal ?? failure;
  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={`border-border relative flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center ${
          dragging ? "bg-info-subtle" : "bg-surface"
        } ${sending ? "opacity-70" : ""}`}
      >
        {/* The label covers the whole area, so a click anywhere chooses a file. */}
        <label
          htmlFor={inputId}
          className="text-ink cursor-pointer font-semibold after:absolute after:inset-0"
        >
          Arraste o documento aqui ou clique para escolher
        </label>
        <p id={hintId} className="text-ink-muted m-0 text-sm">
          PDF com texto ou só imagem (digitalizado, foto). Até 10 MB.
        </p>
      </div>
      <input
        id={inputId}
        type="file"
        accept="application/pdf,.pdf"
        aria-describedby={hintId}
        className="sr-only"
        disabled={sending}
        onChange={(event) => {
          take(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {sending ? (
        <p role="status" className="text-ink-muted m-0 flex items-center gap-2">
          <Spinner />O agente está lendo o documento e consultando o portal…
        </p>
      ) : null}
      {message ? (
        <Banner tone="danger" role="alert">
          {message}
        </Banner>
      ) : null}
    </div>
  );
}
